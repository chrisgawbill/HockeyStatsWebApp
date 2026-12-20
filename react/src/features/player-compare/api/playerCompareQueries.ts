import { queryOptions } from '@tanstack/react-query';
import {
  fetchGoalieSeasons,
  fetchSkaterSeasons,
} from '@/features/player-compare/api/playerCompareApi';
import type {
  ComparePlayer,
  SeasonPlayerPool,
} from '@/features/player-compare/types/playerCompare';

/** Query keys for player compare; components never build these. */
export const playerCompareKeys = {
  all: ['playerCompare'] as const,
  seasonPool: (season: string) =>
    [...playerCompareKeys.all, 'seasonPool', season] as const,
};

/** Fetches every skater's and goalie's season totals, indexed by player id. */
async function fetchSeasonPlayerPool(
  season: string,
): Promise<SeasonPlayerPool> {
  const [skaters, goalies] = await Promise.all([
    fetchSkaterSeasons(season),
    fetchGoalieSeasons(season),
  ]);
  const byId = new Map<number, ComparePlayer>();
  for (const player of [...skaters, ...goalies]) {
    byId.set(player.playerId, player);
  }
  return { skaters, goalies, byId };
}

/** Query options for player compare, read by hooks through `useQuery`. */
export const playerCompareQueries = {
  /** Every skater's and goalie's season totals (two league-wide summaries). */
  seasonPool: (season: string) =>
    queryOptions({
      queryKey: playerCompareKeys.seasonPool(season),
      queryFn: () => fetchSeasonPlayerPool(season),
    }),
};
