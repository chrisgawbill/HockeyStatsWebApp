import { afterEach, describe, expect, it, vi } from 'vitest';
import { QueryClient } from '@tanstack/react-query';
import {
  GetSkaterCorsi,
  GetSkaterFaceoffs,
  GetTeamStatsById,
} from '@/features/teams/api/teamsApi';
import { teamsKeys, teamsQueries } from '@/features/teams/api/teamsQueries';

vi.mock('@/features/teams/api/teamsApi', () => ({
  GetTeamStatsById: vi.fn(),
  GetTeamRoster: vi.fn(async () => ({ players: [] })),
  GetTeamSchedule: vi.fn(async () => ({ games: [] })),
  GetSkaterSummary: vi.fn(async () => []),
  GetSkaterCorsi: vi.fn(async () => ({})),
  GetSkaterFaceoffs: vi.fn(async () => ({})),
  GetGoalieSummary: vi.fn(async () => {
    throw new Error('goalies down');
  }),
  GetTeamLines: vi.fn(),
}));

afterEach(() => vi.clearAllMocks());

describe('teamsQueries', () => {
  it('reads the team list under one key per league and season', () => {
    expect(teamsQueries.list('20252026', 'ahl').queryKey).toEqual([
      'teams',
      'list',
      'ahl',
      '20252026',
    ]);
    expect(teamsKeys.injuries('TOR')).toEqual(['teams', 'injuries', 'TOR']);
  });

  it('fetches every club and merges the stats onto the local team list', async () => {
    vi.mocked(GetTeamStatsById).mockResolvedValue({ data: [] });

    const teams = await new QueryClient().fetchQuery(
      teamsQueries.list('20252026', 'nhl'),
    );

    expect(GetTeamStatsById).toHaveBeenCalledWith('', '20252026', 'nhl');
    expect(teams.length).toBeGreaterThan(0);
  });

  it("loads an AHL team's season without NHL-only Corsi or zone faceoffs, and survives missing goalie totals", async () => {
    vi.mocked(GetTeamStatsById).mockResolvedValue({ data: [] });

    const season = await new QueryClient().fetchQuery(
      teamsQueries.season({
        numericId: 1,
        triCode: 'TOR',
        season: '20252026',
        league: 'ahl',
      }),
    );

    expect(GetSkaterCorsi).not.toHaveBeenCalled();
    expect(GetSkaterFaceoffs).not.toHaveBeenCalled();
    expect(season.teamRawResponse).toEqual({ teamFullName: '' });
    expect(season.goalieStats).toEqual([]);
  });
});
