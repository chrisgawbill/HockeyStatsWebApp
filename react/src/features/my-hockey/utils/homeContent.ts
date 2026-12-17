/**
 * What home shows under its title: nothing yet (a saved session or the
 * favorites are still loading), the sign-in invitation, the pick-favorites
 * invitation, or the fan's favorites.
 */
export type HomeContent = 'waiting' | 'signedOut' | 'noFavorites' | 'favorites';

export interface HomeFacts {
  /** A saved session is still being checked. */
  isRestoring: boolean;
  isSignedIn: boolean;
  /** Both the team and the player favorites requests have answered. */
  hasLoadedFavorites: boolean;
  /** Favorite teams and players in every league. */
  favoriteCount: number;
}

/** Chooses home's content from the session and the fan's favorites. */
export function chooseHomeContent({
  isRestoring,
  isSignedIn,
  hasLoadedFavorites,
  favoriteCount,
}: HomeFacts): HomeContent {
  if (isRestoring) return 'waiting';
  if (!isSignedIn) return 'signedOut';
  if (favoriteCount > 0) return 'favorites';
  return hasLoadedFavorites ? 'noFavorites' : 'waiting';
}
