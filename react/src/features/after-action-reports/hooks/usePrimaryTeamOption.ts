import type { PrimaryTeamOption } from '@/components/FavoriteCategoryMenu';
import { useAfterActionReports } from '@/features/after-action-reports/hooks/AfterActionReportsContext';
import type { FavoriteTeam } from '@/features/after-action-reports/types/afterActionReport';

/**
 * The fan category menu's Make primary toggle for a favorite team; undefined
 * for an AHL team, a team that is not a favorite, or while the API predates
 * the primary flag.
 */
export function usePrimaryTeamOption(
  team: FavoriteTeam | undefined,
): PrimaryTeamOption | undefined {
  const { canChoosePrimaryTeam, setTeamPrimary } = useAfterActionReports();
  if (!team || team.league !== 'nhl' || !canChoosePrimaryTeam) {
    return undefined;
  }
  const isPrimary = team.isPrimary === true;
  return {
    isPrimary,
    onToggle: () => setTeamPrimary(team.triCode, !isPrimary),
  };
}
