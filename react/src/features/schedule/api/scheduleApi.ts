import { get } from '@/lib/apiClient';
import { League, getLeagueQueryValue } from '@/config/league';
import type { ScheduleResponseDto } from '@/domain/scheduleContract';

/** Whole-season schedule (`GET /schedule/`), normalized backend contracts. */
export function GetScheduledGames(
  season?: string,
  league: League = 'nhl',
): Promise<ScheduleResponseDto> {
  return get<ScheduleResponseDto>('/schedule/', {
    season,
    league: getLeagueQueryValue(league),
  });
}
