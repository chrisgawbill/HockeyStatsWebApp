import {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { ApiError } from '@/lib/apiClient';
import { useAuth } from '@/lib/auth/AuthContext';
import {
  DEFAULT_FAN_TIER,
  type FavoriteCategory,
} from '@/domain/favoriteCategory';
import type { League } from '@/config/league';
import {
  addFavorite,
  clearPrimaryTeam,
  dismissTrimNotice as dismissTrimNoticeRequest,
  fetchFavorites,
  removeFavorite,
  setFavoritePushMuted,
  setPrimaryTeam,
  updateFavoriteTeamCategory,
} from '@/features/favorite-teams/api/favoriteTeamsApi';
import {
  FavoriteTeamLimitError,
  type FavoriteTeam,
  type TrimNotice,
} from '@/features/favorite-teams/types/favoriteTeam';
import { readFavoriteTeamLimit } from '@/features/favorite-teams/utils/favoriteTeamLimit';
import {
  saveFavoritesWithRollback,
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

function isTeam(favorite: FavoriteTeam, triCode: string, league: League) {
  return favorite.league === league && favorite.triCode === triCode;
}

function newFavorite(triCode: string, league: League): FavoriteTeam {
  return {
    league,
    triCode,
    since: new Date().toISOString(),
    pushMuted: false,
    tier: DEFAULT_FAN_TIER,
    label: null,
  };
}

/**
 * The signed-in fan's favorite teams and trim notices, loaded once per
 * session (sign-in or restore). Every write shows its result at once and
 * restores the previous favorites when the save fails.
 */
export function FavoriteTeamsProvider({ children }: { children: ReactNode }) {
  const { token } = useAuth();
  const [favorites, setFavorites] = useState<FavoriteTeam[]>([]);
  const [trimNotices, setTrimNotices] = useState<TrimNotice[]>([]);
  const [favoritesLoadedFor, setFavoritesLoadedFor] = useState<string | null>(
    null,
  );
  const [teamListRevision, setTeamListRevision] = useState(0);

  useEffect(() => {
    if (!token) {
      setFavorites([]);
      setTrimNotices([]);
      return;
    }

    let cancelled = false;
    fetchFavorites(token)
      .then((next) => {
        if (cancelled) return;
        setFavorites(next.favorites);
        setTrimNotices(next.trimNotices);
      })
      .catch((error) => console.error('Failed to load favorites:', error))
      .finally(() => {
        if (!cancelled) setFavoritesLoadedFor(token);
      });
    return () => {
      cancelled = true;
    };
  }, [token]);

  const isFavorite = useCallback(
    (triCode: string, league: League) =>
      favorites.some((f) => isTeam(f, triCode, league)),
    [favorites],
  );

  const toggleFavorite = useCallback(
    async (triCode: string, league: League) => {
      if (!token) return;
      const wasFavorite = favorites.some((f) => isTeam(f, triCode, league));
      const previous = favorites;
      setFavorites(
        wasFavorite
          ? favorites.filter((f) => !isTeam(f, triCode, league))
          : [...favorites, newFavorite(triCode, league)],
      );
      try {
        const next = wasFavorite
          ? await removeFavorite(token, triCode, league)
          : await addFavorite(token, triCode, league);
        setFavorites(next);
        setTeamListRevision((revision) => revision + 1);
      } catch (error) {
        setFavorites(previous);
        if (error instanceof ApiError && error.status === 409) {
          throw new FavoriteTeamLimitError(
            readFavoriteTeamLimit(error.body, league),
          );
        }
        console.error('Failed to update favorite team:', error);
        throw error;
      }
    },
    [token, favorites],
  );

  const setTeamPushMuted = useCallback(
    async (triCode: string, league: League, muted: boolean) => {
      if (!token) return;
      await saveFavoritesWithRollback({
        previousFavorites: favorites,
        optimisticFavorites: favorites.map((f) =>
          isTeam(f, triCode, league) ? { ...f, pushMuted: muted } : f,
        ),
        save: () => setFavoritePushMuted(token, triCode, league, muted),
        showFavorites: setFavorites,
        failureDescription: 'update push mute',
      });
    },
    [token, favorites],
  );

  const updateTeamCategory = useCallback(
    async (triCode: string, league: League, category: FavoriteCategory) => {
      if (!token) return;
      await saveFavoritesWithRollback({
        previousFavorites: favorites,
        optimisticFavorites: favorites.map((f) =>
          isTeam(f, triCode, league) ? { ...f, ...category } : f,
        ),
        save: () =>
          updateFavoriteTeamCategory(token, triCode, league, category),
        showFavorites: setFavorites,
        failureDescription: 'update favorite team category',
      });
    },
    [token, favorites],
  );

  const setTeamPrimary = useCallback(
    async (triCode: string, league: League, isPrimary: boolean) => {
      if (!token) return;
      await saveFavoritesWithRollback({
        previousFavorites: favorites,
        optimisticFavorites: withPrimaryTeam(
          favorites,
          league,
          triCode,
          isPrimary,
        ),
        save: () =>
          isPrimary
            ? setPrimaryTeam(token, triCode, league)
            : clearPrimaryTeam(token, triCode, league),
        showFavorites: setFavorites,
        failureDescription: 'update primary team',
      });
    },
    [token, favorites],
  );

  const dismissTrimNotice = useCallback(
    async (league: League) => {
      if (!token) return;
      const previous = trimNotices;
      setTrimNotices(previous.filter((notice) => notice.league !== league));
      try {
        setTrimNotices(await dismissTrimNoticeRequest(token, league));
      } catch (error) {
        // A 404 means it was already dismissed, from another device.
        if (error instanceof ApiError && error.status === 404) return;
        console.error('Failed to dismiss trim notice:', error);
        setTrimNotices(previous);
        throw error;
      }
    },
    [token, trimNotices],
  );

  const value = useMemo<FavoriteTeamsState>(
    () => ({
      isSignedIn: token !== null,
      favorites,
      hasLoadedFavorites: token !== null && favoritesLoadedFor === token,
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
      favoritesLoadedFor,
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
