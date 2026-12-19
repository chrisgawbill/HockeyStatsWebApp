import { ScheduledGame } from '@/domain/scheduledGame';
import {
  isCompletedGameState,
  isInProgressGameState,
} from '@/domain/gameStatus';
import type { LiveGameScore } from '@/features/game-detail/api/liveGameScore';

/** One game's refreshed score fields, tagged with the game they belong to. */
export interface LiveGameUpdate extends LiveGameScore {
  gameId: number;
}

/** Refreshed scores by game id, as the schedule merges them in. */
export type LiveGameUpdatesById = Record<number, LiveGameUpdate>;

/** Which games refresh their score from the boxscore, and how. */
export interface ScoreRefreshPlan {
  /** In-progress games, polled while live. */
  liveGameIds: number[];
  /** Past games missing a score or a final state, fetched once. */
  pastGameIds: number[];
}

/**
 * Returns true when a game is in the past and either both scores are still
 * absent or it is not yet marked final. `== null` is deliberate because
 * missing scores can arrive as null or undefined depending on which layer
 * produced the ScheduledGame. `now` is injectable for tests.
 */
export function doesGameNeedToUpdate(
  game: ScheduledGame,
  now: Date = new Date(),
): boolean {
  const today = new Date(now);
  today.setHours(0, 0, 0, 0);
  const isMissingScores = game.homeScore == null && game.awayScore == null;
  return (
    game.date < today &&
    (isMissingScores || !isCompletedGameState(game.gameState))
  );
}

/**
 * Splits the season's games into those polled while live and past games
 * backfilled once. A game is in at most one list: a live game is polled even
 * when its date has passed.
 */
export function planScoreRefreshes(
  games: ScheduledGame[],
  now: Date = new Date(),
): ScoreRefreshPlan {
  const liveGameIds: number[] = [];
  const pastGameIds: number[] = [];
  for (const game of games) {
    if (isInProgressGameState(game.gameState)) liveGameIds.push(game.gameId);
    else if (doesGameNeedToUpdate(game, now)) pastGameIds.push(game.gameId);
  }
  return { liveGameIds, pastGameIds };
}

/**
 * True while a polled game should keep polling: until its refreshed state
 * says it is no longer in progress. No answer yet, or an answer without a
 * state, keeps polling.
 */
export function isStillLive(update: LiveGameUpdate | null | undefined) {
  return !update?.gameState || isInProgressGameState(update.gameState);
}

/**
 * Collects the refreshed scores that arrived, keyed by game id. Takes query
 * results so it can serve as a `useQueries` combine; failed or empty ones are
 * skipped.
 */
export function collectLiveGameUpdates(
  results: { data?: LiveGameUpdate | null }[],
): LiveGameUpdatesById {
  const updatesById: LiveGameUpdatesById = {};
  for (const { data } of results) {
    if (data) updatesById[data.gameId] = data;
  }
  return updatesById;
}

/**
 * A copy of `game` with the score, game state, period type and clock from its
 * refreshed boxscore, keeping the schedule's values where the boxscore has
 * none.
 */
export function applyLiveGameUpdate(
  game: ScheduledGame,
  update: LiveGameUpdate,
): ScheduledGame {
  return new ScheduledGame(
    game.gameId,
    game.date,
    game.gameTime,
    game.dayOfWeek,
    game.venue,
    game.homeTeam,
    game.homeLogo,
    update.homeScore ?? game.homeScore,
    game.awayTeam,
    game.awayLogo,
    update.awayScore ?? game.awayScore,
    game.broadcasts,
    '',
    game.gameCenter,
    game.isPlayoff,
    game.isPreseason,
    game.playoffRound,
    update.periodType ?? game.periodType,
    game.seriesWins,
    game.topSeedTeamAbbrev,
    game.bottomSeedTeamAbbrev,
    update.gameState ?? game.gameState,
    update.clockLabel,
  );
}

/**
 * The season's games with every refreshed score swapped in. Returns `games`
 * itself when nothing was refreshed, so the list keeps its identity.
 */
export function mergeLiveGameUpdates(
  games: ScheduledGame[],
  updatesById: LiveGameUpdatesById,
): ScheduledGame[] {
  if (Object.keys(updatesById).length === 0) return games;
  return games.map((game) => {
    const update = updatesById[game.gameId];
    return update ? applyLiveGameUpdate(game, update) : game;
  });
}
