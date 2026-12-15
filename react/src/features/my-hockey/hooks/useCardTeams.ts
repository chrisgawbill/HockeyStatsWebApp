import { useAuth } from '@/lib/auth/AuthContext';
import { useAfterActionReports } from '@/features/after-action-reports/hooks/AfterActionReportsContext';
import type { FavoriteTeam } from '@/features/after-action-reports/types/afterActionReport';
import { useSeason } from '@/features/season/hooks/SeasonContext';
import { getCurrentSeasonId } from '@/features/season/utils/seasonHelper';
import {
  selectPrimaryTeam,
  selectSecondTeam,
} from '@/features/my-hockey/utils/favoriteTeamCard';

/** The NHL favorites the card and the strip under it follow. */
export interface CardTeams {
  primaryTeam: FavoriteTeam | null;
  secondTeam: FavoriteTeam | null;
}

/**
 * The primary and second NHL favorites while the card may show: signed in,
 * the saved session settled, and the current season selected (the card's
 * record is always the current one).
 */
export function useCardTeams(): CardTeams {
  const { isSignedIn, favorites } = useAfterActionReports();
  const { isRestoring } = useAuth();
  const { season } = useSeason();
  if (!isSignedIn || isRestoring || season !== getCurrentSeasonId()) {
    return { primaryTeam: null, secondTeam: null };
  }
  return {
    primaryTeam: selectPrimaryTeam(favorites),
    secondTeam: selectSecondTeam(favorites),
  };
}
