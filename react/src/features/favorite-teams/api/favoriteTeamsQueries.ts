import { queryOptions } from '@tanstack/react-query';
import { SKIP_STATS_INVALIDATION, USER_DATA } from '@/config/queryDefaults';
import { fetchFavorites } from '@/features/favorite-teams/api/favoriteTeamsApi';

/** Query keys for favorite teams; components never build these. */
export const favoriteTeamsKeys = {
  all: ['favoriteTeams'] as const,
  snapshot: (token: string) =>
    [...favoriteTeamsKeys.all, 'snapshot', token] as const,
};

/** Query options for favorite teams, read by hooks through `useQuery`. */
export const favoriteTeamsQueries = {
  /**
   * The signed-in fan's favorite teams and trim notices. A stats change does
   * not change them, so the stats-version invalidation skips them; focus and
   * reconnect still pick up changes made on another device.
   */
  snapshot: (token: string) =>
    queryOptions({
      queryKey: favoriteTeamsKeys.snapshot(token),
      queryFn: () => fetchFavorites(token),
      meta: { [USER_DATA]: true, [SKIP_STATS_INVALIDATION]: true },
    }),
};
