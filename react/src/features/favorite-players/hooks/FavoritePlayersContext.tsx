import {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
} from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { getServiceWorkerContainer } from '@/lib/serviceWorker';
import { ApiError } from '@/lib/apiClient';
import { useAuth } from '@/lib/auth/AuthContext';
import { queryLoadState } from '@/lib/queryLoadState';
import { useOptimisticMutation } from '@/lib/optimisticMutation';
import {
  addFavoritePlayer,
  markWeeklyReportRead,
  removeFavoritePlayer,
  setFavoritePlayerPushMuted,
  setWeeklyReportPush,
  updateFavoritePlayerCategory,
} from '@/features/favorite-players/api/favoritePlayersApi';
import {
  favoritePlayersKeys,
  favoritePlayersQueries,
} from '@/features/favorite-players/api/favoritePlayersQueries';
import {
  DEFAULT_FAN_TIER,
  type FavoriteCategory,
} from '@/domain/favoriteCategory';
import type {
  FavoritePlayer,
  WeeklyPlayerReport,
  WeeklyPlayerReportInbox,
} from '@/domain/favoritePlayer';
import type { League } from '@/config/league';

/** Thrown by `toggleFavorite` when the API refused an 11th favorite across both leagues. */
export class FavoriteLimitError extends Error {
  constructor() {
    super('Favorite player limit reached');
    this.name = 'FavoriteLimitError';
  }
}

export interface FavoritePlayersState {
  isSignedIn: boolean;
  /**
   * False once the API answered that favorite players do not exist (404, an
   * API deploy older than API-WPR-01); stars then hide instead of failing.
   */
  available: boolean;
  favorites: FavoritePlayer[];
  /** True once this session's favorites request has answered (or failed). */
  hasLoadedFavorites: boolean;
  reports: WeeklyPlayerReport[];
  unreadCount: number;
  isFavorite: (playerId: number, league: League) => boolean;
  /** Rejects (FavoriteLimitError on the cap) after restoring the old list. */
  toggleFavorite: (
    playerId: number,
    league: League,
    name: string,
  ) => Promise<void>;
  /** Rejects after restoring the previous favorites when the save fails. */
  updatePlayerCategory: (
    playerId: number,
    league: League,
    category: FavoriteCategory,
  ) => Promise<void>;
  /** Rejects after restoring the previous favorites when the save fails. */
  setPlayerPushMuted: (
    playerId: number,
    league: League,
    muted: boolean,
  ) => Promise<void>;
  markReportRead: (weekStart: string) => void;
  markAllReportsRead: () => void;
  /** The Monday push switch; null until loaded. */
  weeklyPush: boolean | null;
  setWeeklyPush: (enabled: boolean) => Promise<void>;
}

const FavoritePlayersContext = createContext<FavoritePlayersState | null>(null);

const NO_FAVORITES: FavoritePlayer[] = [];
const NO_REPORTS: WeeklyPlayerReport[] = [];

/** One player's place in the list: a league and a player id. */
interface PlayerRef {
  playerId: number;
  league: League;
}

function isPlayer(favorite: FavoritePlayer, { playerId, league }: PlayerRef) {
  return favorite.league === league && favorite.playerId === playerId;
}

function newFavorite(player: PlayerRef, name: string): FavoritePlayer {
  return {
    ...player,
    name,
    teamTriCode: null,
    position: null,
    headshot: null,
    since: new Date().toISOString(),
    tier: DEFAULT_FAN_TIER,
    label: null,
    pushMuted: false,
  };
}

/** The favorites after following the player, or unfollowing if followed. */
function withPlayerToggled(
  favorites: FavoritePlayer[],
  player: PlayerRef,
  name: string,
): FavoritePlayer[] {
  return favorites.some((f) => isPlayer(f, player))
    ? favorites.filter((f) => !isPlayer(f, player))
    : [...favorites, newFavorite(player, name)];
}

/** The favorites with one player's fields changed. */
function withPlayerFields(
  favorites: FavoritePlayer[],
  player: PlayerRef,
  fields: Partial<FavoritePlayer>,
): FavoritePlayer[] {
  return favorites.map((f) => (isPlayer(f, player) ? { ...f, ...fields } : f));
}

/** The inbox with the given weeks marked read. */
function withWeeksRead(
  inbox: WeeklyPlayerReportInbox,
  weekStarts: string[],
): WeeklyPlayerReportInbox {
  const reports = inbox.reports.map((report) =>
    weekStarts.includes(report.weekStart) ? { ...report, read: true } : report,
  );
  return {
    reports,
    unreadCount: reports.filter((report) => !report.read).length,
  };
}

