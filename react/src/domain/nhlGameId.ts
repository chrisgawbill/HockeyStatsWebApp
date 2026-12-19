/**
 * Reads the parts of a 10-digit NHL game id, e.g. 2025030123: the season's
 * start year (2025), the game type (02 regular season, 03 playoffs) and, for
 * a playoff game, the round (1), series (2) and game (3).
 */

const REGULAR_SEASON_TYPE = '02';
const PLAYOFF_TYPE = '03';

function readGameType(gameId: number): string {
  return String(gameId).slice(4, 6);
}

export function isRegularSeasonGameId(gameId: number): boolean {
  return readGameType(gameId) === REGULAR_SEASON_TYPE;
}

export function isPlayoffGameId(gameId: number): boolean {
  return readGameType(gameId) === PLAYOFF_TYPE;
}

/** A playoff game's round, 1 to 4 (the Stanley Cup Final). */
export function getPlayoffRound(gameId: number): number {
  return Number(String(gameId).charAt(7));
}

/** A playoff game's number in its series, 1 to 7. */
export function getPlayoffGameNumber(gameId: number): number {
  return Number(String(gameId).charAt(9));
}

/** The season a game belongs to, e.g. "20252026" for 2025020001. */
export function getSeasonIdOfGame(gameId: number): string {
  const startYear = Number(String(gameId).slice(0, 4));
  return `${startYear}${startYear + 1}`;
}
