import { useEffect, useState } from 'react';
import { getCurrentSeasonId } from '@/features/season/utils/seasonHelper';
import {
  fetchYoungCoreSource,
  type YoungCoreSource,
} from '@/features/my-hockey/api/youngCoreApi';

/** The season before `seasonId`, e.g. "20252026" for "20262027". */
function getPreviousSeasonId(seasonId: string): string {
  const startYear = Number(seasonId.slice(0, 4)) - 1;
  return `${startYear}${startYear + 1}`;
}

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
  const [loaded, setLoaded] = useState<YoungCoreSource | null>(null);

  useEffect(() => {
    let isCurrent = true;
    setLoaded(null);
    const season = getCurrentSeasonId();
    fetchYoungCoreSource({
      triCode,
      teamId,
      season,
      lastSeason: getPreviousSeasonId(season),
    })
      .then((source) => {
        if (isCurrent) setLoaded(source);
      })
      .catch(() => {
        if (isCurrent) setLoaded(null);
      });
    return () => {
      isCurrent = false;
    };
  }, [triCode, teamId]);

  return loaded;
}
