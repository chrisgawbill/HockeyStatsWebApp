import { useEffect, useState } from 'react';
import {
  fetchTeamProspects,
  type TeamProspects,
} from '@/features/my-hockey/api/prospectsApi';

/**
 * A team's prospects. Null while loading and when the request fails (the API
 * client logs the failure): the prospects section is optional, so a failure
 * hides it rather than showing a card error.
 */
export function useTeamProspects(triCode: string): TeamProspects | null {
  const [teamProspects, setTeamProspects] = useState<TeamProspects | null>(
    null,
  );

  useEffect(() => {
    let isCurrent = true;
    setTeamProspects(null);
    fetchTeamProspects(triCode)
      .then((prospects) => {
        if (isCurrent) setTeamProspects(prospects);
      })
      .catch(() => {
        if (isCurrent) setTeamProspects(null);
      });
    return () => {
      isCurrent = false;
    };
  }, [triCode]);

  return teamProspects;
}
