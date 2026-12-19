import { get, getWithRetry, type QueryParams } from '@/lib/apiClient';
import { READ_RETRY_POLICY } from '@/config/queryDefaults';
import { League, getLeagueQueryValue } from '@/config/league';
import {
  GameDetailBoxscore,
  GameLanding,
} from '@/features/game-detail/types/gameDetail';
import { GamePlayByPlay } from '@/features/game-detail/types/playByPlay';

/**
 * Single-game endpoints. The boxscore has two reads: `GetGameDetails` retries
 * for the game page, and `GetGameBoxscore` makes one attempt for the
 * schedule's live scores, whose retries Query owns.
 */
export function GetGameLanding(gameID: number): Promise<GameLanding> {
  return getWithRetry<GameLanding>(
    READ_RETRY_POLICY,
    `/schedule/landing/${gameID}`,
  );
}

/** The boxscore endpoint's path and query for one game. */
function boxscoreRequest(
  gameID: number,
  league: League,
): [path: string, params: QueryParams] {
  return [`/schedule/${gameID}`, { league: getLeagueQueryValue(league) }];
}

/** A game's boxscore, retrying transient failures (the game page). */
export function GetGameDetails(
  gameID: number,
  league: League = 'nhl',
): Promise<GameDetailBoxscore> {
  return getWithRetry<GameDetailBoxscore>(
    READ_RETRY_POLICY,
    ...boxscoreRequest(gameID, league),
  );
}

/** A game's boxscore in one attempt, for reads whose retries Query owns. */
export function GetGameBoxscore(
  gameID: number,
  league: League = 'nhl',
): Promise<GameDetailBoxscore> {
  return get<GameDetailBoxscore>(...boxscoreRequest(gameID, league));
}

/** A game's shot and goal events for the shot map and game flow (404 until the API route deploys). */
export function GetGamePlayByPlay(gameID: number): Promise<GamePlayByPlay> {
  return getWithRetry<GamePlayByPlay>(
    READ_RETRY_POLICY,
    `/schedule/playbyplay/${gameID}`,
  );
}
