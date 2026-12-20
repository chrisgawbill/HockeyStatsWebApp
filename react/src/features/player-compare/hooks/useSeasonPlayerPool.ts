import { useQuery } from '@tanstack/react-query';
import { playerCompareQueries } from '@/features/player-compare/api/playerCompareQueries';
import type { SeasonPlayerPool } from '@/features/player-compare/types/playerCompare';
import { queryLoadState } from '@/lib/queryLoadState';

export type SeasonPlayerPoolLoad =
  | { status: 'loading' }
  | { status: 'failed' }
  | { status: 'loaded'; pool: SeasonPlayerPool };

/**
 * Reads every skater's and goalie's season totals for searching and
 * comparing. Query owns the caching, retries and refresh (see
 * `api/playerCompareQueries.ts`), keeping the shown pool when a background
 * refresh fails; `retry` loads again after a failure.
 */
export function useSeasonPlayerPool(season: string): {
  load: SeasonPlayerPoolLoad;
  retry: () => void;
} {
  const poolQuery = useQuery(playerCompareQueries.seasonPool(season));
  const { hasLoadError } = queryLoadState(poolQuery);
  const retry = () => {
    poolQuery.refetch();
  };
  if (hasLoadError) return { load: { status: 'failed' }, retry };
  if (!poolQuery.data) return { load: { status: 'loading' }, retry };
  return { load: { status: 'loaded', pool: poolQuery.data }, retry };
}
