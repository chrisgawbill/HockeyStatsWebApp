import { useQuery } from '@tanstack/react-query';
import { getCurrentSeasonId } from '@/domain/season';
import type { YoungCoreRecentLine } from '@/features/my-hockey/api/youngCoreRecentApi';
import { myHockeyQueries } from '@/features/my-hockey/api/myHockeyQueries';

/**
 * The young core's last-10 totals for the current season once `enabled`
 * (the section has rows). Null while loading and when the request fails
 * (the API client logs it): without them the section keeps its season view
 * and shows no toggle.
 */
export function useYoungCoreRecent(
  triCode: string,
  enabled: boolean,
): Map<number, YoungCoreRecentLine> | null {
  const recentQuery = useQuery({
    ...myHockeyQueries.youngCoreRecent(triCode, getCurrentSeasonId()),
    enabled,
  });
  return recentQuery.data ?? null;
}
