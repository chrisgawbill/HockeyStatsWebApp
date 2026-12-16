import { useAuth } from '@/lib/auth/AuthContext';
import type { LeagueCardConfig } from '@/lib/leagueCardConfig';
import { useAfterActionReports } from '@/features/after-action-reports/hooks/AfterActionReportsContext';
import type { FavoriteTeam } from '@/features/after-action-reports/types/afterActionReport';
import { useSeason } from '@/features/season/hooks/SeasonContext';
import { getCurrentSeasonId } from '@/features/season/utils/seasonHelper';
import { selectCardTeams } from '@/features/my-hockey/utils/favoriteTeamCard';

const NO_TEAMS: FavoriteTeam[] = [];

/**
 * The league's favorite teams in accordion order (see `selectCardTeams`)
 * while its cards may show: the league switched on, signed in, the saved
 * session settled, and the current season selected (the card's record is
 * always the current one). Empty otherwise.
 */
export function useCardTeams(config: LeagueCardConfig): FavoriteTeam[] {
  const { isSignedIn, favorites } = useAfterActionReports();
  const { isRestoring } = useAuth();
  const { season } = useSeason();
  if (
    !config.isEnabled ||
    !isSignedIn ||
    isRestoring ||
    season !== getCurrentSeasonId()
  ) {
    return NO_TEAMS;
  }
  return selectCardTeams(favorites, config);
}
