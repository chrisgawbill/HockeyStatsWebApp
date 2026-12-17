import type { League } from '@/lib/league';
import type { FavoriteTeam } from '@/features/after-action-reports/types/afterActionReport';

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

/**
 * Shows `optimisticFavorites` at once, then the saved favorites; when the
 * save fails it restores `previousFavorites`, logs the failure and rejects.
 */
export async function saveFavoritesWithRollback({
  previousFavorites,
  optimisticFavorites,
  save,
  showFavorites,
  failureDescription,
}: {
  previousFavorites: FavoriteTeam[];
  optimisticFavorites: FavoriteTeam[];
  save: () => Promise<FavoriteTeam[]>;
  showFavorites: (favorites: FavoriteTeam[]) => void;
  /** Ends "Failed to …" in the console, e.g. "update push mute". */
  failureDescription: string;
}): Promise<void> {
  showFavorites(optimisticFavorites);
  try {
    showFavorites(await save());
  } catch (error) {
    console.error(`Failed to ${failureDescription}:`, error);
    showFavorites(previousFavorites);
    throw error;
  }
}
