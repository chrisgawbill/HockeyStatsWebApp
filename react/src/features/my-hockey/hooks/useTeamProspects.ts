import { useQuery } from '@tanstack/react-query';
import type { TeamProspects } from '@/features/my-hockey/api/prospectsApi';
import { myHockeyQueries } from '@/features/my-hockey/api/myHockeyQueries';

/**
 * A team's prospects. Null while loading and when the request fails (the API
 * client logs the failure): the prospects section is optional, so a failure
 * hides it rather than showing a card error.
 */
export function useTeamProspects(triCode: string): TeamProspects | null {
  const prospectsQuery = useQuery(myHockeyQueries.prospects(triCode));
  return prospectsQuery.data ?? null;
}
