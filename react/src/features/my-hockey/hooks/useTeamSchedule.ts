import { useQuery } from '@tanstack/react-query';
import { queryLoadState } from '@/lib/queryLoadState';
import { myHockeyQueries } from '@/features/my-hockey/api/myHockeyQueries';
import type { FeedGame } from '@/features/my-hockey/types/myHockey';

export type TeamScheduleLoad =
  | { status: 'idle' | 'loading' | 'error' }
  | { status: 'ready'; games: FeedGame[]; loadedAt: number };

export interface TeamSchedule {
  load: TeamScheduleLoad;
  /** Fetches the schedule again after an error. */
  retry: () => void;
}

/**
 * One team's current-season schedule, with its own error and retry. Shares
 * its key with the feed, so Up next and the card make one request. Pass null
 * to load nothing.
 */
export function useTeamSchedule(triCode: string | null): TeamSchedule {
  const scheduleQuery = useQuery({
    ...myHockeyQueries.teamGames(triCode ?? ''),
    enabled: Boolean(triCode),
  });
  const { isLoading, hasLoadError } = queryLoadState(scheduleQuery);
  const retry = () => {
    scheduleQuery.refetch();
  };

  if (!triCode) return { load: { status: 'idle' }, retry };
  if (isLoading) return { load: { status: 'loading' }, retry };
  if (hasLoadError || !scheduleQuery.data) {
    return { load: { status: 'error' }, retry };
  }
  return {
    load: {
      status: 'ready',
      games: scheduleQuery.data,
      loadedAt: scheduleQuery.dataUpdatedAt,
    },
    retry,
  };
}
