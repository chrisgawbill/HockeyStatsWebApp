import { useQuery } from '@tanstack/react-query';
import type { WhosBackRow } from '@/components/WhosBack';
import { formatUpdatedLabel } from '@/lib/dateFormat';
import { queryLoadState } from '@/lib/queryLoadState';
import type { TeamInjuries } from '@/features/teams/api/injuriesApi';
import { teamsQueries } from '@/features/teams/api/teamsQueries';
import { buildWhosBackRows } from '@/features/teams/utils/injuryRows';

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
 * shows its loading and error. Both read one query per team.
 */
export function useInjuryRows(triCode: string): InjuryRowsState {
  const injuriesQuery = useQuery(teamsQueries.injuries(triCode));
  const { hasLoadError } = queryLoadState(injuriesQuery);
  const retry = () => {
    injuriesQuery.refetch();
  };
  const injuries = injuriesQuery.data;
  if (!injuries || hasLoadError) {
    const load: TeamInjuriesLoad = {
      status: hasLoadError ? 'error' : 'loading',
    };
    return { load, rows: [], updatedLabel: null, retry };
  }
  return {
    load: { status: 'ready', injuries },
    rows: buildWhosBackRows(injuries.players, new Date()),
    updatedLabel: formatUpdatedLabel(injuries.updatedAt),
    retry,
  };
}
