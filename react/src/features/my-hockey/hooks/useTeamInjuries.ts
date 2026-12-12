import { useEffect, useState } from 'react';
import {
  fetchTeamInjuries,
  type TeamInjuries,
} from '@/features/my-hockey/api/injuriesApi';

/**
 * A team's injuries. Null while loading and when the request fails (the API
 * client logs it): "who's back" is optional, so a failure hides it rather
 * than showing a card error.
 */
export function useTeamInjuries(triCode: string): TeamInjuries | null {
  const [teamInjuries, setTeamInjuries] = useState<TeamInjuries | null>(null);

  useEffect(() => {
    let isCurrent = true;
    setTeamInjuries(null);
    fetchTeamInjuries(triCode)
      .then((injuries) => {
        if (isCurrent) setTeamInjuries(injuries);
      })
      .catch(() => {
        if (isCurrent) setTeamInjuries(null);
      });
    return () => {
      isCurrent = false;
    };
  }, [triCode]);

  return teamInjuries;
}
