import type { League } from '@/config/league';
import { GetGameBoxscore } from '@/features/game-detail/api/gameDetailApi';
import { getScheduleClockLabel } from '@/features/game-detail/utils/gameDetailHelper';

/** The live fields the schedule copies onto a game it is refreshing. */
export interface LiveGameScore {
  homeScore: number | undefined;
  awayScore: number | undefined;
  periodType: string | undefined;
  gameState: string | undefined;
  /** "P2 · 12:34" while live, otherwise null. */
  clockLabel: string | null;
}

/**
 * Fetches one game's box score and returns its live score fields, or
 * undefined when the payload is missing the team data needed to update safely.
 * One attempt: the schedule reads it through Query, which owns the retries.
 * The schedule's one way into game-detail (named lint exception, ARCH-07).
 */
export async function fetchLiveGameScore(
  gameId: number,
  league: League,
): Promise<LiveGameScore | undefined> {
  const boxscore = await GetGameBoxscore(gameId, league);
  if (!boxscore?.homeTeam || !boxscore?.awayTeam) return undefined;
  return {
    homeScore: boxscore.homeTeam.score,
    awayScore: boxscore.awayTeam.score,
    periodType: boxscore.periodDescriptor?.periodType,
    gameState: boxscore.gameState,
    clockLabel: getScheduleClockLabel(boxscore),
  };
}
