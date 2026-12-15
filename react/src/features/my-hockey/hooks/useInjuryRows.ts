import { useCallback, useEffect, useState } from 'react';
import type { WhosBackRow } from '@/components/WhosBack';
import { formatUpdatedLabel } from '@/lib/dateFormat';
import {
  fetchTeamInjuries,
  type TeamInjuries,
} from '@/features/my-hockey/api/injuriesApi';
import { buildWhosBackRows } from '@/features/my-hockey/utils/injuryRows';

export type TeamInjuriesLoad =
  { status: 'loading' | 'error' } | { status: 'ready'; injuries: TeamInjuries };

export interface InjuryRowsState {
  load: TeamInjuriesLoad;
  /** The injured players as rows, soonest back first; none until ready. */
  rows: WhosBackRow[];
  /** "Updated Dec 12"; null until ready or when the source gives no time. */
  updatedLabel: string | null;
  /** Asks for the injuries again after an error. */
  retry: () => void;
}

/**
 * A team's injuries as the rows the favorite team card and the team page
 * list, with their own loading and error state (the API client logs a
 * failure). The card hides its section unless it is ready; the team page
 * shows its loading and error.
 */
export function useInjuryRows(triCode: string): InjuryRowsState {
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
  if (load.status !== 'ready') {
    return { load, rows: [], updatedLabel: null, retry };
  }
  return {
    load,
    rows: buildWhosBackRows(load.injuries.players, new Date()),
    updatedLabel: formatUpdatedLabel(load.injuries.updatedAt),
    retry,
  };
}
