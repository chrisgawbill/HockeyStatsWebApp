import {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useMemo,
  useState,
} from 'react';
import { useQuery } from '@tanstack/react-query';
import { ApiError } from '@/lib/apiClient';
import { useAuth } from '@/lib/auth/AuthContext';
import { queryLoadState } from '@/lib/queryLoadState';
import { useOptimisticMutation } from '@/lib/optimisticMutation';
import {
  DEFAULT_FAN_TIER,
  type FavoriteCategory,
} from '@/domain/favoriteCategory';
import type { League } from '@/config/league';
import {
  addFavorite,
  clearPrimaryTeam,
  dismissTrimNotice as dismissTrimNoticeRequest,
  removeFavorite,
  setFavoritePushMuted,
  setPrimaryTeam,
  updateFavoriteTeamCategory,
} from '@/features/favorite-teams/api/favoriteTeamsApi';
import {
  favoriteTeamsKeys,
  favoriteTeamsQueries,
} from '@/features/favorite-teams/api/favoriteTeamsQueries';
import {
  FavoriteTeamLimitError,
  type FavoriteTeam,
  type FavoriteTeamsSnapshot,
  type TrimNotice,
} from '@/domain/favoriteTeam';
import { readFavoriteTeamLimit } from '@/features/favorite-teams/utils/favoriteTeamLimit';
import {
  supportsPrimaryTeam,
  withPrimaryTeam,
} from '@/features/favorite-teams/utils/favoriteTeamUpdates';

export interface FavoriteTeamsState {
  isSignedIn: boolean;
  favorites: FavoriteTeam[];
  /** True once this session's favorites request has answered (or failed). */
  hasLoadedFavorites: boolean;
  /**
   * Goes up each time a team is saved as followed or unfollowed, so code that
   * depends on which teams are followed (the report inbox) can refresh.
   */
  teamListRevision: number;
  /** One-time notes of leagues whose favorites were trimmed, not yet dismissed. */
  trimNotices: TrimNotice[];
  /** Dismisses a league's trim notice for good (on every device). */
  dismissTrimNotice: (league: League) => Promise<void>;
  isFavorite: (triCode: string, league: League) => boolean;
  /**
   * Rejects after restoring the previous favorites when the save fails
   * (FavoriteTeamLimitError past the league's limit).
   */
  toggleFavorite: (triCode: string, league: League) => Promise<void>;
  /** Rejects after restoring the previous favorites when the save fails. */
  updateTeamCategory: (
    triCode: string,
    league: League,
    category: FavoriteCategory,
  ) => Promise<void>;
  /** False while the favorites API predates the primary flag. */
  canChoosePrimaryTeam: boolean;
  /**
   * Makes a favorite its league's only primary team, or clears its flag.
   * Rejects after restoring the previous favorites when the save fails.
   */
  setTeamPrimary: (
    triCode: string,
    league: League,
    isPrimary: boolean,
  ) => Promise<void>;
  /** Mutes/unmutes phone push for a favorite; inbox still lists the team. */
  setTeamPushMuted: (
    triCode: string,
    league: League,
    muted: boolean,
  ) => Promise<void>;
}

const FavoriteTeamsContext = createContext<FavoriteTeamsState | null>(null);

const NO_FAVORITES: FavoriteTeam[] = [];
const NO_TRIM_NOTICES: TrimNotice[] = [];

/** One team's place in the list: a league and a tri-code. */
interface TeamRef {
  triCode: string;
  league: League;
}

function isTeam(favorite: FavoriteTeam, { triCode, league }: TeamRef) {
  return favorite.league === league && favorite.triCode === triCode;
}

function newFavorite({ triCode, league }: TeamRef): FavoriteTeam {
  return {
    league,
    triCode,
    since: new Date().toISOString(),
    pushMuted: false,
    tier: DEFAULT_FAN_TIER,
    label: null,
  };
}

/** The snapshot with its favorites replaced. */
function withFavorites(
  snapshot: FavoriteTeamsSnapshot,
  favorites: FavoriteTeam[],
): FavoriteTeamsSnapshot {
  return { ...snapshot, favorites };
}

