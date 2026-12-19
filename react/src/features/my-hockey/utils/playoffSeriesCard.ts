import { isCompletedGameState } from '@/domain/gameStatus';
import { getPlayoffGameNumber, getPlayoffRound } from '@/domain/nhlGameId';
import {
  SERIES_WINS,
  countSeriesWins,
  findLatestSeriesGames,
} from '@/domain/playoffSeries';
import type { FeedGame } from '@/features/my-hockey/types/myHockey';

/** The most games a playoff series can take. */
export const SERIES_MAX_GAMES = 7;

/** Who won one game of the series; null while it is unplayed or live. */
export type SeriesGameWinner = 'team' | 'opponent' | null;

/** The team's current playoff series, as the card shows it. */
export interface PlayoffSeriesCard {
  round: number;
  /** The opponent's tri-code. */
  opponent: string;
  teamWins: number;
  opponentWins: number;
  /** Games 1 to 7 in order, by who won each final game. */
  gameWinners: SeriesGameWinner[];
  /** The series' live or next game; null once the series is decided. */
  nextGame: FeedGame | null;
  /** Set once either side has four wins. */
  outcome: 'won' | 'lost' | null;
}

/**
 * The team's current series from its schedule's playoff games: its latest
 * round (from the game ids), the opponent in that round, wins from final
 * games only (a live game counts once it is final), each game's winner by
 * game number, and the series' first game that is not final. Null before the
 * team has playoff games.
 */
export function buildPlayoffSeriesCard(
  triCode: string,
  games: FeedGame[],
): PlayoffSeriesCard | null {
  const seriesGames = [...findLatestSeriesGames(games)].sort(
    (a, b) => Date.parse(a.startTime) - Date.parse(b.startTime),
  );
  if (seriesGames.length === 0) return null;

  const latestGame = seriesGames[seriesGames.length - 1];
  const opponent =
    latestGame.homeTeam === triCode ? latestGame.awayTeam : latestGame.homeTeam;
  const winsByTeam = countSeriesWins(seriesGames);
  const teamWins = winsByTeam.get(triCode) ?? 0;
  const opponentWins = winsByTeam.get(opponent) ?? 0;

  const gameWinners: SeriesGameWinner[] = Array(SERIES_MAX_GAMES).fill(null);
  for (const game of seriesGames) {
    if (!isCompletedGameState(game.gameState)) continue;
    const slot = getPlayoffGameNumber(game.gameId) - 1;
    if (slot < 0 || slot >= SERIES_MAX_GAMES) continue;
    const teamScore =
      game.homeTeam === triCode ? game.homeScore : game.awayScore;
    const opponentScore =
      game.homeTeam === triCode ? game.awayScore : game.homeScore;
    if (teamScore === null || opponentScore === null) continue;
    if (teamScore === opponentScore) continue;
    gameWinners[slot] = teamScore > opponentScore ? 'team' : 'opponent';
  }

  let outcome: PlayoffSeriesCard['outcome'] = null;
  if (teamWins >= SERIES_WINS) outcome = 'won';
  else if (opponentWins >= SERIES_WINS) outcome = 'lost';

  return {
    round: getPlayoffRound(latestGame.gameId),
    opponent,
    teamWins,
    opponentWins,
    gameWinners,
    nextGame: outcome
      ? null
      : (seriesGames.find((game) => !isCompletedGameState(game.gameState)) ??
        null),
    outcome,
  };
}

/** "Round 2 · Game 4" while a game is next, else "Round 2". */
export function describeSeriesRound({
  round,
  nextGame,
}: Pick<PlayoffSeriesCard, 'round' | 'nextGame'>): string {
  if (!nextGame) return `Round ${round}`;
  return `Round ${round} · Game ${getPlayoffGameNumber(nextGame.gameId)}`;
}

/**
 * The series score by tri-code: "NYR leads 2-1", "Series tied 1-1" (also
 * "Series tied 0-0" before Game 1 is final), "NYR wins 4-2" once decided.
 */
export function describeSeriesStatus(
  triCode: string,
  { opponent, teamWins, opponentWins }: PlayoffSeriesCard,
): string {
  if (teamWins === opponentWins) {
    return `Series tied ${teamWins}-${opponentWins}`;
  }
  const [leader, high, low] =
    teamWins > opponentWins
      ? [triCode, teamWins, opponentWins]
      : [opponent, opponentWins, teamWins];
  const verb = high >= SERIES_WINS ? 'wins' : 'leads';
  return `${leader} ${verb} ${high}-${low}`;
}

/** Game N's winner in words, for the game bar's labels. */
export function describeSeriesGame(
  gameNumber: number,
  winner: SeriesGameWinner,
  triCode: string,
  opponent: string,
): string {
  if (winner === null) return `Game ${gameNumber}: not played`;
  return `Game ${gameNumber}: ${winner === 'team' ? triCode : opponent} won`;
}
