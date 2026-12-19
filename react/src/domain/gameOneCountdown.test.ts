import { describe, expect, it } from 'vitest';
import { describeTimeUntil, findGameOne } from '@/domain/gameOneCountdown';

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

describe('findGameOne', () => {
  it('picks the earliest first-round playoff game', () => {
    const games = [
      { gameId: 2025020082, startTime: '2026-04-16T23:00:00Z' },
      { gameId: 2025030112, startTime: '2026-04-21T23:00:00Z' },
      { gameId: 2025030111, startTime: '2026-04-19T23:00:00Z' },
      { gameId: 2025030211, startTime: '2026-05-03T23:00:00Z' },
    ];
    expect(findGameOne(games)?.gameId).toBe(2025030111);
  });

  it('is null without first-round games or with an unreadable start', () => {
    expect(
      findGameOne([{ gameId: 2025020082, startTime: '2026-04-16T23:00:00Z' }]),
    ).toBeNull();
    expect(findGameOne([{ gameId: 2025030111, startTime: '' }])).toBeNull();
  });
});

describe('describeTimeUntil', () => {
  const start = Date.UTC(2026, 3, 19, 23);

  it('counts days and hours, dropping zero hours', () => {
    expect(
      describeTimeUntil(start, start - 3 * DAY - 4 * HOUR - 5 * MINUTE),
    ).toBe('3 days 4 hours');
    expect(describeTimeUntil(start, start - 1 * DAY - 1 * HOUR)).toBe(
      '1 day 1 hour',
    );
    expect(describeTimeUntil(start, start - 2 * DAY - 30 * MINUTE)).toBe(
      '2 days',
    );
  });

  it('counts hours and minutes inside a day, then minutes', () => {
    expect(describeTimeUntil(start, start - 5 * HOUR - 12 * MINUTE)).toBe(
      '5 hours 12 minutes',
    );
    expect(describeTimeUntil(start, start - 2 * HOUR)).toBe('2 hours');
    expect(describeTimeUntil(start, start - 1 * MINUTE - 30_000)).toBe(
      '1 minute',
    );
    expect(describeTimeUntil(start, start - 20_000)).toBe('under a minute');
  });

  it('is null once Game 1 starts', () => {
    expect(describeTimeUntil(start, start)).toBeNull();
    expect(describeTimeUntil(start, start + HOUR)).toBeNull();
  });
});
