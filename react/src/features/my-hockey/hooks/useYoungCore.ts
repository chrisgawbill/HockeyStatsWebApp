import { useQuery } from '@tanstack/react-query';
import { getCurrentSeasonId } from '@/domain/season';
import type { YoungCoreSource } from '@/features/my-hockey/api/youngCoreApi';
import { myHockeyQueries } from '@/features/my-hockey/api/myHockeyQueries';

/**
 * The young core's roster and season lines for the current season. Null
 * while loading and when a request fails (the API client logs it): the
 * section is optional, so a failure hides it rather than showing a card
 * error.
 */
export function useYoungCore(
  triCode: string,
  teamId: number,
): YoungCoreSource | null {
  const youngCoreQuery = useQuery(
    myHockeyQueries.youngCore(triCode, teamId, getCurrentSeasonId()),
  );
  return youngCoreQuery.data ?? null;
}
