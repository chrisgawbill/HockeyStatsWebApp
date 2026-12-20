import { useEffect } from 'react';
import { useQuery, type UseQueryResult } from '@tanstack/react-query';
import { ApiError } from '@/lib/apiClient';
import { useAuth } from '@/lib/auth/AuthContext';
import { queryLoadState } from '@/lib/queryLoadState';
import type { WeeklyPlayerReport } from '@/domain/favoritePlayer';
import { favoritePlayersQueries } from '@/features/favorite-players/api/favoritePlayersQueries';
import { useFavoritePlayers } from '@/features/favorite-players/hooks/FavoritePlayersContext';
import { isWeekStart } from '@/features/favorite-players/utils/weeklyReportFormat';

/** What the report page shows for one week. */
export type WeeklyReportLoad =
  | { status: 'loading' }
  | { status: 'ready'; report: WeeklyPlayerReport }
  | { status: 'missing' }
  | { status: 'error' };

export interface WeeklyReportState {
  load: WeeklyReportLoad;
  /** Try again: runs only this report's request again. */
  retry: () => void;
}

/** Reads a report query as what the page shows; a 404 means no such week. */
function describeLoad(
  query: UseQueryResult<WeeklyPlayerReport>,
): WeeklyReportLoad {
  if (query.data) return { status: 'ready', report: query.data };
  if (query.error instanceof ApiError && query.error.status === 404) {
    return { status: 'missing' };
  }
  return queryLoadState(query).hasLoadError
    ? { status: 'error' }
    : { status: 'loading' };
}

/**
 * One week's Weekly Player Report for the signed-in user, read through
 * `favoritePlayersQueries.weeklyReport`; a missing or malformed week reads as
 * missing without a request. Opening an unread report marks it read.
 */
export function useWeeklyReport(weekStart: string | null): WeeklyReportState {
  const { token } = useAuth();
  const { markReportRead } = useFavoritePlayers();
  const isValidWeek = weekStart !== null && isWeekStart(weekStart);
  const reportQuery = useQuery({
    ...favoritePlayersQueries.weeklyReport(token ?? '', weekStart ?? ''),
    enabled: token !== null && isValidWeek,
  });
  const report = reportQuery.data;

  useEffect(() => {
    if (report && !report.read) markReportRead(report.weekStart);
  }, [report, markReportRead]);

  return {
    load: isValidWeek ? describeLoad(reportQuery) : { status: 'missing' },
    retry: () => void reportQuery.refetch(),
  };
}
