import { parseLeague, type League } from '@/config/league';

/**
 * Where a game link goes. A game that has not started previews on the
 * head-to-head page (`/matchup?teamA=<away>&teamB=<home>&game=<id>`); every
 * other game opens its game page (`/game/:gameId`). Takes bare values so any
 * feature's game model can use it.
 */

/** The facts a game link needs, from any feature's game model. */
export interface GameLinkFacts {
  gameId: number;
  gameState: string;
  /** Scheduled start, an ISO timestamp or a Date. */
  startTime: string | Date;
  awayTeam: string;
  homeTeam: string;
}

/**
 * True for a future or pregame game whose start time is still ahead. Once the
 * scheduled start passes the game page decides, so a season list loaded
 * before puck drop never sends a started game back to its preview. A missing
 * or unreadable start time counts as still ahead.
 */
export function isPreviewGame(
  gameState: string,
  startTime: string | Date,
  now: Date = new Date(),
): boolean {
  if (gameState !== 'FUT' && gameState !== 'PRE') return false;
  const startMs = new Date(startTime).getTime();
  return Number.isNaN(startMs) || startMs > now.getTime();
}

/** The head-to-head page for two teams, with no game picked. */
export function getMatchupPath(teamA: string, teamB: string): string {
  return `/matchup?${new URLSearchParams({ teamA, teamB }).toString()}`;
}

/** The head-to-head page previewing one game, away team first. */
export function getMatchupPreviewPath({
  gameId,
  awayTeam,
  homeTeam,
}: Pick<GameLinkFacts, 'gameId' | 'awayTeam' | 'homeTeam'>): string {
  return `${getMatchupPath(awayTeam, homeTeam)}&game=${gameId}`;
}

/** The one league the matchup page shows. */
export const MATCHUP_LEAGUE: League = 'nhl';

/**
 * The game page's own league query key. A game link names its game's league
 * here, so the game page loads that league whichever league the visitor last
 * picked; unlike `?league=`, it does not change the remembered league.
 */
export const GAME_LEAGUE_PARAM = 'gameLeague';

/** The game page for a game of `league`. */
export function getGamePagePath(gameId: number, league: League): string {
  return `/game/${gameId}?${new URLSearchParams({
    [GAME_LEAGUE_PARAM]: league,
  }).toString()}`;
}

/** The league a game page URL names, or null when it names none. */
export function readGameLeague(search: string): League | null {
  return parseLeague(new URLSearchParams(search).get(GAME_LEAGUE_PARAM));
}

/**
 * The route a game link opens: the matchup preview before puck drop, else the
 * game page in the game's league. The matchup page is NHL only, so games of
 * other leagues always open the game page.
 */
export function getGamePath(
  game: GameLinkFacts,
  now: Date,
  league: League,
): string {
  return league === MATCHUP_LEAGUE &&
    isPreviewGame(game.gameState, game.startTime, now)
    ? getMatchupPreviewPath(game)
    : getGamePagePath(game.gameId, league);
}
