import { getWithRetry } from '@/lib/apiClient';
import { READ_RETRY_POLICY } from '@/config/queryDefaults';
import { League, getLeagueQueryValue } from '@/config/league';

export interface StandingsTeamDto {
  teamId: string;
  teamLogo: string;
  name: string;
  conferenceName: string;
  divisionName: string;
  wins: number;
  losses: number;
  otLosses: number;
  points: number;
  pointPctg: number | null; // null before a team's first game
  leagueSequence: number;
  conferenceSequence: number;
  divisionSequence: number;
  wildcardSequence: number;
  clinchingIndicator: string;
  leagueL10Sequence: number;
}

export interface StandingsResponseDto {
  standings: StandingsTeamDto[];
}

/** Season-wide league standings (`GET /standings`). */
export function GetCurrentStandings(
  season?: string,
  league: League = 'nhl',
): Promise<StandingsResponseDto> {
  return getWithRetry<StandingsResponseDto>(READ_RETRY_POLICY, '/standings', {
    season,
    league: getLeagueQueryValue(league),
  });
}
