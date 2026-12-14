import { useEffect, useState } from 'react';
import { getCurrentSeasonId } from '@/features/season/utils/seasonHelper';
import {
  fetchYoungCoreRecent,
  type YoungCoreRecentLine,
} from '@/features/my-hockey/api/youngCoreRecentApi';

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
  const [recent, setRecent] = useState<Map<number, YoungCoreRecentLine> | null>(
    null,
  );

  useEffect(() => {
    if (!enabled) return;
    let isCurrent = true;
    setRecent(null);
    fetchYoungCoreRecent(triCode, getCurrentSeasonId())
      .then((lines) => {
        if (isCurrent) setRecent(lines);
      })
      .catch(() => {
        if (isCurrent) setRecent(null);
      });
    return () => {
      isCurrent = false;
    };
  }, [triCode, enabled]);

  return recent;
}
