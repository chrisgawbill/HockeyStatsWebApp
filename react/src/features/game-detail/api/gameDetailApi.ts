import { get } from '@/lib/apiClient';
import { League, getLeagueQueryValue } from '@/config/league';
import {
  GameDetailBoxscore,
  GameLanding,
} from '@/features/game-detail/types/gameDetail';
import { GamePlayByPlay } from '@/features/game-detail/types/playByPlay';

/**
 * Single-game endpoints. Each makes one attempt: the game page and the
 * schedule's live scores read them through Query, which owns the retries.
 */
export function GetGameLanding(gameID: number): Promise<GameLanding> {
  return get<GameLanding>(`/schedule/landing/${gameID}`);
}

/** A game's boxscore. */
export function GetGameBoxscore(
  gameID: number,
  league: League = 'nhl',
): Promise<GameDetailBoxscore> {
  return get<GameDetailBoxscore>(`/schedule/${gameID}`, {
    league: getLeagueQueryValue(league),
  });
}

/** A game's shot and goal events for the shot map and game flow (404 until the API route deploys). */
export function GetGamePlayByPlay(gameID: number): Promise<GamePlayByPlay> {
  return get<GamePlayByPlay>(`/schedule/playbyplay/${gameID}`);
}
