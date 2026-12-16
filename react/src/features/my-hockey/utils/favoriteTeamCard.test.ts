import { describe, expect, it } from 'vitest';
import type { FavoriteTeam } from '@/features/after-action-reports/types/afterActionReport';
import {
  describeStripStat,
  findCardMode,
  findClinchScenario,
  findSettledPlayoffSpot,
  findTeamOddsEntry,
  findLotterySpot,
  findStandingsRow,
  findTeamPlayoffOdds,
  selectCardTeams,
  selectPrimaryTeam,
} from '@/features/my-hockey/utils/favoriteTeamCard';
import { getLeagueCardConfig } from '@/lib/leagueCardConfig';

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
    expect(selectPrimaryTeam(favorites, 'nhl')?.triCode).toBe('TOR');
  });

  it('ignores a primary flag on an AHL favorite', () => {
    const favorites = [
      favorite('TOR', { league: 'ahl', isPrimary: true }),
      favorite('MTL'),
    ];
    expect(selectPrimaryTeam(favorites, 'nhl')?.triCode).toBe('MTL');
  });

  it('falls back to the earliest Diehard without a primary', () => {
    const favorites = [
      favorite('BOS', { since: '2025-01-01T00:00:00Z' }),
      favorite('MTL', { tier: 'diehard', since: '2026-03-01T00:00:00Z' }),
      favorite('TOR', { tier: 'diehard', since: '2026-02-01T00:00:00Z' }),
    ];
    expect(selectPrimaryTeam(favorites, 'nhl')?.triCode).toBe('TOR');
  });

  it('falls back to the earliest favorite without a Diehard', () => {
    const favorites = [
      favorite('MTL', { since: '2026-03-01T00:00:00Z' }),
      favorite('BOS', { since: '2025-01-01T00:00:00Z' }),
      favorite('CV', { league: 'ahl', since: '2024-01-01T00:00:00Z' }),
    ];
    expect(selectPrimaryTeam(favorites, 'nhl')?.triCode).toBe('BOS');
  });

  it('returns null without NHL favorites', () => {
    expect(selectPrimaryTeam([], 'nhl')).toBeNull();
    expect(
      selectPrimaryTeam([favorite('TOR', { league: 'ahl' })], 'nhl'),
    ).toBeNull();
    expect(
      selectPrimaryTeam([favorite('TOR', { league: 'ahl' })], 'ahl')?.league,
    ).toBe('ahl');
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

describe('selectCardTeams', () => {
  const nhl = getLeagueCardConfig('nhl');

  it("keeps to the league's favorites", () => {
    expect(
      selectCardTeams(
        [favorite('TOR'), favorite('TOR', { league: 'ahl' })],
        nhl,
      ).map((team) => team.league),
    ).toEqual(['nhl']);
  });

  it('puts the primary first, then the rest by tier', () => {
    const favorites = [
      favorite('TOR', { isPrimary: true, tier: 'curious' }),
      favorite('BOS', { tier: 'curious', since: '2026-01-01T00:00:00Z' }),
      favorite('MTL', { tier: 'fan', since: '2026-09-01T00:00:00Z' }),
    ];
    expect(selectCardTeams(favorites, nhl).map((team) => team.triCode)).toEqual(
      ['TOR', 'MTL', 'BOS'],
    );
  });

  it('orders the earliest favorite first within a tier, never repeating the primary', () => {
    const favorites = [
      favorite('MTL', { since: '2026-09-01T00:00:00Z' }),
      favorite('TOR', { tier: 'diehard' }),
      favorite('BOS', { since: '2026-03-01T00:00:00Z' }),
    ];
    expect(selectPrimaryTeam(favorites, 'nhl')?.triCode).toBe('TOR');
    expect(selectCardTeams(favorites, nhl).map((team) => team.triCode)).toEqual(
      ['TOR', 'BOS', 'MTL'],
    );
  });

  it("stops at the league's team limit", () => {
    const favorites = ['TOR', 'MTL', 'BOS', 'OTT'].map((triCode, index) =>
      favorite(triCode, { since: `2026-0${index + 1}-01T00:00:00Z` }),
    );
    expect(
      selectCardTeams(favorites, { ...nhl, teamLimit: 3 }).map(
        (team) => team.triCode,
      ),
    ).toEqual(['TOR', 'MTL', 'BOS']);
  });

  it('uses tier order alone in a league without a primary', () => {
    const favorites = [
      favorite('TOR', { isPrimary: true, tier: 'curious' }),
      favorite('MTL', { tier: 'diehard' }),
    ];
    expect(
      selectCardTeams(favorites, { ...nhl, hasPrimary: false }).map(
        (team) => team.triCode,
      ),
    ).toEqual(['MTL', 'TOR']);
  });

  it('is empty without a favorite in the league', () => {
    expect(
      selectCardTeams([favorite('TOR')], getLeagueCardConfig('ahl')),
    ).toEqual([]);
  });
});

describe('findCardMode', () => {
  const nhl = getLeagueCardConfig('nhl').sections;
  const finalPlayoffGame = {
    gameId: 2026030111,
    startTime: '2027-04-20T23:00:00Z',
    gameState: 'OFF',
    homeTeam: 'TOR',
    awayTeam: 'BOS',
    homeScore: 3,
    awayScore: 2,
  };

  it('follows the odds and the playoffs where the league shows them', () => {
    const facts = { playoffOdds: 60, isEliminated: false, games: [] };
    expect(findCardMode(nhl, facts)).toBe('playoff');
    expect(findCardMode(nhl, { ...facts, games: [finalPlayoffGame] })).toBe(
      'series',
    );
  });

  it('ignores odds and the playoffs a league does not show', () => {
    const sections = { ...nhl, playoffOdds: false, playoffSeries: false };
    expect(
      findCardMode(sections, {
        playoffOdds: 60,
        isEliminated: false,
        games: [finalPlayoffGame],
      }),
    ).toBeNull();
  });
});

describe('describeStripStat', () => {
  const noStat = {
    mode: null,
    playoffOdds: null,
    oddsSettled: null,
    lotterySpot: null,
    series: null,
  } as const;

  it('shows the playoff odds in playoff mode', () => {
    expect(
      describeStripStat({ ...noStat, mode: 'playoff', playoffOdds: 61.6 }),
    ).toBe('62% playoff odds');
  });

  it('rounds the strip odds like the card: >99% until the NHL marks a clinch', () => {
    const nearlyIn = { ...noStat, mode: 'playoff', playoffOdds: 100 } as const;
    expect(describeStripStat(nearlyIn)).toBe('>99% playoff odds');
    expect(describeStripStat({ ...nearlyIn, oddsSettled: 'certain' })).toBe(
      '100% playoff odds',
    );
  });

  it('shows the lottery spot in tanking mode', () => {
    expect(
      describeStripStat({
        ...noStat,
        mode: 'tanking',
        playoffOdds: 4,
        lotterySpot: { spot: 3, firstPickOdds: 11.5 },
      }),
    ).toBe('Lottery spot No. 3');
  });

  it('shows the series score once the team is in the playoffs', () => {
    expect(
      describeStripStat({
        ...noStat,
        mode: 'playoff',
        playoffOdds: 100,
        series: { round: 1, opponent: 'BOS', teamWins: 3, opponentWins: 2 },
      }),
    ).toBe('Up 3-2 vs BOS');
  });

  it('has no stat on a neutral strip or a tanking team out of the lottery', () => {
    expect(describeStripStat(noStat)).toBeNull();
    expect(
      describeStripStat({ ...noStat, mode: 'tanking', playoffOdds: 20 }),
    ).toBeNull();
  });
});

describe('findSettledPlayoffSpot', () => {
  it('is certain for any NHL clinch mark and impossible once eliminated', () => {
    expect(
      findSettledPlayoffSpot({ clinchingIndicator: 'x', wildCardRank: 0 }),
    ).toBe('certain');
    expect(
      findSettledPlayoffSpot({ clinchingIndicator: 'p', wildCardRank: 0 }),
    ).toBe('certain');
    expect(
      findSettledPlayoffSpot({ clinchingIndicator: 'e', wildCardRank: 0 }),
    ).toBe('impossible');
  });

  it('is open with no mark or no standings row', () => {
    expect(
      findSettledPlayoffSpot({ clinchingIndicator: '', wildCardRank: 3 }),
    ).toBeNull();
    expect(findSettledPlayoffSpot(null)).toBeNull();
  });
});

describe('findTeamOddsEntry', () => {
  const car = { triCode: 'CAR', playoffOdds: 93.1, cupOdds: 11.4 };

  it("finds the team's entry in the latest run", () => {
    expect(
      findTeamOddsEntry(
        { simulatedAt: '2026-12-13T06:00:00Z', teams: [car] },
        'CAR',
      ),
    ).toBe(car);
  });

  it('has none before the first run, for a missing team or without odds', () => {
    expect(
      findTeamOddsEntry({ simulatedAt: null, teams: [car] }, 'CAR'),
    ).toBeNull();
    expect(
      findTeamOddsEntry(
        { simulatedAt: '2026-12-13T06:00:00Z', teams: [car] },
        'PHI',
      ),
    ).toBeNull();
    expect(findTeamOddsEntry(null, 'CAR')).toBeNull();
  });
});
