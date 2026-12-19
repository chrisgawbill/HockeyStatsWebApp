import {
  isCompletedGameState,
  isInProgressGameState,
} from '@/domain/gameStatus';
import { getPlayoffRound, isPlayoffGameId } from '@/domain/nhlGameId';

/** Wins that decide a playoff series. */
export const SERIES_WINS = 4;

/** One game of a team's schedule, from any feature's game model. */
export interface SeriesGame {
  gameId: number;
  gameState: string;
  homeTeam: string;
  awayTeam: string;
  homeScore: number | null;
  awayScore: number | null;
}

/** A team's latest playoff series as it stands. */
export interface PlayoffSeriesScore {
  round: number;
  /** The opponent's tri-code. */
  opponent: string;
  teamWins: number;
  opponentWins: number;
}

/** The team that won a final game, or null for a tie score. */
function findWinner(game: SeriesGame): string | null {
  const homeScore = game.homeScore ?? 0;
  const awayScore = game.awayScore ?? 0;
  if (homeScore === awayScore) return null;
  return homeScore > awayScore ? game.homeTeam : game.awayTeam;
}

/** Final games won by each team in a series. */
export function countSeriesWins(
  seriesGames: SeriesGame[],
): Map<string, number> {
  const winsByTeam = new Map<string, number>();
  for (const game of seriesGames) {
    if (!isCompletedGameState(game.gameState)) continue;
    const winner = findWinner(game);
    if (winner) winsByTeam.set(winner, (winsByTeam.get(winner) ?? 0) + 1);
  }
  return winsByTeam;
}

/** True once any of the team's playoff games is live or final. */
export function hasStartedPlayoffs(
  games: Pick<SeriesGame, 'gameId' | 'gameState'>[],
): boolean {
  return games.some(
    (game) =>
      isPlayoffGameId(game.gameId) &&
      (isCompletedGameState(game.gameState) ||
        isInProgressGameState(game.gameState)),
  );
}

/** The team's games in its latest playoff round; empty without playoff games. */
export function findLatestSeriesGames<Game extends SeriesGame>(
  games: Game[],
): Game[] {
  const playoffGames = games.filter((game) => isPlayoffGameId(game.gameId));
  if (playoffGames.length === 0) return [];
  const lastRound = Math.max(
    ...playoffGames.map((game) => getPlayoffRound(game.gameId)),
  );
  return playoffGames.filter(
    (game) => getPlayoffRound(game.gameId) === lastRound,
  );
}

/**
 * The team's latest playoff series from its own results: a team plays one
 * series per round, so its games in its latest round are that series. Null
 * without playoff games.
 */
export function findLatestSeries(
  triCode: string,
  games: SeriesGame[],
): PlayoffSeriesScore | null {
  const seriesGames = findLatestSeriesGames(games);
  if (seriesGames.length === 0) return null;
  const firstGame = seriesGames[0];
  const opponent =
    firstGame.homeTeam === triCode ? firstGame.awayTeam : firstGame.homeTeam;
  const winsByTeam = countSeriesWins(seriesGames);
  return {
    round: getPlayoffRound(firstGame.gameId),
    opponent,
    teamWins: winsByTeam.get(triCode) ?? 0,
    opponentWins: winsByTeam.get(opponent) ?? 0,
  };
}

/**
 * The series in a few words, from the team's side: "Round 1 vs BOS" before
 * a game is final, then "Up 3-2", "Down 1-2" or "Tied 2-2", and "Won 4-2"
 * or "Lost 2-4" once decided, each "vs" the opponent.
 */
export function describeSeriesScore({
  round,
  opponent,
  teamWins,
  opponentWins,
}: PlayoffSeriesScore): string {
  if (teamWins === 0 && opponentWins === 0)
    return `Round ${round} vs ${opponent}`;
  const score = `${teamWins}-${opponentWins}`;
  if (teamWins >= SERIES_WINS) return `Won ${score} vs ${opponent}`;
  if (opponentWins >= SERIES_WINS) return `Lost ${score} vs ${opponent}`;
  if (teamWins === opponentWins) return `Tied ${score} vs ${opponent}`;
  return `${teamWins > opponentWins ? 'Up' : 'Down'} ${score} vs ${opponent}`;
}
