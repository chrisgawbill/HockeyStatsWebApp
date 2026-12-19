import { getPlayoffRound, isPlayoffGameId } from '@/domain/nhlGameId';

const MINUTE_MS = 60_000;
const HOUR_MS = 60 * MINUTE_MS;
const DAY_MS = 24 * HOUR_MS;

/** The schedule facts the Game 1 countdown reads. */
export interface CountdownGame {
  gameId: number;
  /** Scheduled start, ISO UTC. */
  startTime: string;
}

/**
 * The team's first-round Game 1: its earliest first-round playoff game with
 * a readable start. Null while the playoff schedule has none ("Game 1 date
 * TBD").
 */
export function findGameOne<Game extends CountdownGame>(
  games: Game[],
): Game | null {
  let gameOne: Game | null = null;
  for (const game of games) {
    if (!isPlayoffGameId(game.gameId) || getPlayoffRound(game.gameId) !== 1) {
      continue;
    }
    const startMs = new Date(game.startTime).getTime();
    if (Number.isNaN(startMs)) continue;
    if (!gameOne || startMs < new Date(gameOne.startTime).getTime()) {
      gameOne = game;
    }
  }
  return gameOne;
}

function countUnit(count: number, unit: string): string {
  return `${count} ${unit}${count === 1 ? '' : 's'}`;
}

/**
 * Time left until Game 1 in days and hours ("3 days 4 hours"), hours and
 * minutes inside a day ("5 hours 12 minutes"), minutes inside an hour, and
 * "under a minute" at the end. Null once the start is reached.
 */
export function describeTimeUntil(
  startMs: number,
  nowMs: number,
): string | null {
  const leftMs = startMs - nowMs;
  if (leftMs <= 0) return null;
  if (leftMs < MINUTE_MS) return 'under a minute';
  const days = Math.floor(leftMs / DAY_MS);
  const hours = Math.floor((leftMs % DAY_MS) / HOUR_MS);
  const minutes = Math.floor((leftMs % HOUR_MS) / MINUTE_MS);
  if (days > 0) {
    return hours > 0
      ? `${countUnit(days, 'day')} ${countUnit(hours, 'hour')}`
      : countUnit(days, 'day');
  }
  if (hours > 0) {
    return minutes > 0
      ? `${countUnit(hours, 'hour')} ${countUnit(minutes, 'minute')}`
      : countUnit(hours, 'hour');
  }
  return countUnit(minutes, 'minute');
}
