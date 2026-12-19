import { getDraftLotteryDate } from '@/config/draftLotteryDates';
import { isPreviewGame } from '@/domain/gamePath';
import { isCompletedGameState } from '@/domain/gameStatus';
import {
  countSeriesWins,
  findLatestSeriesGames,
  SERIES_WINS,
} from '@/domain/playoffSeries';
import {
  getPlayoffRound,
  getSeasonIdOfGame,
  isPlayoffGameId,
  isRegularSeasonGameId,
} from '@/domain/nhlGameId';

const STANLEY_CUP_FINAL_ROUND = 4;

/** One game of a team's season schedule, from any feature's game model. */
export interface SeasonScheduleGame {
  gameId: number;
  /** Scheduled start, ISO. */
  startTime: string;
  gameState: string;
  homeTeam: string;
  awayTeam: string;
  homeScore: number | null;
  awayScore: number | null;
}

export interface TeamSeasonFacts {
  triCode: string;
  /** The team's current-season schedule. */
  games: SeasonScheduleGame[];
  /** The standings mark the team eliminated from the playoffs. */
  isEliminated: boolean;
  now: Date;
}

function isFinal(game: SeasonScheduleGame): boolean {
  return isCompletedGameState(game.gameState);
}

/**
 * True once the team's last playoff series is decided against it, or once it
 * wins the Stanley Cup Final. A team plays one series per round, so its
 * games in its latest round are that series.
 */
function hasPlayoffRunEnded(
  triCode: string,
  playoffGames: SeasonScheduleGame[],
): boolean {
  const seriesGames = findLatestSeriesGames(playoffGames);
  const lastRound = getPlayoffRound(seriesGames[0].gameId);
  if (!seriesGames.every(isFinal)) return false;
  const winsByTeam = countSeriesWins(seriesGames);
  const teamWins = winsByTeam.get(triCode) ?? 0;
  const opponentWins = Math.max(
    0,
    ...[...winsByTeam]
      .filter(([winner]) => winner !== triCode)
      .map(([, wins]) => wins),
  );
  return (
    opponentWins >= SERIES_WINS ||
    (lastRound === STANLEY_CUP_FINAL_ROUND && teamWins >= SERIES_WINS)
  );
}

/** True while the schedule has regular-season games and none has started. */
function isBeforeOpeningNight(
  regularSeasonGames: SeasonScheduleGame[],
  now: Date,
): boolean {
  return (
    regularSeasonGames.length > 0 &&
    regularSeasonGames.every((game) =>
      isPreviewGame(game.gameState, game.startTime, now),
    )
  );
}

/** A local calendar date as YYYY-MM-DD. */
function formatLocalDate(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

/** True from the local day after the season's draft lottery. */
function isAfterDraftLotteryDay(seasonId: string, now: Date): boolean {
  return formatLocalDate(now) > getDraftLotteryDate(seasonId);
}

/** True when the schedule holds any playoff game. */
export function hasPlayoffGames(games: SeasonScheduleGame[]): boolean {
  return games.some((game) => isPlayoffGameId(game.gameId));
}

/**
 * True in the team's off-season, until the next regular season's first
 * game: before opening night; for a playoff team, once its playoff run ends
 * (eliminated or Cup winner); for a team that missed the playoffs
 * (eliminated, or its regular season over with no playoff games), from the
 * day after that season's draft lottery. A schedule with no regular-season
 * or playoff games is never the off-season.
 */
export function isTeamInOffSeason({
  triCode,
  games,
  isEliminated,
  now,
}: TeamSeasonFacts): boolean {
  const regularSeasonGames = games.filter((game) =>
    isRegularSeasonGameId(game.gameId),
  );
  if (isBeforeOpeningNight(regularSeasonGames, now)) return true;

  const playoffGames = games.filter((game) => isPlayoffGameId(game.gameId));
  if (playoffGames.length > 0) return hasPlayoffRunEnded(triCode, playoffGames);

  if (regularSeasonGames.length === 0) return false;
  const isRegularSeasonOver = regularSeasonGames.every(isFinal);
  if (!isEliminated && !isRegularSeasonOver) return false;
  return isAfterDraftLotteryDay(
    getSeasonIdOfGame(regularSeasonGames[0].gameId),
    now,
  );
}
