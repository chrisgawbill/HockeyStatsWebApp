import { describe, expect, it } from 'vitest';
import {
  describeSeriesScore,
  findLatestSeries,
  type SeriesGame,
} from '@/domain/playoffSeries';

/** A playoff game id: 2025 season, playoffs, the round, series 1, the game number. */
function playoffGameId(round: number, gameNumber: number): number {
  return Number(`2025030${round}1${gameNumber}`);
}

/** A final playoff game; the winner scores 3, the loser 2. */
function playoffResult(
  round: number,
  gameNumber: number,
  winner: string,
  loser: string,
): SeriesGame {
  return {
    gameId: playoffGameId(round, gameNumber),
    gameState: 'OFF',
    homeTeam: winner,
    awayTeam: loser,
    homeScore: 3,
    awayScore: 2,
  };
}

function upcomingPlayoffGame(
  round: number,
  gameNumber: number,
  homeTeam: string,
  awayTeam: string,
): SeriesGame {
  return {
    gameId: playoffGameId(round, gameNumber),
    gameState: 'FUT',
    homeTeam,
    awayTeam,
    homeScore: null,
    awayScore: null,
  };
}

const REGULAR_SEASON_GAME: SeriesGame = {
  gameId: 2025020100,
  gameState: 'OFF',
  homeTeam: 'TOR',
  awayTeam: 'BOS',
  homeScore: 4,
  awayScore: 1,
};

describe('findLatestSeries', () => {
  it('is null without playoff games', () => {
    expect(findLatestSeries('TOR', [REGULAR_SEASON_GAME])).toBeNull();
  });

  it('counts final wins in the latest round, from the team side', () => {
    expect(
      findLatestSeries('TOR', [
        REGULAR_SEASON_GAME,
        playoffResult(1, 1, 'TOR', 'BOS'),
        playoffResult(1, 2, 'BOS', 'TOR'),
        playoffResult(1, 3, 'TOR', 'BOS'),
        upcomingPlayoffGame(1, 4, 'BOS', 'TOR'),
      ]),
    ).toEqual({ round: 1, opponent: 'BOS', teamWins: 2, opponentWins: 1 });
  });

  it('moves to the next round once its games are scheduled', () => {
    const roundOne = [1, 2, 3, 4].map((gameNumber) =>
      playoffResult(1, gameNumber, 'TOR', 'BOS'),
    );
    expect(
      findLatestSeries('TOR', [
        ...roundOne,
        upcomingPlayoffGame(2, 1, 'TOR', 'FLA'),
      ]),
    ).toEqual({ round: 2, opponent: 'FLA', teamWins: 0, opponentWins: 0 });
  });
});

describe('describeSeriesScore', () => {
  const series = { round: 2, opponent: 'FLA' };

  it.each([
    [0, 0, 'Round 2 vs FLA'],
    [3, 2, 'Up 3-2 vs FLA'],
    [1, 2, 'Down 1-2 vs FLA'],
    [2, 2, 'Tied 2-2 vs FLA'],
    [4, 2, 'Won 4-2 vs FLA'],
    [3, 4, 'Lost 3-4 vs FLA'],
  ])('%i-%i reads %s', (teamWins, opponentWins, text) => {
    expect(describeSeriesScore({ ...series, teamWins, opponentWins })).toBe(
      text,
    );
  });
});
