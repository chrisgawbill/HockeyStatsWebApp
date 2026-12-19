import { defaultHeadshotUrl, playerHeadshotUrl } from '@/config/assetUrls';

/** NHL headshot ("mug") URLs shared by the player lists. */

/** The NHL's generic silhouette, shown when a player's photo is missing. */
export const DEFAULT_HEADSHOT_URL = defaultHeadshotUrl;

/** The NHL headshot for a player in one season with one team. */
export function getSeasonHeadshotUrl(
  seasonId: string,
  teamTriCode: string,
  playerId: number,
): string {
  return playerHeadshotUrl('nhl', { playerId, seasonId, teamTriCode });
}
