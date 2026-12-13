import { describe, expect, it } from 'vitest';
import type { TeamProspect } from '@/features/my-hockey/api/prospectsApi';
import {
  formatProspectDetail,
  formatProspectStatLine,
  selectCardProspects,
  selectMoreProspects,
} from '@/features/my-hockey/utils/prospects';

function prospect(
  playerId: number,
  overrides: Partial<TeamProspect> = {},
): TeamProspect {
  return {
    playerId,
    name: `Prospect ${playerId}`,
    position: 'C',
    birthDate: '2007-03-01',
    headshot: null,
    currentTeam: 'London Knights',
    currentLeague: 'OHL',
    draftYear: 2025,
    draftRound: 2,
    draftOverall: 40,
    draftDate: null,
    currentSeason: null,
    ...overrides,
  };
}

const listIds = (prospects: TeamProspect[]) =>
  prospects.map((entry) => entry.playerId);

describe('selectMoreProspects', () => {
  it('adds the next best by rank, up to ten in all, skipping the shown ones', () => {
    const prospects = [
      ...Array.from({ length: 12 }, (_, index) =>
        prospect(index + 1, { rank: index + 1 }),
      ),
      prospect(20, { rank: 20, alwaysListed: true }),
      prospect(30),
    ];
    const shown = selectCardProspects(prospects);
    expect(listIds(shown)).toEqual([1, 2, 3, 4, 20]);
    expect(listIds(selectMoreProspects(prospects, shown))).toEqual([
      5, 6, 7, 8, 9,
    ]);
  });

  it('is empty when every ranked prospect is shown', () => {
    const prospects = [1, 2].map((rank) => prospect(rank, { rank }));
    expect(
      selectMoreProspects(prospects, selectCardProspects(prospects)),
    ).toEqual([]);
  });
});

describe('selectCardProspects', () => {
  it('lists the top five by rank, in rank order', () => {
    const prospects = [7, 3, 1, 6, 2, 5, 4].map((rank) =>
      prospect(rank, { rank }),
    );

    expect(listIds(selectCardProspects(prospects))).toEqual([1, 2, 3, 4, 5]);
  });

  it('always includes last year’s first-rounders, filling the rest by rank', () => {
    const prospects = [
      ...[1, 2, 3, 4, 5].map((rank) => prospect(rank, { rank })),
      prospect(8, { rank: 8, alwaysListed: true }),
      prospect(9, { rank: 9, alwaysListed: true }),
    ];

    expect(listIds(selectCardProspects(prospects))).toEqual([1, 2, 3, 8, 9]);
  });

  it('shows fewer when the team has fewer, and none before the API ranks them', () => {
    expect(
      listIds(
        selectCardProspects([
          prospect(2, { rank: 2 }),
          prospect(1, { rank: 1 }),
        ]),
      ),
    ).toEqual([1, 2]);
    expect(selectCardProspects([prospect(1), prospect(2)])).toEqual([]);
    expect(selectCardProspects([])).toEqual([]);
  });
});

describe('formatProspectStatLine', () => {
  const season = {
    league: 'OHL',
    gamesPlayed: 24,
    goals: 14,
    assists: 20,
    points: 34,
  };

  it('shows a skater’s real points per game and games played', () => {
    expect(formatProspectStatLine(prospect(1, { currentSeason: season }))).toBe(
      '1.4 pts/game · 24 GP',
    );
  });

  it('shows a goalie’s save percentage, or only games played without one', () => {
    const goalie = (savePct?: number | null) =>
      prospect(1, { position: 'G', currentSeason: { ...season, savePct } });

    expect(formatProspectStatLine(goalie(0.915))).toBe('.915 SV% · 24 GP');
    expect(formatProspectStatLine(goalie(null))).toBe('24 GP');
    expect(formatProspectStatLine(goalie())).toBe('24 GP');
  });

  it('shows the draft slot without games this season', () => {
    const pick = { draftOverall: 7, draftYear: 2026 };
    expect(formatProspectStatLine(prospect(1, pick))).toBe('No. 7 pick, 2026');
    expect(
      formatProspectStatLine(
        prospect(1, { ...pick, currentSeason: { ...season, gamesPlayed: 0 } }),
      ),
    ).toBe('No. 7 pick, 2026');
  });

  it('is null for an undrafted prospect without games', () => {
    expect(
      formatProspectStatLine(
        prospect(1, { draftOverall: null, draftYear: null, draftRound: null }),
      ),
    ).toBeNull();
  });
});

describe('formatProspectDetail', () => {
  it('names the position, team and league, leaving out what is missing', () => {
    expect(formatProspectDetail(prospect(1, { position: 'L' }))).toBe(
      'LW · London Knights · OHL',
    );
    expect(
      formatProspectDetail(
        prospect(1, { currentTeam: null, currentLeague: null }),
      ),
    ).toBe('C');
    expect(
      formatProspectDetail(
        prospect(1, { position: null, currentTeam: null, currentLeague: null }),
      ),
    ).toBeNull();
  });
});
