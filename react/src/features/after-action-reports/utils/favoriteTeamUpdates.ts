import type { FavoriteTeam } from '@/features/after-action-reports/types/afterActionReport';

/** True when the favorites API reports the primary flag (API-TEAMCARD-01). */
export function supportsPrimaryTeam(favorites: FavoriteTeam[]): boolean {
  return favorites.some((team) => team.isPrimary !== undefined);
}

/**
 * The favorites after making an NHL team the only primary one, or after
 * clearing its flag; other teams keep theirs when clearing.
 */
export function withPrimaryTeam(
  favorites: FavoriteTeam[],
  triCode: string,
  isPrimary: boolean,
): FavoriteTeam[] {
  return favorites.map((team) => {
    const isTarget = team.league === 'nhl' && team.triCode === triCode;
    if (isTarget) return { ...team, isPrimary };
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
