import { queryOptions } from '@tanstack/react-query';
import { League } from '@/config/league';
import { GetCurrentStandings } from '@/features/standings/api/standingsApi';
import { CreateLeagueStandingsArray } from '@/features/standings/utils/leagueStandingsHelper';
import {
  splitStandings,
  StandingsSlices,
} from '@/features/standings/utils/standingsSlices';

/** Query keys for standings; components never build these. */
export const standingsKeys = {
  all: ['standings'] as const,
  season: (seasonId: string, league: League) =>
    [...standingsKeys.all, 'season', league, seasonId] as const,
};

/** Fetches one season's standings and splits them into the UI's lists. */
async function fetchStandingsSlices(
  seasonId: string,
  league: League,
): Promise<StandingsSlices> {
  const response = await GetCurrentStandings(seasonId, league);
  return splitStandings(CreateLeagueStandingsArray(response.standings), league);
}

/** Query options for standings, read by hooks through `useQuery`. */
export const standingsQueries = {
  /**
   * One season's standings, split in the fetch rather than in a `select` so
   * each list keeps its identity until the standings change (the draft
   * lottery restarts when its list changes).
   */
  season: (seasonId: string, league: League) =>
    queryOptions({
      queryKey: standingsKeys.season(seasonId, league),
      queryFn: () => fetchStandingsSlices(seasonId, league),
    }),
};
