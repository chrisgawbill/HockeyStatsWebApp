import { queryOptions } from '@tanstack/react-query';
import { League } from '@/config/league';
import { getTeamList } from '@/config/teamListData';
import type { StatCell } from '@/components/PlayerStatsDialog';
import {
  GetGoalieSummary,
  GetSkaterCorsi,
  GetSkaterFaceoffs,
  GetSkaterSummary,
  GetTeamLines,
  GetTeamRoster,
  GetTeamSchedule,
  GetTeamStatsById,
} from '@/features/teams/api/teamsApi';
import { fetchTeamInjuries } from '@/features/teams/api/injuriesApi';
import { Team } from '@/features/teams/types/team';
import { ConvertToListOfTeams } from '@/features/teams/utils/teamHelpers';
import {
  buildTeamSeasonData,
  TeamSeasonData,
} from '@/features/teams/utils/teamSeasonData';
import {
  transformGoalieStats,
  transformPlayerStats,
} from '@/features/teams/utils/teamPageHelper';
import {
  buildPlayerStatCells,
  buildStatsLookup,
} from '@/features/teams/utils/playerStatsHelper';
import type { TokenSlot } from '@/features/teams/utils/teamLinesHelper';

/** One team's season on the team page: which team, season and league. */
export interface TeamSeasonArgs {
  /** Numeric team id (NHL, or HockeyTech for the AHL), used by the stats endpoints. */
  numericId: number;
  triCode: string;
  season: string;
  league: League;
}

/** The player whose season line the stats dialog shows. */
export interface PlayerSeasonStatsArgs {
  league: League;
  teamId: number;
  playerId: number;
  slot: TokenSlot;
  season: string;
}

/** Query keys for teams; components never build these. */
export const teamsKeys = {
  all: ['teams'] as const,
  list: (season: string, league: League) =>
    [...teamsKeys.all, 'list', league, season] as const,
  season: ({ numericId, triCode, season, league }: TeamSeasonArgs) =>
    [...teamsKeys.all, 'season', league, numericId, triCode, season] as const,
  lines: (triCode: string, season: string) =>
    [...teamsKeys.all, 'lines', triCode, season] as const,
  injuries: (triCode: string) =>
    [...teamsKeys.all, 'injuries', triCode] as const,
  playerSeasonStats: ({
    league,
    teamId,
    playerId,
    slot,
    season,
  }: PlayerSeasonStatsArgs) =>
    [
      ...teamsKeys.all,
      'playerSeasonStats',
      league,
      teamId,
      playerId,
      slot,
      season,
    ] as const,
};

/**
 * Fetches every club's season stats and merges them onto the league's local
 * team list.
 */
async function fetchTeamList(season: string, league: League): Promise<Team[]> {
  const sortedLocalTeams = [...getTeamList(league)].sort((first, second) =>
    second.fullName.localeCompare(first.fullName),
  );
  const teamStats = await GetTeamStatsById('', season, league);
  return ConvertToListOfTeams(sortedLocalTeams, teamStats.data);
}

/**
 * Fetches the team page's season data in one batch: stats, roster, club
 * schedule, skater totals, Corsi, zone faceoffs and goalie totals. The AHL
 * has no Corsi or zone faceoffs, so those are never requested for it; zone
 * faceoffs and goalie totals are optional, so their failure leaves them empty.
 */
async function fetchTeamSeason({
  numericId,
  triCode,
  season,
  league,
}: TeamSeasonArgs): Promise<TeamSeasonData> {
  const teamId = String(numericId);
  const isNhl = league === 'nhl';
  const [
    statsResponse,
    rosterResponse,
    scheduleResponse,
    skaterSummaries,
    corsiResponse,
    faceoffResponse,
    goalieSummaries,
  ] = await Promise.all([
    GetTeamStatsById(teamId, season, league),
    GetTeamRoster(triCode, season, league),
    GetTeamSchedule(triCode, season, league),
    GetSkaterSummary(teamId, season, league),
    isNhl ? GetSkaterCorsi(teamId, season) : {},
    isNhl ? GetSkaterFaceoffs(teamId, season).catch(() => null) : null,
    GetGoalieSummary(teamId, season, league).catch(() => null),
  ]);
  return buildTeamSeasonData({
    statsResponse,
    rosterResponse,
    scheduleResponse,
    skaterSummaries,
    corsiResponse,
    faceoffResponse,
    goalieSummaries,
  });
}

/**
 * Fetches the season totals of the player's team and returns the player's
 * stat cells, or null when the team has no stat line for them (for example
 * after a trade).
 */
async function fetchPlayerStatCells({
  league,
  teamId,
  playerId,
  slot,
  season,
}: PlayerSeasonStatsArgs): Promise<StatCell[] | null> {
  const lookup =
    slot === 'G'
      ? buildStatsLookup(
          [],
          transformGoalieStats(
            await GetGoalieSummary(String(teamId), season, league),
          ),
        )
      : buildStatsLookup(
          transformPlayerStats(
            await GetSkaterSummary(String(teamId), season, league),
            null,
          ),
          [],
        );
  return buildPlayerStatCells(playerId, slot, lookup);
}

/** Query options for teams, read by hooks through `useQuery`. */
export const teamsQueries = {
  /**
   * Every club of a league with its season stats; one key for the team
   * list, team page and matchup, so it is fetched once.
   */
  list: (season: string, league: League) =>
    queryOptions({
      queryKey: teamsKeys.list(season, league),
      queryFn: () => fetchTeamList(season, league),
    }),

  /** One team's season data for the team page. */
  season: (args: TeamSeasonArgs) =>
    queryOptions({
      queryKey: teamsKeys.season(args),
      queryFn: () => fetchTeamSeason(args),
    }),

  /** A team's real forward lines and defense pairs (NHL only). */
  lines: (triCode: string, season: string) =>
    queryOptions({
      queryKey: teamsKeys.lines(triCode, season),
      queryFn: () => GetTeamLines(triCode, season),
    }),

  /** An NHL team's injured players. */
  injuries: (triCode: string) =>
    queryOptions({
      queryKey: teamsKeys.injuries(triCode),
      queryFn: () => fetchTeamInjuries(triCode),
    }),

  /** One player's season stat cells for the stats dialog. */
  playerSeasonStats: (args: PlayerSeasonStatsArgs) =>
    queryOptions({
      queryKey: teamsKeys.playerSeasonStats(args),
      queryFn: () => fetchPlayerStatCells(args),
    }),
};
