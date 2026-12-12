import { useCallback, useEffect, useState } from 'react';
import { fetchTeamGames } from '@/features/my-hockey/api/myHockeyApi';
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
 * the request with Up next (the API module reuses responses for a minute).
 * Pass null to load nothing.
 */
export function useTeamSchedule(triCode: string | null): TeamSchedule {
  const [load, setLoad] = useState<TeamScheduleLoad>({ status: 'idle' });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!triCode) {
      setLoad({ status: 'idle' });
      return;
    }
    let isCurrent = true;
    setLoad({ status: 'loading' });
    fetchTeamGames(triCode)
      .then((games) => {
        if (isCurrent)
          setLoad({ status: 'ready', games, loadedAt: Date.now() });
      })
      .catch(() => {
        if (isCurrent) setLoad({ status: 'error' });
      });
    return () => {
      isCurrent = false;
    };
  }, [triCode, attempt]);

  const retry = useCallback(() => setAttempt((count) => count + 1), []);
  return { load, retry };
}
