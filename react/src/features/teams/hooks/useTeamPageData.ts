import { useQuery } from '@tanstack/react-query';

import {
  TeamSeasonArgs,
  teamsQueries,
} from '@/features/teams/api/teamsQueries';
import { TeamSeasonData } from '@/features/teams/utils/teamSeasonData';
import { buildEmptyRoster } from '@/features/teams/utils/teamPageHelper';
import { queryLoadState } from '@/lib/queryLoadState';

const TEAM_ERROR_MESSAGE = "Couldn't load this team.";

/** What the team page shows before its season data arrives. */
const EMPTY_TEAM_SEASON: Omit<TeamSeasonData, 'teamRawResponse'> = {
  schedule: [],
  roster: buildEmptyRoster(),
  playerStats: [],
  goalieStats: [],
  headshotMap: new Map(),
};

/**
 * Reads everything the team page shows for one team and season: summary
 * stats, roster, club schedule, skater and goalie stats, and the real line
 * combinations. Team lines load independently so they never block the
 * roster; until they arrive (or if the call fails, or for the AHL, which has
 * none) the roster shows projected lines. Query owns the caching, retries and
 * refresh (see `api/teamsQueries.ts`), so a finished game's stats show up
 * without a reload. `error` holds a human-readable message rather than the
 * raw API error.
 */
export function useTeamPageData(args: TeamSeasonArgs) {
  const { triCode, season, league } = args;
  const seasonQuery = useQuery({
    ...teamsQueries.season(args),
    enabled: Boolean(triCode),
  });
  const linesQuery = useQuery({
    ...teamsQueries.lines(triCode, season),
    enabled: Boolean(triCode) && league === 'nhl',
  });
  const { isLoading, hasLoadError } = queryLoadState(seasonQuery);
  const seasonData = seasonQuery.data;

  return {
    ...EMPTY_TEAM_SEASON,
    ...seasonData,
    teamRawResponse: seasonData?.teamRawResponse ?? null,
    teamLines: linesQuery.data ?? null,
    loading: isLoading,
    error: hasLoadError ? TEAM_ERROR_MESSAGE : null,
    refetchTeam: () => {
      seasonQuery.refetch();
    },
  };
}
