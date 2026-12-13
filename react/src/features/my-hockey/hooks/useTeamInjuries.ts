import { useCallback, useEffect, useState } from 'react';
import {
  fetchTeamInjuries,
  type TeamInjuries,
} from '@/features/my-hockey/api/injuriesApi';

export type TeamInjuriesLoad =
  { status: 'loading' | 'error' } | { status: 'ready'; injuries: TeamInjuries };

export interface TeamInjuriesState {
  load: TeamInjuriesLoad;
  /** Asks for the injuries again after an error. */
  retry: () => void;
}

/**
 * A team's injuries, with their own loading and error state (the API client
 * logs a failure). The card hides the section unless it is ready; the team
 * page shows its loading and error.
 */
export function useTeamInjuries(triCode: string): TeamInjuriesState {
  const [load, setLoad] = useState<TeamInjuriesLoad>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let isCurrent = true;
    setLoad({ status: 'loading' });
    fetchTeamInjuries(triCode)
      .then((injuries) => {
        if (isCurrent) setLoad({ status: 'ready', injuries });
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
