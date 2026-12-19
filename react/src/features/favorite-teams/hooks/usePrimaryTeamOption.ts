import type { PrimaryTeamOption } from '@/components/FavoriteCategoryMenu';
import { allowsPrimaryTeam } from '@/config/favoriteTeamRules';
import { useFavoriteTeams } from '@/features/favorite-teams/hooks/FavoriteTeamsContext';
import type { FavoriteTeam } from '@/features/favorite-teams/types/favoriteTeam';

/**
 * The fan category menu's Make primary toggle for a favorite team (one
 * primary per league); undefined in a league without a primary, for a team
 * that is not a favorite, or while the API predates the primary flag.
 */
export function usePrimaryTeamOption(
  team: FavoriteTeam | undefined,
): PrimaryTeamOption | undefined {
  const { canChoosePrimaryTeam, setTeamPrimary } = useFavoriteTeams();
  if (!team || !allowsPrimaryTeam(team.league) || !canChoosePrimaryTeam) {
    return undefined;
  }
  const isPrimary = team.isPrimary === true;
  return {
    isPrimary,
    onToggle: () => setTeamPrimary(team.triCode, team.league, !isPrimary),
  };
}
