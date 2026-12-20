import { queryOptions } from '@tanstack/react-query';
import { SKIP_STATS_INVALIDATION, USER_DATA } from '@/config/queryDefaults';
import {
  fetchFavoritePlayers,
  fetchWeeklyReport,
  fetchWeeklyReportPush,
  fetchWeeklyReports,
} from '@/features/favorite-players/api/favoritePlayersApi';

/** Reports arrive weekly; refreshing on focus plus this cadence is plenty. */
const WEEKLY_REPORTS_POLL_INTERVAL_MS = 15 * 60 * 1000;

/** Query keys for favorite players and their reports; components never build these. */
export const favoritePlayersKeys = {
  all: ['favoritePlayers'] as const,
  favorites: (token: string) =>
    [...favoritePlayersKeys.all, 'favorites', token] as const,
  weeklyReports: (token: string) =>
    [...favoritePlayersKeys.all, 'weeklyReports', token] as const,
  weeklyReport: (token: string, weekStart: string) =>
    [...favoritePlayersKeys.all, 'weeklyReport', token, weekStart] as const,
  weeklyPush: (token: string) =>
    [...favoritePlayersKeys.all, 'weeklyPush', token] as const,
};

/** Flags signed-in data that a stats change cannot change. */
const STABLE_USER_DATA_META = {
  [USER_DATA]: true,
  [SKIP_STATS_INVALIDATION]: true,
};

/** Query options for favorite players, read by hooks through `useQuery`. */
export const favoritePlayersQueries = {
  /** The signed-in fan's favorite players; a stats change leaves them alone. */
  favorites: (token: string) =>
    queryOptions({
      queryKey: favoritePlayersKeys.favorites(token),
      queryFn: () => fetchFavoritePlayers(token),
      meta: STABLE_USER_DATA_META,
    }),
  /**
   * The Weekly Player Report inbox. It polls every 15 minutes while the tab
   * is visible (hidden tabs do not poll), on top of the shared focus refresh.
   */
  weeklyReports: (token: string) =>
    queryOptions({
      queryKey: favoritePlayersKeys.weeklyReports(token),
      queryFn: () => fetchWeeklyReports(token),
      meta: { [USER_DATA]: true },
      refetchInterval: WEEKLY_REPORTS_POLL_INTERVAL_MS,
    }),
  /** One week's frozen report; a stats change does not change it. */
  weeklyReport: (token: string, weekStart: string) =>
    queryOptions({
      queryKey: favoritePlayersKeys.weeklyReport(token, weekStart),
      queryFn: () => fetchWeeklyReport(token, weekStart),
      meta: STABLE_USER_DATA_META,
    }),
  /** The Monday weekly-report push switch. */
  weeklyPush: (token: string) =>
    queryOptions({
      queryKey: favoritePlayersKeys.weeklyPush(token),
      queryFn: () => fetchWeeklyReportPush(token),
      meta: STABLE_USER_DATA_META,
    }),
};