/** The snapshot with one team's fields changed. */
function withTeamFields(
  snapshot: FavoriteTeamsSnapshot,
  team: TeamRef,
  fields: Partial<FavoriteTeam>,
): FavoriteTeamsSnapshot {
  return withFavorites(
    snapshot,
    snapshot.favorites.map((favorite) =>
      isTeam(favorite, team) ? { ...favorite, ...fields } : favorite,
    ),
  );
}

/** The snapshot after following the team, or unfollowing it if followed. */
function withTeamToggled(
  snapshot: FavoriteTeamsSnapshot,
  team: TeamRef,
): FavoriteTeamsSnapshot {
  const isFollowed = snapshot.favorites.some((f) => isTeam(f, team));
  return withFavorites(
    snapshot,
    isFollowed
      ? snapshot.favorites.filter((f) => !isTeam(f, team))
      : [...snapshot.favorites, newFavorite(team)],
  );
}

/** Saves a follow or unfollow; a refusal past the limit names the limit. */
async function saveTeamToggled(
  token: string,
  team: TeamRef,
  isFollowed: boolean,
): Promise<FavoriteTeam[]> {
  try {
    return isFollowed
      ? await removeFavorite(token, team.triCode, team.league)
      : await addFavorite(token, team.triCode, team.league);
  } catch (error) {
    if (error instanceof ApiError && error.status === 409) {
      throw new FavoriteTeamLimitError(
        readFavoriteTeamLimit(error.body, team.league),
      );
    }
    throw error;
  }
}

/**
 * Dismisses a trim notice and returns those left, or null when another device
 * already dismissed it (a 404), so the notice stays hidden.
 */
async function saveTrimNoticeDismissed(
  token: string,
  league: League,
): Promise<TrimNotice[] | null> {
  try {
    return await dismissTrimNoticeRequest(token, league);
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return null;
    throw error;
  }
}

/** Shows a saved favorites list in the snapshot. */
function showSavedFavorites(
  snapshot: FavoriteTeamsSnapshot,
  favorites: FavoriteTeam[],
): FavoriteTeamsSnapshot {
  return withFavorites(snapshot, favorites);
}

/**
 * The signed-in fan's favorite teams and trim notices, read through
 * `favoriteTeamsQueries.snapshot`. Every write is an optimistic mutation
 * (`useOptimisticMutation`): it shows its result at once and restores the
 * previous favorites when the save fails. The provider keeps only the team
 * list revision.
 */
