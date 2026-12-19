import { describe, expect, it } from 'vitest';
import { hasStartedPlayoffs } from '@/domain/playoffSeries';
import type { FeedGame } from '@/features/my-hockey/types/myHockey';
import {
  buildPlayoffSeriesCard,
  describeSeriesGame,
  describeSeriesRound,
  describeSeriesStatus,
} from '@/features/my-hockey/utils/playoffSeriesCard';

/** A 2025 playoff game: the round, series 1, the game number, a day apart. */
function playoffGame(
  round: number,
  gameNumber: number,
  homeTeam: string,
  awayTeam: string,
  score: [number, number] | null = null,
  gameState = score ? 'OFF' : 'FUT',
): FeedGame {
  const day = String(10 + round * 8 + gameNumber).padStart(2, '0');
  return {
    gameId: Number(`2025030${round}1${gameNumber}`),
    startTime: `2026-04-${day}T23:00:00Z`,
    gameState,
    homeTeam,
    awayTeam,
    homeScore: score ? score[0] : null,
    awayScore: score ? score[1] : null,
    periodType: null,
    period: null,
  };
}

const regularSeasonFinale: FeedGame = {
  ...playoffGame(1, 1, 'TOR', 'MTL', [3, 1]),
  gameId: 2025021300,
  startTime: '2026-04-16T23:00:00Z',
};

describe('buildPlayoffSeriesCard', () => {
  it('is null without playoff games', () => {
    expect(buildPlayoffSeriesCard('TOR', [regularSeasonFinale])).toBeNull();
  });

  it('at series start, a live Game 1 is next and does not count', () => {
    const series = buildPlayoffSeriesCard('TOR', [
      regularSeasonFinale,
      playoffGame(1, 1, 'TOR', 'OTT', [2, 1], 'LIVE'),
      playoffGame(1, 2, 'TOR', 'OTT'),
    ]);
    expect(series).toMatchObject({
      round: 1,
      opponent: 'OTT',
      teamWins: 0,
      opponentWins: 0,
      outcome: null,
    });
    expect(series?.nextGame?.gameId).toBe(2025030111);
    expect(series?.gameWinners).toEqual(Array(7).fill(null));
    expect(describeSeriesStatus('TOR', series!)).toBe('Series tied 0-0');
    expect(describeSeriesRound(series!)).toBe('Round 1 · Game 1');
  });

  it('reads a 2-1 lead with each game by its winner, and the next game', () => {
    const series = buildPlayoffSeriesCard('TOR', [
      playoffGame(1, 1, 'TOR', 'OTT', [3, 1]),
      playoffGame(1, 2, 'TOR', 'OTT', [2, 4]),
      playoffGame(1, 3, 'OTT', 'TOR', [1, 5]),
      playoffGame(1, 4, 'OTT', 'TOR'),
    ])!;
    expect(series.teamWins).toBe(2);
    expect(series.opponentWins).toBe(1);
    expect(series.gameWinners.slice(0, 4)).toEqual([
      'team',
      'opponent',
      'team',
      null,
    ]);
    expect(series.nextGame?.gameId).toBe(2025030114);
    expect(describeSeriesStatus('TOR', series)).toBe('TOR leads 2-1');
    expect(describeSeriesRound(series)).toBe('Round 1 · Game 4');
    // From the opponent's side the leader is still Toronto.
    const ottawa = buildPlayoffSeriesCard('OTT', [
      playoffGame(1, 1, 'TOR', 'OTT', [3, 1]),
      playoffGame(1, 2, 'TOR', 'OTT', [2, 4]),
      playoffGame(1, 3, 'OTT', 'TOR', [1, 5]),
    ])!;
    expect(describeSeriesStatus('OTT', ottawa)).toBe('TOR leads 2-1');
    expect(describeSeriesStatus('TOR', { ...series, teamWins: 1 })).toBe(
      'Series tied 1-1',
    );
  });

  it('a sweep is won with no next game until the next round is scheduled', () => {
    const sweep = [1, 2, 3, 4].map((game) =>
      playoffGame(1, game, 'TOR', 'OTT', [4, 0]),
    );
    const series = buildPlayoffSeriesCard('TOR', sweep)!;
    expect(series).toMatchObject({ outcome: 'won', nextGame: null });
    expect(describeSeriesStatus('TOR', series)).toBe('TOR wins 4-0');
    expect(describeSeriesRound(series)).toBe('Round 1');
  });

  it('moves to the next round once its games are scheduled', () => {
    const series = buildPlayoffSeriesCard('TOR', [
      ...[1, 2, 3, 4].map((game) => playoffGame(1, game, 'TOR', 'OTT', [4, 0])),
      playoffGame(2, 1, 'FLA', 'TOR'),
    ])!;
    expect(series).toMatchObject({
      round: 2,
      opponent: 'FLA',
      teamWins: 0,
      opponentWins: 0,
      outcome: null,
    });
    expect(describeSeriesRound(series)).toBe('Round 2 · Game 1');
  });

  it('a Game 7 loss is lost', () => {
    const games = [
      playoffGame(1, 1, 'TOR', 'OTT', [3, 1]),
      playoffGame(1, 2, 'TOR', 'OTT', [3, 1]),
      playoffGame(1, 3, 'OTT', 'TOR', [3, 1]),
      playoffGame(1, 4, 'OTT', 'TOR', [3, 1]),
      playoffGame(1, 5, 'TOR', 'OTT', [3, 1]),
      playoffGame(1, 6, 'OTT', 'TOR', [3, 1]),
      playoffGame(1, 7, 'TOR', 'OTT', [2, 3]),
    ];
    const series = buildPlayoffSeriesCard('TOR', games)!;
    expect(series).toMatchObject({
      teamWins: 3,
      opponentWins: 4,
      outcome: 'lost',
      nextGame: null,
    });
    expect(series.gameWinners).toEqual([
      'team',
      'team',
      'opponent',
      'opponent',
      'team',
      'opponent',
      'opponent',
    ]);
    expect(describeSeriesStatus('TOR', series)).toBe('OTT wins 4-3');
  });

  it('a Cup win is won in round 4', () => {
    const final = [1, 2, 3, 4, 5].map((game) =>
      playoffGame(4, game, 'TOR', 'EDM', game === 2 ? [1, 2] : [5, 2]),
    );
    const series = buildPlayoffSeriesCard('TOR', final)!;
    expect(series).toMatchObject({ round: 4, outcome: 'won', teamWins: 4 });
  });
});

describe('hasStartedPlayoffs', () => {
  it('is true once a playoff game is live or final, not when only scheduled', () => {
    expect(hasStartedPlayoffs([playoffGame(1, 1, 'TOR', 'OTT')])).toBe(false);
    expect(
      hasStartedPlayoffs([playoffGame(1, 1, 'TOR', 'OTT', [0, 0], 'LIVE')]),
    ).toBe(true);
    expect(hasStartedPlayoffs([playoffGame(1, 1, 'TOR', 'OTT', [2, 1])])).toBe(
      true,
    );
    expect(hasStartedPlayoffs([regularSeasonFinale])).toBe(false);
  });
});

describe('describeSeriesGame', () => {
  it('names the winner or says the game is not played', () => {
    expect(describeSeriesGame(3, 'opponent', 'TOR', 'OTT')).toBe(
      'Game 3: OTT won',
    );
    expect(describeSeriesGame(5, null, 'TOR', 'OTT')).toBe(
      'Game 5: not played',
    );
  });
});
