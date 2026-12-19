import type { FanTier } from '@/domain/favoriteCategory';
import type { League } from '@/config/league';

/** A favorite team and when it was favorited (ISO timestamp). */
export interface FavoriteTeam {
  /** AHL and NHL tri-codes can match (`TOR`), so a favorite is league + code. */
  league: League;
  triCode: string;
  since: string;
  /** True when phone push is muted for this team (inbox still lists it). */
  pushMuted: boolean;
  tier: FanTier;
  label: string | null;
  /** The team the home team card follows; false when the API predates it. */
  isPrimary?: boolean;
}

/**
 * A one-time note that a league's favorites were trimmed to its limit
 * (API-HUB-01): the tri-codes kept, in keep order, and those removed.
 */
export interface TrimNotice {
  league: League;
  kept: string[];
  removed: string[];
  /** ISO timestamp of the trim. */
  trimmedAt: string;
}

/** The signed-in fan's favorite teams and any trim notices not yet dismissed. */
export interface FavoriteTeamsSnapshot {
  favorites: FavoriteTeam[];
  trimNotices: TrimNotice[];
}

/** The league and limit a refused favorite ran into. */
export interface FavoriteTeamLimit {
  league: League;
  limit: number;
}

/**
 * Thrown by `toggleFavorite` when the API refused a team past its league's
 * limit; `limit` names the league and the limit.
 */
export class FavoriteTeamLimitError extends Error {
  constructor(public readonly limit: FavoriteTeamLimit) {
    super('Favorite team limit reached');
    this.name = 'FavoriteTeamLimitError';
  }
}
