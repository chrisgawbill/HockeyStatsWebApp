import {
  SkaterCorsiResponseDto,
  SkaterFaceoffResponseDto,
  TeamRosterResponseDto,
  TeamStatsResponseDto,
} from '@/features/teams/api/teamsApi';
import {
  GoalieStatLine,
  GoalieSummaryContract,
  PlayerStatLine,
  Position,
  RosterPlayer,
  SkaterSummaryContract,
  TeamStatsContract,
} from '@/features/teams/types/teamPageTypes';
import {
  transformGoalieStats,
  transformPlayerStats,
  transformRoster,
} from '@/features/teams/utils/teamPageHelper';
import {
  ConvertContractsToGames,
  ScheduleResponseDto,
} from '@/domain/scheduleContract';
import { ScheduledGame } from '@/domain/scheduledGame';

/** The responses the team page's season data is built from. */
export interface TeamSeasonResponses {
  statsResponse: TeamStatsResponseDto;
  rosterResponse: TeamRosterResponseDto;
  scheduleResponse: ScheduleResponseDto;
  skaterSummaries: SkaterSummaryContract[];
  corsiResponse: SkaterCorsiResponseDto;
  faceoffResponse: SkaterFaceoffResponseDto | null;
  goalieSummaries: GoalieSummaryContract[] | null;
}

/** One team's season as the team page shows it. */
export interface TeamSeasonData {
  teamRawResponse: TeamStatsContract;
  schedule: ScheduledGame[];
  roster: Record<Position, RosterPlayer[]>;
  playerStats: PlayerStatLine[];
  goalieStats: GoalieStatLine[];
  headshotMap: Map<number, string>;
}

/** Each skater's and goalie's time on ice per game, by player id. */
function mapToiPerGame(
  skaterSummaries: SkaterSummaryContract[],
  goalieSummaries: GoalieSummaryContract[] | null,
): Map<number, number> {
  const toiPerGameByPlayerId = new Map<number, number>();
  for (const skater of skaterSummaries ?? []) {
    if (skater.playerId != null && skater.toiPerGame != null)
      toiPerGameByPlayerId.set(skater.playerId, skater.toiPerGame);
  }
  for (const goalie of goalieSummaries ?? []) {
    if (goalie.goalieId != null && goalie.toiPerGame != null)
      toiPerGameByPlayerId.set(goalie.goalieId, goalie.toiPerGame);
  }
  return toiPerGameByPlayerId;
}

/** Each rostered player's headshot address, by player id. */
function mapHeadshots(
  rosterResponse: TeamRosterResponseDto,
): Map<number, string> {
  const headshotMap = new Map<number, string>();
  for (const player of rosterResponse.players ?? []) {
    if (player.id && player.headshot)
      headshotMap.set(player.id, player.headshot);
  }
  return headshotMap;
}

/** Shapes the team page's season responses into the view models it shows. */
export function buildTeamSeasonData(
  responses: TeamSeasonResponses,
): TeamSeasonData {
  const {
    statsResponse,
    rosterResponse,
    scheduleResponse,
    skaterSummaries,
    corsiResponse,
    faceoffResponse,
    goalieSummaries,
  } = responses;
  return {
    teamRawResponse: statsResponse.data[0] ?? { teamFullName: '' },
    schedule: ConvertContractsToGames(scheduleResponse.games),
    roster: transformRoster(
      rosterResponse.players,
      mapToiPerGame(skaterSummaries, goalieSummaries),
    ),
    playerStats: transformPlayerStats(
      skaterSummaries,
      corsiResponse,
      faceoffResponse,
    ),
    goalieStats: transformGoalieStats(goalieSummaries),
    headshotMap: mapHeadshots(rosterResponse),
  };
}
