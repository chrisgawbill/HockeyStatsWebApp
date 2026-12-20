import type { League } from '@/config/league';
import type { FavoriteTeam } from '@/domain/favoriteTeam';

/** True when the favorites API reports the primary flag (API-TEAMCARD-01). */
export function supportsPrimaryTeam(favorites: FavoriteTeam[]): boolean {
  return favorites.some((team) => team.isPrimary !== undefined);
}

/**
 * The favorites after making a team its league's only primary one, or after
 * clearing its flag. Other leagues' primaries stay; other teams keep theirs
 * when clearing.
 */
export function withPrimaryTeam(
  favorites: FavoriteTeam[],
  league: League,
  triCode: string,
  isPrimary: boolean,
): FavoriteTeam[] {
  return favorites.map((team) => {
    if (team.league !== league) return team;
    if (team.triCode === triCode) return { ...team, isPrimary };
    return isPrimary ? { ...team, isPrimary: false } : team;
  });
}