export function FavoriteTeamsProvider({ children }: { children: ReactNode }) {
  const { token } = useAuth();
  const [teamListRevision, setTeamListRevision] = useState(0);
  // Writes run only while signed in, so the empty session is never sent.
  const sessionToken = token ?? '';
  const snapshotQuery = useQuery({
    ...favoriteTeamsQueries.snapshot(sessionToken),
    enabled: token !== null,
  });
  const queryKey = favoriteTeamsKeys.snapshot(sessionToken);
  const snapshot = token ? snapshotQuery.data : undefined;
  const favorites = snapshot?.favorites ?? NO_FAVORITES;
  const trimNotices = snapshot?.trimNotices ?? NO_TRIM_NOTICES;
  const hasLoadedFavorites =
    token !== null && !queryLoadState(snapshotQuery).isLoading;

  const toggleMutation = useOptimisticMutation({
    queryKey,
    save: ({ team, isFollowed }: { team: TeamRef; isFollowed: boolean }) =>
      saveTeamToggled(sessionToken, team, isFollowed),
    showOptimistic: (snapshot: FavoriteTeamsSnapshot, { team }) =>
      withTeamToggled(snapshot, team),
    showSaved: showSavedFavorites,
    failureDescription: 'update favorite team',
  });
  const pushMuteMutation = useOptimisticMutation({
    queryKey,
    save: ({ team, muted }: { team: TeamRef; muted: boolean }) =>
      setFavoritePushMuted(sessionToken, team.triCode, team.league, muted),
    showOptimistic: (snapshot: FavoriteTeamsSnapshot, { team, muted }) =>
      withTeamFields(snapshot, team, { pushMuted: muted }),
    showSaved: showSavedFavorites,
    failureDescription: 'update push mute',
  });
  const categoryMutation = useOptimisticMutation({
    queryKey,
    save: ({ team, category }: { team: TeamRef; category: FavoriteCategory }) =>
      updateFavoriteTeamCategory(
        sessionToken,
        team.triCode,
        team.league,
        category,
      ),
    showOptimistic: (snapshot: FavoriteTeamsSnapshot, { team, category }) =>
      withTeamFields(snapshot, team, category),
    showSaved: showSavedFavorites,
    failureDescription: 'update favorite team category',
  });
  const primaryMutation = useOptimisticMutation({
    queryKey,
    save: ({ team, isPrimary }: { team: TeamRef; isPrimary: boolean }) =>
      isPrimary
        ? setPrimaryTeam(sessionToken, team.triCode, team.league)
        : clearPrimaryTeam(sessionToken, team.triCode, team.league),
    showOptimistic: (snapshot: FavoriteTeamsSnapshot, { team, isPrimary }) =>
      withFavorites(
        snapshot,
        withPrimaryTeam(
          snapshot.favorites,
          team.league,
          team.triCode,
          isPrimary,
        ),
      ),
    showSaved: showSavedFavorites,
    failureDescription: 'update primary team',
  });
  const trimNoticeMutation = useOptimisticMutation({
    queryKey,
    save: (league: League) => saveTrimNoticeDismissed(sessionToken, league),
    showOptimistic: (snapshot: FavoriteTeamsSnapshot, league) => ({
      ...snapshot,
      trimNotices: snapshot.trimNotices.filter(
        (notice) => notice.league !== league,
      ),
    }),
    showSaved: (snapshot, remaining) =>
      remaining === null ? snapshot : { ...snapshot, trimNotices: remaining },
    failureDescription: 'dismiss trim notice',
  });

  const { mutateAsync: saveToggle } = toggleMutation;
  const { mutateAsync: savePushMute } = pushMuteMutation;
  const { mutateAsync: saveCategory } = categoryMutation;
  const { mutateAsync: savePrimary } = primaryMutation;
  const { mutateAsync: saveTrimNotice } = trimNoticeMutation;

  const isFavorite = useCallback(
    (triCode: string, league: League) =>
      favorites.some((f) => isTeam(f, { triCode, league })),
    [favorites],
  );

  const toggleFavorite = useCallback(
    async (triCode: string, league: League) => {
      if (!token) return;
      const team = { triCode, league };
      await saveToggle({ team, isFollowed: isFavorite(triCode, league) });
      setTeamListRevision((revision) => revision + 1);
    },
    [token, isFavorite, saveToggle],
  );

  const setTeamPushMuted = useCallback(
    async (triCode: string, league: League, muted: boolean) => {
      if (!token) return;
      await savePushMute({ team: { triCode, league }, muted });
    },
    [token, savePushMute],
  );

  const updateTeamCategory = useCallback(
    async (triCode: string, league: League, category: FavoriteCategory) => {
      if (!token) return;
      await saveCategory({ team: { triCode, league }, category });
    },
    [token, saveCategory],
  );

  const setTeamPrimary = useCallback(
    async (triCode: string, league: League, isPrimary: boolean) => {
      if (!token) return;
      await savePrimary({ team: { triCode, league }, isPrimary });
    },
    [token, savePrimary],
  );

  const dismissTrimNotice = useCallback(
    async (league: League) => {
      if (!token) return;
      await saveTrimNotice(league);
    },
    [token, saveTrimNotice],
  );

  const value = useMemo<FavoriteTeamsState>(
    () => ({
      isSignedIn: token !== null,
      favorites,
      hasLoadedFavorites,
      teamListRevision,
      trimNotices,
      dismissTrimNotice,
      isFavorite,
      toggleFavorite,
      updateTeamCategory,
      canChoosePrimaryTeam: supportsPrimaryTeam(favorites),
      setTeamPrimary,
      setTeamPushMuted,
    }),
    [
      token,
      favorites,
      hasLoadedFavorites,
      teamListRevision,
      trimNotices,
      dismissTrimNotice,
      isFavorite,
      toggleFavorite,
      updateTeamCategory,
      setTeamPrimary,
      setTeamPushMuted,
    ],
  );

  return (
    <FavoriteTeamsContext.Provider value={value}>
      {children}
    </FavoriteTeamsContext.Provider>
  );
}

export function useFavoriteTeams(): FavoriteTeamsState {
  const context = useContext(FavoriteTeamsContext);
  if (!context) {
    throw new Error(
      'useFavoriteTeams must be used within a FavoriteTeamsProvider',
    );
  }
  return context;
}
