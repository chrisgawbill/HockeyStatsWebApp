import { useAuth } from '@/lib/auth/AuthContext';
import { useFavoriteTeams } from '@/features/favorite-teams/hooks/FavoriteTeamsContext';
import type { FavoriteTeam } from '@/features/favorite-teams/types/favoriteTeam';
import { useSeason } from '@/features/season/hooks/SeasonContext';
import { getCurrentSeasonId } from '@/features/season/utils/seasonHelper';
import type { LeagueCardConfig } from '@/features/my-hockey/config/leagueCardConfig';
import { orderCardTeams } from '@/features/my-hockey/utils/favoriteTeamCard';

/**
 * The league's favorites its card follows, in accordion order (primary
 * first, up to the league's limit), while the card may show: signed in, the
 * saved session settled, and the current season selected (the card's record
 * is always the current one). Empty otherwise.
 */
export function useCardTeams(config: LeagueCardConfig): FavoriteTeam[] {
  const { isSignedIn, favorites } = useFavoriteTeams();
  const { isRestoring } = useAuth();
  const { season } = useSeason();
  if (!isSignedIn || isRestoring || season !== getCurrentSeasonId()) {
    return [];
  }
  return orderCardTeams(favorites, config);
}
