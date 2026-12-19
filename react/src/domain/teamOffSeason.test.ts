import { describe, expect, it } from 'vitest';
import { getDraftLotteryDate } from '@/config/draftLotteryDates';
import {
  hasPlayoffGames,
  isTeamInOffSeason,
  type SeasonScheduleGame,
} from '@/domain/teamOffSeason';

/** A final game, the home team first in the score. */
function finalGame(
  gameId: number,
  homeTeam: string,
  awayTeam: string,
  homeScore: number,
  awayScore: number,
): SeasonScheduleGame {
  return {
    gameId,
    startTime: '2026-04-20T23:00:00Z',
    gameState: 'OFF',
    homeTeam,
    awayTeam,
    homeScore,
    awayScore,
  };
}

function futureGame(
  gameId: number,
  startTime: string,
  homeTeam = 'TOR',
  awayTeam = 'BOS',
): SeasonScheduleGame {
  return {
    gameId,
    startTime,
    gameState: 'FUT',
    homeTeam,
    awayTeam,
    homeScore: null,
    awayScore: null,
  };
}

/** A season of finished regular-season games for TOR. */
const regularSeason = [
  finalGame(2025020001, 'TOR', 'MTL', 3, 2),
  finalGame(2025021300, 'BOS', 'TOR', 4, 1),
];

/** Local noon on a calendar day, so the day compare does not depend on the time zone. */
function localNoon(year: number, month: number, day: number): Date {
  return new Date(year, month - 1, day, 12);
}

const SPRING = localNoon(2026, 4, 28);

function offSeasonFor(
  games: SeasonScheduleGame[],
  now: Date,
  isEliminated = false,
): boolean {
  return isTeamInOffSeason({ triCode: 'TOR', games, isEliminated, now });
}

describe('isTeamInOffSeason for a playoff team', () => {
  it('hides a team eliminated in the first round', () => {
    const roundOne = [
      finalGame(2025030111, 'BOS', 'TOR', 3, 1),
      finalGame(2025030112, 'BOS', 'TOR', 2, 4),
      finalGame(2025030113, 'TOR', 'BOS', 1, 2),
      finalGame(2025030114, 'TOR', 'BOS', 0, 3),
      finalGame(2025030115, 'BOS', 'TOR', 5, 2),
    ];
    expect(offSeasonFor([...regularSeason, ...roundOne], SPRING)).toBe(true);
  });

  it('shows a team alive mid-series', () => {
    const roundOne = [
      finalGame(2025030111, 'BOS', 'TOR', 3, 1),
      finalGame(2025030112, 'BOS', 'TOR', 2, 4),
      finalGame(2025030113, 'TOR', 'BOS', 1, 2),
      futureGame(2025030114, '2026-04-29T23:00:00Z'),
    ];
    expect(offSeasonFor([...regularSeason, ...roundOne], SPRING)).toBe(false);
  });

  it('shows a team that won its series while the next round is not scheduled', () => {
    const roundOne = [1, 2, 3, 4].map((game) =>
      finalGame(2025030110 + game, 'TOR', 'BOS', 4, 1),
    );
    expect(offSeasonFor([...regularSeason, ...roundOne], SPRING)).toBe(false);
  });

  it('hides the Stanley Cup winner', () => {
    const cupFinal = [1, 2, 3, 4].map((game) =>
      finalGame(2025030410 + game, 'TOR', 'EDM', 4, 1),
    );
    const roundThree = [1, 2, 3, 4].map((game) =>
      finalGame(2025030310 + game, 'TOR', 'NYR', 3, 2),
    );
    const now = localNoon(2026, 6, 20);
    expect(
      offSeasonFor([...regularSeason, ...roundThree, ...cupFinal], now),
    ).toBe(true);
  });
});

describe('isTeamInOffSeason for a team that missed the playoffs', () => {
  it('keeps the card on its lottery day and hides it from the day after', () => {
    expect(getDraftLotteryDate('20252026')).toBe('2026-05-05');
    expect(offSeasonFor(regularSeason, localNoon(2026, 5, 5), true)).toBe(
      false,
    );
    expect(offSeasonFor(regularSeason, localNoon(2026, 5, 6), true)).toBe(true);
  });

  it('keeps the card for an eliminated team with games left', () => {
    const games = [
      ...regularSeason,
      futureGame(2025021310, '2026-04-10T23:00:00Z'),
    ];
    expect(offSeasonFor(games, localNoon(2026, 3, 20), true)).toBe(false);
  });

  it('falls back to June 1 of the end year for a season missing from the table', () => {
    expect(getDraftLotteryDate('20302031')).toBe('2031-06-01');
    const games = [finalGame(2030020001, 'TOR', 'MTL', 1, 2)];
    expect(offSeasonFor(games, localNoon(2031, 6, 1), true)).toBe(false);
    expect(offSeasonFor(games, localNoon(2031, 6, 2), true)).toBe(true);
  });
});

describe('isTeamInOffSeason around opening night', () => {
  const nextSeason = [
    futureGame(2026020005, '2026-10-08T23:00:00Z'),
    futureGame(2026020020, '2026-10-10T23:00:00Z'),
  ];

  it('hides the card in the preseason before opening night', () => {
    expect(offSeasonFor(nextSeason, new Date('2026-10-01T12:00:00Z'))).toBe(
      true,
    );
  });

  it('shows the card once opening night has started', () => {
    expect(offSeasonFor(nextSeason, new Date('2026-10-08T23:30:00Z'))).toBe(
      false,
    );
  });

  it('shows the card for a schedule with no games', () => {
    expect(offSeasonFor([], SPRING, true)).toBe(false);
  });
});

describe('hasPlayoffGames', () => {
  it('finds playoff game ids', () => {
    expect(hasPlayoffGames(regularSeason)).toBe(false);
    expect(hasPlayoffGames([finalGame(2025030111, 'TOR', 'BOS', 1, 0)])).toBe(
      true,
    );
  });
});