/** Saves a follow or unfollow; the API's cap becomes FavoriteLimitError. */
async function savePlayerToggled(
  token: string,
  player: PlayerRef,
  isFollowed: boolean,
): Promise<FavoritePlayer[]> {
  try {
    return isFollowed
      ? await removeFavoritePlayer(token, player.playerId, player.league)
      : await addFavoritePlayer(token, player.playerId, player.league);
  } catch (error) {
    if (error instanceof ApiError && error.status === 409) {
      throw new FavoriteLimitError();
    }
    throw error;
  }
}

/** Marks each given week read. */
async function saveWeeksRead(
  token: string,
  weekStarts: string[],
): Promise<void> {
  await Promise.all(
    weekStarts.map((weekStart) => markWeeklyReportRead(token, weekStart)),
  );
}

/** Shows a saved favorites list in place of the optimistic one. */
function showSavedFavorites(
  _current: FavoritePlayer[],
  saved: FavoritePlayer[],
): FavoritePlayer[] {
  return saved;
}

/**
 * Refreshes the inbox when the service worker says a weekly report was read
 * on this device, and opens a report whose notification was tapped.
 */
function useWeeklyReportMessages(token: string | null) {
  const client = useQueryClient();
  useEffect(() => {
    const serviceWorker = getServiceWorkerContainer();
    if (!serviceWorker) return;
    const onMessage = (event: MessageEvent) => {
      const data = event.data as { type?: string; weekStart?: unknown } | null;
      if (data?.type === 'wpr-navigate' && typeof data.weekStart === 'string') {
        window.location.hash = `#/weekly-report/${data.weekStart}`;
      } else if (data?.type === 'wpr-report-read' && token) {
        client.invalidateQueries({
          queryKey: favoritePlayersKeys.weeklyReports(token),
        });
      }
    };
    serviceWorker.addEventListener('message', onMessage);
    return () => serviceWorker.removeEventListener('message', onMessage);
  }, [client, token]);
}

/**
 * Favorite players, the Weekly Player Report inbox and the Monday push switch
 * for the signed-in user, read through `favoritePlayersQueries` (the inbox
 * polls every 15 minutes while visible and refreshes on focus). Every write
 * is an optimistic mutation that rolls back when the save fails.
 */
