import { describe, expect, it } from 'vitest';
import { ApiError } from '@/lib/apiClient';
import { answerPwhlRequest } from '@/lib/pwhlMock';
import type { GameDetailBoxscore } from '@/features/game-detail/types/gameDetail';
import type { ScheduleResponseDto } from '@/features/schedule/api/scheduleApi';
import type { StandingsResponseDto } from '@/features/standings/api/standingsApi';
import type { StatLeaderDto } from '@/features/stat-leaders/api/statLeadersApi';
import type { SkaterSummaryContract } from '@/features/teams/types/teamPageTypes';

describe('PWHL mock', () => {
  it('answers standings with PWHL clubs, one of them before its first game', () => {
    const { standings, league } = answerPwhlRequest(
      '/standings',
    ) as StandingsResponseDto & { league: string };
    expect(league).toBe('pwhl');
    expect(standings.map((team) => team.teamId)).toEqual([
      'TOR',
      'BOS',
      'VAN',
      'MIN',
    ]);
    expect(standings[0].name).toBe('Sceptres');
    expect(
      standings.find((team) => team.teamId === 'MIN')?.pointPctg,
    ).toBeNull();
  });

  it('answers the schedule with a regulation, an overtime and a shootout final', () => {
    const { games } = answerPwhlRequest('/schedule/') as ScheduleResponseDto;
    expect(games.map((game) => game.periodType)).toEqual(['REG', 'OT', 'SO']);
    expect(games.every((game) => game.gameState === 'OFF')).toBe(true);
    const teamSchedule = answerPwhlRequest(
      '/team/schedule/TOR',
    ) as ScheduleResponseDto;
    expect(teamSchedule.games.map((game) => game.gameId)).toEqual([1001, 1003]);
  });

  it('answers the shootout final as a boxscore', () => {
    const boxscore = answerPwhlRequest('/schedule/1003') as GameDetailBoxscore;
    expect(boxscore.gameOutcome?.lastPeriodType).toBe('SO');
    expect(boxscore.awayTeam.abbrev).toBe('TOR');
  });

  it('answers roster, skaters and leaders with a D position and the pwhl league', () => {
    const { players } = answerPwhlRequest('/team/roster/TOR') as {
      players: { position: string }[];
    };
    expect(players.map((player) => player.position)).toEqual([
      'C',
      'F',
      'D',
      'G',
    ]);
    const skaters = answerPwhlRequest(
      '/player/skater/summary',
    ) as SkaterSummaryContract[];
    expect(skaters.map((skater) => skater.position)).toContain('D');
    const [topScorer] = answerPwhlRequest(
      '/player/skater/statLeaders/goals',
    ) as (StatLeaderDto & { league: string })[];
    expect(topScorer).toMatchObject({
      teamAbbrev: 'TOR',
      value: 2,
      league: 'pwhl',
    });
    expect(answerPwhlRequest('/player/goalie/statLeaders/wins')).toEqual([]);
  });

  it('answers 404 for a path it does not mock', () => {
    for (const path of ['/team/lines/TOR', '/schedule/landing/1003']) {
      expect(() => answerPwhlRequest(path), path).toThrow(ApiError);
      try {
        answerPwhlRequest(path);
      } catch (error) {
        expect((error as ApiError).status).toBe(404);
      }
    }
  });
});
