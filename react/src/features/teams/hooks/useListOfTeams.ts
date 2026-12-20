import { useQuery } from '@tanstack/react-query';
import { teamsQueries } from '@/features/teams/api/teamsQueries';
import { Team } from '@/features/teams/types/team';
import { useSeason } from '@/hooks/SeasonContext';
import { useLeague } from '@/hooks/LeagueContext';
import { queryLoadState } from '@/lib/queryLoadState';

interface ListOfTeamsData {
  listOfTeamsData: Team[];
  loadingListOfTeamsData: boolean;
  errorListOfTeamsData: string | null;
  refetchListOfTeams: () => void;
}

const TEAMS_ERROR_MESSAGE = "Couldn't load teams.";
const NO_TEAMS: Team[] = [];

/**
 * Reads every club of the selected league with its stats for the selected
 * season. Query owns the caching, retries and refresh (see
 * `api/teamsQueries.ts`); a failed background refresh keeps the shown list.
 */
function useListOfTeamsData(): ListOfTeamsData {
  const { season } = useSeason();
  const { league } = useLeague();
  const teamsQuery = useQuery(teamsQueries.list(season, league));
  const { isLoading, hasLoadError } = queryLoadState(teamsQuery);
  return {
    listOfTeamsData: teamsQuery.data ?? NO_TEAMS,
    loadingListOfTeamsData: isLoading,
    errorListOfTeamsData: hasLoadError ? TEAMS_ERROR_MESSAGE : null,
    refetchListOfTeams: () => {
      teamsQuery.refetch();
    },
  };
}

export { useListOfTeamsData };
