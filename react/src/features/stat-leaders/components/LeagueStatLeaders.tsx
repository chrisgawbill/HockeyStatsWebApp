import StatLeadersSection from '@/features/stat-leaders/components/StatLeadersSection';
import {
  useGoalieLeaderData,
  useSkaterLeaderData,
} from '@/features/stat-leaders/hooks/StatLeadersContext';

/**
 * Stat leaders for the league and season the site shows: skater goals,
 * assists, points and faceoffs, goalie wins, save percentage, GAA and
 * shutouts, each group with its own loading state and Try again.
 */
export default function LeagueStatLeaders() {
  const {
    goalLeaderData,
    assistLeaderData,
    pointsLeaderData,
    faceoffLeadersData,
    loadingSkaterLeaderData,
    errorSkaterLeaderData,
    retrySkaterLeaderData,
  } = useSkaterLeaderData();
  const {
    winsLeaderData,
    savePercentageLeaderData,
    gaaLeaderData,
    shutoutLeaderData,
    loadingGoalieLeaderData,
    errorGoalieLeaderData,
    retryGoalieLeaderData,
  } = useGoalieLeaderData();

  return (
    <StatLeadersSection
      skaters={{
        categoryLeaders: [
          goalLeaderData,
          assistLeaderData,
          pointsLeaderData,
          faceoffLeadersData,
        ],
        loading: loadingSkaterLeaderData,
        error: errorSkaterLeaderData,
        retry: retrySkaterLeaderData,
      }}
      goalies={{
        categoryLeaders: [
          winsLeaderData,
          savePercentageLeaderData,
          gaaLeaderData,
          shutoutLeaderData,
        ],
        loading: loadingGoalieLeaderData,
        error: errorGoalieLeaderData,
        retry: retryGoalieLeaderData,
      }}
    />
  );
}
