import { useEffect, useState } from 'react';
import {
  fetchPlayoffOdds,
  type PlayoffOdds,
} from '@/features/my-hockey/api/playoffOddsApi';

/**
 * The latest simulated playoff odds while `enabled`. Null while loading and
 * when the request fails (the API client logs the failure): without odds the
 * team card is neutral, never an error.
 */
export function usePlayoffOdds(enabled: boolean): PlayoffOdds | null {
  const [playoffOdds, setPlayoffOdds] = useState<PlayoffOdds | null>(null);

  useEffect(() => {
    if (!enabled) return;
    let isCurrent = true;
    fetchPlayoffOdds()
      .then((odds) => {
        if (isCurrent) setPlayoffOdds(odds);
      })
      .catch(() => {
        if (isCurrent) setPlayoffOdds(null);
      });
    return () => {
      isCurrent = false;
    };
  }, [enabled]);

  return playoffOdds;
}
