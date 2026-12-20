import { useQueries, UseQueryResult } from '@tanstack/react-query';
import { statLeadersQueries } from '@/features/stat-leaders/api/statLeadersQueries';
import { TopStatLeader } from '@/features/stat-leaders/types/topStatLeader';
import {
  STAT_CONFIG,
  STAT_LEADER_TYPES,
  StatLeaderType,
} from '@/features/stat-leaders/utils/statLeaderTypes';
import { useSeason } from '@/hooks/SeasonContext';
import { useLeague } from '@/hooks/LeagueContext';
import { queryLoadState } from '@/lib/queryLoadState';

interface SkaterLeaderData {
  goalLeaderData: TopStatLeader | undefined;
  assistLeaderData: TopStatLeader | undefined;
  pointsLeaderData: TopStatLeader | undefined;
  faceoffLeadersData: TopStatLeader | undefined;
  loadingSkaterLeaderData: boolean;
  errorSkaterLeaderData: string | null;
  retrySkaterLeaderData: () => void;
}

interface GoalieLeaderData {
  winsLeaderData: TopStatLeader | undefined;
  savePercentageLeaderData: TopStatLeader | undefined;
  gaaLeaderData: TopStatLeader | undefined;
  shutoutLeaderData: TopStatLeader | undefined;
  loadingGoalieLeaderData: boolean;
  errorGoalieLeaderData: string | null;
  retryGoalieLeaderData: () => void;
}

/** One player type's categories, combined from their queries. */
interface CombinedLeaders {
  leaders: Record<string, TopStatLeader>;
  isLoading: boolean;
  allFailed: boolean;
  refetchAll: () => void;
}

/**
 * Combines one player type's category queries: the leaders keyed by display
 * name (a category with no leaders is left out), loading while any category
 * loads, and failed only when every category failed, since that means the
 * stat-leaders API itself is unreachable rather than one category having no
 * data.
 */
function combineCategories(
  results: UseQueryResult<TopStatLeader | null>[],
): CombinedLeaders {
  const leaders: Record<string, TopStatLeader> = {};
  for (const { data } of results) {
    if (data) leaders[data.statIndicator] = data;
  }
  const loadStates = results.map(queryLoadState);
  return {
    leaders,
    isLoading: loadStates.some((state) => state.isLoading),
    allFailed: loadStates.every((state) => state.hasLoadError),
    refetchAll: () => results.forEach((result) => result.refetch()),
  };
}

/**
 * Reads the stat-leader categories for one player type (skater or goalie) for
 * the selected season and league, one query per category in STAT_CONFIG.
 * `error` is set only when every category failed; `retry` refetches them all.
 */
function useStatLeaders(type: StatLeaderType) {
  const { season } = useSeason();
  const { league } = useLeague();
  const { leaders, isLoading, allFailed, refetchAll } = useQueries({
    queries: STAT_CONFIG[type].stats.map((stat) =>
      statLeadersQueries.category(type, stat, season, league),
    ),
    combine: combineCategories,
  });
  return {
    leaders,
    loading: isLoading,
    error: allFailed ? `Couldn't load ${type} leaders.` : null,
    retry: refetchAll,
  };
}

/** Reads the skater leaders: goals, assists, points and faceoffs. */
export function useSkaterLeaderData(): SkaterLeaderData {
  const { leaders, loading, error, retry } = useStatLeaders(
    STAT_LEADER_TYPES.SKATER,
  );
  return {
    goalLeaderData: leaders['Goals'],
    assistLeaderData: leaders['Assists'],
    pointsLeaderData: leaders['Points'],
    faceoffLeadersData: leaders['Faceoffs'],
    loadingSkaterLeaderData: loading,
    errorSkaterLeaderData: error,
    retrySkaterLeaderData: retry,
  };
}

/** Reads the goalie leaders: wins, save percentage, GAA and shutouts. */
export function useGoalieLeaderData(): GoalieLeaderData {
  const { leaders, loading, error, retry } = useStatLeaders(
    STAT_LEADER_TYPES.GOALIE,
  );
  return {
    winsLeaderData: leaders['Wins'],
    savePercentageLeaderData: leaders['SV%'],
    gaaLeaderData: leaders['GAA'],
    shutoutLeaderData: leaders['Shutouts'],
    loadingGoalieLeaderData: loading,
    errorGoalieLeaderData: error,
    retryGoalieLeaderData: retry,
  };
}
