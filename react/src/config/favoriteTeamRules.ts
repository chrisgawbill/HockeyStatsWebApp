import type { League } from '@/config/league';

/**
 * Favorite team rules, mirroring the API's (API-HUB-01): the most teams a
 * fan can follow in each league, and whether a league has one primary team.
 * The 409 the API sends past a limit names the league and its limit; these
 * values stand in when it does not.
 */
export const FAVORITE_TEAM_RULES: Readonly<
  Record<League, { teamLimit: number; hasPrimary: boolean }>
> = {
  nhl: { teamLimit: 3, hasPrimary: true },
  ahl: { teamLimit: 3, hasPrimary: true },
  pwhl: { teamLimit: 3, hasPrimary: true },
};

/** The most favorite teams a fan can follow in `league`. */
export function getFavoriteTeamLimit(league: League): number {
  return FAVORITE_TEAM_RULES[league].teamLimit;
}

/** Whether a favorite team in `league` can be its primary team. */
export function allowsPrimaryTeam(league: League): boolean {
  return FAVORITE_TEAM_RULES[league].hasPrimary;
}
