import { queryOptions } from '@tanstack/react-query';
import { League } from '@/config/league';
import { TopStatLeader } from '@/features/stat-leaders/types/topStatLeader';
import PlayerStatLeaderConverter from '@/features/stat-leaders/utils/playerStatLeaderConverter';
import {
  STAT_CONFIG,
  StatEntry,
  StatLeaderType,
} from '@/features/stat-leaders/utils/statLeaderTypes';

/** Query keys for stat leaders; components never build these. */
export const statLeadersKeys = {
  all: ['statLeaders'] as const,
  category: (
    type: StatLeaderType,
    apiKey: string,
    season: string,
    league: League,
  ) => [...statLeadersKeys.all, type, apiKey, league, season] as const,
};

/**
 * Fetches one stat category and returns its top leader with the full list,
 * or null when the category has no leaders (a normal outcome).
 */
async function fetchTopStatLeader(
  type: StatLeaderType,
  { displayKey, apiKey }: StatEntry,
  season: string,
  league: League,
): Promise<TopStatLeader | null> {
  const leaderContracts = await STAT_CONFIG[type].fetcher(
    apiKey,
    season,
    league,
  );
  const statLeaders = PlayerStatLeaderConverter(leaderContracts);
  if (statLeaders.length === 0) return null;
  return new TopStatLeader(displayKey, statLeaders[0], statLeaders);
}

/** Query options for stat leaders, read by hooks through `useQueries`. */
export const statLeadersQueries = {
  /** One stat category's leaders for a player type, season and league. */
  category: (
    type: StatLeaderType,
    stat: StatEntry,
    season: string,
    league: League,
  ) =>
    queryOptions({
      queryKey: statLeadersKeys.category(type, stat.apiKey, season, league),
      queryFn: () => fetchTopStatLeader(type, stat, season, league),
    }),
};
