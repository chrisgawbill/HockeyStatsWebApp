import { GameBroadcast } from '@/domain/gameBroadcast';
import { ScheduledGame } from '@/domain/scheduledGame';
import { parseLocalDate } from '@/lib/dateFormat';

/*
 * The API's normalized schedule contract and its mapping to `ScheduledGame`,
 * read by the league schedule and the team schedule endpoints.
 */

export interface ScheduleBroadcastDto {
  id: string;
  network: string;
  market: string;
  countryCode: string;
}

/** Normalized REST schedule row; feature utilities map `date` to a `Date`. */
export interface ScheduleGameDto {
  gameId: number;
  date: string;
  gameTime: string;
  dayOfWeek: string;
  venue: string;
  homeTeam: string;
  homeLogo: string;
  homeScore: number;
  awayTeam: string;
  awayLogo: string;
  awayScore: number;
  broadcasts?: ScheduleBroadcastDto[];
  ticketLink: string;
  gameCenter: string;
  isPlayoff?: boolean;
  isPreseason?: boolean;
  playoffRound?: number | null;
  periodType?: string | null;
  seriesWins?: string | null;
  topSeedTeamAbbrev?: string | null;
  bottomSeedTeamAbbrev?: string | null;
  gameState: string;
}

export interface ScheduleResponseDto {
  games: ScheduleGameDto[];
}

/**
 * Wraps one normalized schedule contract in the UI model and builds its
 * broadcast list. The contract's `date` string is parsed as a local date to
 * avoid UTC shift.
 */
function ConvertContractToGame(gameDto: ScheduleGameDto): ScheduledGame {
  const broadcasts: GameBroadcast[] = (gameDto.broadcasts ?? []).map(
    (broadcast) =>
      new GameBroadcast(
        broadcast.id,
        broadcast.network,
        broadcast.market,
        broadcast.countryCode,
      ),
  );

  return new ScheduledGame(
    gameDto.gameId,
    parseLocalDate(gameDto.date),
    gameDto.gameTime,
    gameDto.dayOfWeek,
    gameDto.venue,
    gameDto.homeTeam,
    gameDto.homeLogo,
    gameDto.homeScore,
    gameDto.awayTeam,
    gameDto.awayLogo,
    gameDto.awayScore,
    broadcasts,
    gameDto.ticketLink,
    gameDto.gameCenter,
    gameDto.isPlayoff,
    gameDto.isPreseason,
    gameDto.playoffRound,
    gameDto.periodType,
    gameDto.seriesWins,
    gameDto.topSeedTeamAbbrev ?? null,
    gameDto.bottomSeedTeamAbbrev ?? null,
    gameDto.gameState,
  );
}

/**
 * Wraps an array of backend schedule contracts into ScheduledGame models. Empty
 * or missing arrays produce an empty result.
 */
export function ConvertContractsToGames(
  games: ScheduleGameDto[],
): ScheduledGame[] {
  return (games ?? []).map(ConvertContractToGame);
}