export function FavoritePlayersProvider({ children }: { children: ReactNode }) {
  const { token } = useAuth();
  // Writes run only while signed in, so the empty session is never sent.
  const sessionToken = token ?? '';
  const isSignedIn = token !== null;
  const favoritesQuery = useQuery({
    ...favoritePlayersQueries.favorites(sessionToken),
    enabled: isSignedIn,
  });
  const reportsQuery = useQuery({
    ...favoritePlayersQueries.weeklyReports(sessionToken),
    enabled: isSignedIn,
  });
  const weeklyPushQuery = useQuery({
    ...favoritePlayersQueries.weeklyPush(sessionToken),
    enabled: isSignedIn,
  });
  useWeeklyReportMessages(token);

  const available = !(
    favoritesQuery.error instanceof ApiError &&
    favoritesQuery.error.status === 404
  );
  const favorites =
    (isSignedIn ? favoritesQuery.data : undefined) ?? NO_FAVORITES;
  const reports =
    (isSignedIn ? reportsQuery.data?.reports : undefined) ?? NO_REPORTS;
  const weeklyPush = (isSignedIn ? weeklyPushQuery.data : undefined) ?? null;
  const hasLoadedFavorites =
    isSignedIn && !queryLoadState(favoritesQuery).isLoading;

  const favoritesKey = favoritePlayersKeys.favorites(sessionToken);
  const reportsKey = favoritePlayersKeys.weeklyReports(sessionToken);
  const { mutateAsync: saveToggle } = useOptimisticMutation({
    queryKey: favoritesKey,
    save: ({
      player,
      isFollowed,
    }: {
      player: PlayerRef;
      isFollowed: boolean;
      name: string;
    }) => savePlayerToggled(sessionToken, player, isFollowed),
    showOptimistic: (current: FavoritePlayer[], { player, name }) =>
      withPlayerToggled(current, player, name),
    showSaved: showSavedFavorites,
    failureDescription: 'update favorite player',
  });
  const { mutateAsync: saveCategory } = useOptimisticMutation({
    queryKey: favoritesKey,
    save: ({
      player,
      category,
    }: {
      player: PlayerRef;
      category: FavoriteCategory;
    }) =>
      updateFavoritePlayerCategory(
        sessionToken,
        player.playerId,
        player.league,
        category,
      ),
    showOptimistic: (current: FavoritePlayer[], { player, category }) =>
      withPlayerFields(current, player, category),
    showSaved: showSavedFavorites,
    failureDescription: 'update favorite player category',
  });
  const { mutateAsync: savePushMuted } = useOptimisticMutation({
    queryKey: favoritesKey,
    save: ({ player, muted }: { player: PlayerRef; muted: boolean }) =>
      setFavoritePlayerPushMuted(
        sessionToken,
        player.playerId,
        player.league,
        muted,
      ),
    showOptimistic: (current: FavoritePlayer[], { player, muted }) =>
      withPlayerFields(current, player, { pushMuted: muted }),
    showSaved: showSavedFavorites,
    failureDescription: 'update player push setting',
  });
  const { mutate: saveWeeksReadMutation } = useOptimisticMutation({
    queryKey: reportsKey,
    save: (weekStarts: string[]) => saveWeeksRead(sessionToken, weekStarts),
    showOptimistic: (current: WeeklyPlayerReportInbox, weekStarts) =>
      withWeeksRead(current, weekStarts),
    failureDescription: 'mark Weekly Player Report read',
  });
  const { mutateAsync: saveWeeklyPush } = useOptimisticMutation({
    queryKey: favoritePlayersKeys.weeklyPush(sessionToken),
    save: (enabled: boolean) => setWeeklyReportPush(sessionToken, enabled),
    showOptimistic: (_current: boolean, enabled) => enabled,
    showSaved: (_current, saved) => saved,
    failureDescription: 'update weekly report setting',
  });

  const isFavorite = useCallback(
    (playerId: number, league: League) =>
      favorites.some((f) => isPlayer(f, { playerId, league })),
    [favorites],
  );

  const toggleFavorite = useCallback(
    async (playerId: number, league: League, name: string) => {
      if (!isSignedIn) return;
      const player = { playerId, league };
      await saveToggle({
        player,
        name,
        isFollowed: isFavorite(playerId, league),
      });
    },
    [isSignedIn, isFavorite, saveToggle],
  );

  const updatePlayerCategory = useCallback(
    async (playerId: number, league: League, category: FavoriteCategory) => {
      if (!isSignedIn) return;
      await saveCategory({ player: { playerId, league }, category });
    },
    [isSignedIn, saveCategory],
  );

  const setPlayerPushMuted = useCallback(
    async (playerId: number, league: League, muted: boolean) => {
      if (!isSignedIn) return;
      await savePushMuted({ player: { playerId, league }, muted });
    },
    [isSignedIn, savePushMuted],
  );

  const markReportRead = useCallback(
    (weekStart: string) => {
      if (isSignedIn) saveWeeksReadMutation([weekStart]);
    },
    [isSignedIn, saveWeeksReadMutation],
  );

  const markAllReportsRead = useCallback(() => {
    const unreadWeeks = reports
      .filter((report) => !report.read)
      .map((report) => report.weekStart);
    if (isSignedIn) saveWeeksReadMutation(unreadWeeks);
  }, [isSignedIn, reports, saveWeeksReadMutation]);

  const setWeeklyPush = useCallback(
    async (enabled: boolean) => {
      if (!isSignedIn) return;
      await saveWeeklyPush(enabled);
    },
    [isSignedIn, saveWeeklyPush],
  );

  const value = useMemo<FavoritePlayersState>(
    () => ({
      isSignedIn,
      available,
      favorites,
      hasLoadedFavorites,
      reports,
      unreadCount: reports.filter((report) => !report.read).length,
      isFavorite,
      toggleFavorite,
      updatePlayerCategory,
      setPlayerPushMuted,
      markReportRead,
      markAllReportsRead,
      weeklyPush,
      setWeeklyPush,
    }),
    [
      isSignedIn,
      available,
      favorites,
      hasLoadedFavorites,
      reports,
      isFavorite,
      toggleFavorite,
      updatePlayerCategory,
      setPlayerPushMuted,
      markReportRead,
      markAllReportsRead,
      weeklyPush,
      setWeeklyPush,
    ],
  );

  return (
    <FavoritePlayersContext.Provider value={value}>
      {children}
    </FavoritePlayersContext.Provider>
  );
}

export function useFavoritePlayers(): FavoritePlayersState {
  const context = useContext(FavoritePlayersContext);
  if (!context) {
    throw new Error(
      'useFavoritePlayers must be used within a FavoritePlayersProvider',
    );
  }
  return context;
}
