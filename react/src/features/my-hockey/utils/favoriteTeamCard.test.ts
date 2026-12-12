import { describe, expect, it } from 'vitest';
import type { FavoriteTeam } from '@/features/after-action-reports/types/afterActionReport';
import {
  findClinchScenario,
  findLotterySpot,
  findStandingsRow,
  findTeamPlayoffOdds,
  selectPrimaryTeam,
} from '@/features/my-hockey/utils/favoriteTeamCard';

function favorite(
  triCode: string,
  overrides: Partial<FavoriteTeam> = {},
): FavoriteTeam {
  return {
    league: 'nhl',
    triCode,
    since: '2026-10-01T00:00:00Z',
    pushMuted: false,
    tier: 'fan',
    label: null,
    ...overrides,
  };
}

describe('selectPrimaryTeam', () => {
  it('picks the NHL favorite marked primary', () => {
    const favorites = [
      favorite('MTL', { tier: 'diehard', since: '2026-01-01T00:00:00Z' }),
      favorite('TOR', { isPrimary: true }),
    ];
    expect(selectPrimaryTeam(favorites)?.triCode).toBe('TOR');
  });

  it('ignores a primary flag on an AHL favorite', () => {
    const favorites = [
      favorite('TOR', { league: 'ahl', isPrimary: true }),
      favorite('MTL'),
    ];
    expect(selectPrimaryTeam(favorites)?.triCode).toBe('MTL');
  });

  it('falls back to the earliest Diehard without a primary', () => {
    const favorites = [
      favorite('BOS', { since: '2025-01-01T00:00:00Z' }),
      favorite('MTL', { tier: 'diehard', since: '2026-03-01T00:00:00Z' }),
      favorite('TOR', { tier: 'diehard', since: '2026-02-01T00:00:00Z' }),
    ];
    expect(selectPrimaryTeam(favorites)?.triCode).toBe('TOR');
  });

  it('falls back to the earliest favorite without a Diehard', () => {
    const favorites = [
      favorite('MTL', { since: '2026-03-01T00:00:00Z' }),
      favorite('BOS', { since: '2025-01-01T00:00:00Z' }),
      favorite('CV', { league: 'ahl', since: '2024-01-01T00:00:00Z' }),
    ];
    expect(selectPrimaryTeam(favorites)?.triCode).toBe('BOS');
  });

  it('returns null without NHL favorites', () => {
    expect(selectPrimaryTeam([])).toBeNull();
    expect(selectPrimaryTeam([favorite('TOR', { league: 'ahl' })])).toBeNull();
  });
});

describe('findTeamPlayoffOdds', () => {
  const odds = {
    simulatedAt: '2026-12-11T08:00:00Z',
    teams: [{ triCode: 'TOR', playoffOdds: 26 }],
  };

  it("reads the team's odds", () => {
    expect(findTeamPlayoffOdds(odds, 'TOR')).toBe(26);
  });

  it('has no odds before the first run, for a missing team or without a response', () => {
    expect(findTeamPlayoffOdds({ ...odds, simulatedAt: null }, 'TOR')).toBe(
      null,
    );
    expect(findTeamPlayoffOdds(odds, 'MTL')).toBeNull();
    expect(findTeamPlayoffOdds(null, 'TOR')).toBeNull();
  });
});

describe('findStandingsRow', () => {
  // Standings rows carry the tri-code as `id` (the team page matches on it).
  const standingsRows = [
    { id: 'PHI', wins: 14, losses: 10, otLosses: 4 },
    { id: 'FLA', wins: 17, losses: 9, otLosses: 2 },
  ];

  it('finds the team by tri-code', () => {
    expect(findStandingsRow(standingsRows, 'PHI')?.wins).toBe(14);
  });

  it('is null for a team without a row', () => {
    expect(findStandingsRow(standingsRows, 'TOR')).toBeNull();
  });
});

describe('findLotterySpot', () => {
  const lotteryTeams = [
    { id: 'SJS', draftLotteryOdds: 18.5 },
    { id: 'CHI', draftLotteryOdds: 13.5 },
    { id: 'PIT', draftLotteryOdds: 11.5 },
  ];

  it('gives the 1-based board position and first-pick odds', () => {
    expect(findLotterySpot(lotteryTeams, 'CHI')).toEqual({
      spot: 2,
      firstPickOdds: 13.5,
    });
  });

  it('is null for a team outside the lottery list', () => {
    expect(findLotterySpot(lotteryTeams, 'TOR')).toBeNull();
  });
});

describe('findClinchScenario', () => {
  const torontoRow = {
    id: 'TOR',
    divisionName: 'Atlantic',
    points: 100,
    clinchingIndicator: 'x',
  };

  it('finds the team by its tri-code in the standings rows', () => {
    expect(
      findClinchScenario({
        triCode: 'TOR',
        conferenceRows: [
          torontoRow,
          { ...torontoRow, id: 'MTL', clinchingIndicator: '' },
        ],
        leagueGames: [],
        now: new Date(2027, 3, 10),
      }),
    ).toEqual({ kind: 'clinched' });
  });

  it('is null when the team is not in the conference rows', () => {
    expect(
      findClinchScenario({
        triCode: 'MTL',
        conferenceRows: [torontoRow],
        leagueGames: [],
        now: new Date(2027, 3, 10),
      }),
    ).toBeNull();
  });
});
