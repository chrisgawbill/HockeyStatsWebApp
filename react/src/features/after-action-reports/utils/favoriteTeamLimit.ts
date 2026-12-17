import { getFavoriteTeamLimit } from '@/lib/favoriteTeamRules';
import { LEAGUE_LABELS, parseLeague, type League } from '@/lib/league';
import type { TrimNotice } from '@/features/after-action-reports/types/afterActionReport';

/** The league and limit a refused favorite ran into. */
export interface FavoriteTeamLimit {
  league: League;
  limit: number;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function isTriCodeList(value: unknown): value is string[] {
  return (
    Array.isArray(value) && value.every((code) => typeof code === 'string')
  );
}

/**
 * Reads the API's 409 body (`{ error: "favorite_team_limit", league, limit,
 * message }`). A body without a known league or a positive whole limit falls
 * back to the league the fan tried and that league's rule.
 */
export function readFavoriteTeamLimit(
  body: unknown,
  attemptedLeague: League,
): FavoriteTeamLimit {
  const fields = isRecord(body) ? body : {};
  const league =
    parseLeague(typeof fields.league === 'string' ? fields.league : null) ??
    attemptedLeague;
  const limit =
    typeof fields.limit === 'number' &&
    Number.isInteger(fields.limit) &&
    fields.limit > 0
      ? fields.limit
      : getFavoriteTeamLimit(league);
  return { league, limit };
}

/** The star's message for a refused favorite. */
export function describeFavoriteTeamLimit({
  league,
  limit,
}: FavoriteTeamLimit): string {
  const teams = limit === 1 ? 'team' : 'teams';
  return `You can follow up to ${limit} ${LEAGUE_LABELS[league]} ${teams}. Unfavorite one first.`;
}

/**
 * Reads `trimNotices` from the favorites response: missing or not a list
 * reads as none, so an older API still works, and malformed entries are
 * dropped.
 */
export function readTrimNotices(value: unknown): TrimNotice[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((entry): TrimNotice[] => {
    if (!isRecord(entry)) return [];
    const league = parseLeague(
      typeof entry.league === 'string' ? entry.league : null,
    );
    if (!league || !isTriCodeList(entry.kept)) return [];
    return [
      {
        league,
        kept: entry.kept,
        removed: isTriCodeList(entry.removed) ? entry.removed : [],
        trimmedAt: typeof entry.trimmedAt === 'string' ? entry.trimmedAt : '',
      },
    ];
  });
}
