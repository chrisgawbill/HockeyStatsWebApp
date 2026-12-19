import { describe, expect, it } from 'vitest';
import { ScheduledGame } from '@/domain/scheduledGame';
import {
  collectLiveGameUpdates,
  mergeLiveGameUpdates,
  planScoreRefreshes,
  type LiveGameUpdate,
} from '@/features/schedule/utils/liveGameScores';

const now = new Date(2026, 11, 19, 15, 0);

/** A schedule game on `date` in `gameState`, with optional scores. */
function game(
  gameId: number,
  date: Date,
  gameState: string,
  scores: { home?: number; away?: number } = {},
): ScheduledGame {
  return new ScheduledGame(
    gameId,
    date,
    '7:00 PM',
    'SAT',
    'Arena',
    'TOR',
    'tor.svg',
    scores.home as number,
    'MTL',
    'mtl.svg',
    scores.away as number,
    [],
    'https://tickets.example',
    '/gamecenter',
    false,
    false,
    null,
    'REG',
    null,
    null,
    null,
    gameState,
  );
}

const yesterday = new Date(2026, 11, 18);
const today = new Date(2026, 11, 19);

describe('liveGameScores', () => {
  it('polls live games and backfills past games missing a score or a final state', () => {
    const games = [
      game(1, today, 'LIVE'),
      game(2, yesterday, 'OFF'),
      game(3, yesterday, 'FUT', { home: 2, away: 1 }),
      game(4, yesterday, 'OFF', { home: 2, away: 1 }),
      game(5, today, 'FUT'),
      game(6, yesterday, 'CRIT'),
    ];

    expect(planScoreRefreshes(games, now)).toEqual({
      liveGameIds: [1, 6],
      pastGameIds: [2, 3],
    });
  });

  it('collects arrived updates by game id, skipping failed or empty ones', () => {
    const update: LiveGameUpdate = {
      gameId: 1,
      homeScore: 3,
      awayScore: 2,
      periodType: 'OT',
      gameState: 'OFF',
      clockLabel: null,
    };

    expect(
      collectLiveGameUpdates([{ data: update }, { data: null }, {}]),
    ).toEqual({ 1: update });
  });

  it('swaps refreshed scores into the season, keeping schedule values the boxscore lacks', () => {
    const season = [game(1, today, 'LIVE'), game(2, today, 'FUT')];
    const update: LiveGameUpdate = {
      gameId: 1,
      homeScore: 1,
      awayScore: undefined,
      periodType: undefined,
      gameState: 'LIVE',
      clockLabel: 'P2 · 12:34',
    };

    const merged = mergeLiveGameUpdates(season, { 1: update });

    expect(merged[0]).toMatchObject({
      homeScore: 1,
      awayScore: undefined,
      periodType: 'REG',
      gameState: 'LIVE',
      liveClock: 'P2 · 12:34',
      ticketLink: '',
    });
    expect(merged[1]).toBe(season[1]);
    expect(mergeLiveGameUpdates(season, {})).toBe(season);
  });
});
