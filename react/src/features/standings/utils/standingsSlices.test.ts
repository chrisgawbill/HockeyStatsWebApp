import { describe, expect, it } from 'vitest';
import { StandingsTeam } from '@/domain/standingsTeam';
import { splitStandings } from '@/features/standings/utils/standingsSlices';

/** A standings row with only the fields the split reads. */
function team(overrides: Partial<StandingsTeam>): StandingsTeam {
  return {
    id: 'T',
    conferenceName: 'Eastern',
    divisionName: 'Atlantic',
    conferenceStandingsPlace: 1,
    divisionStandingsPlace: 1,
    leagueStanding: 1,
    draftLotteryOdds: 0,
    ...overrides,
  } as StandingsTeam;
}

const ids = (teams: StandingsTeam[]) => teams.map((entry) => entry.id);

describe('splitStandings', () => {
  it('splits conferences and divisions, each in standings order', () => {
    const slices = splitStandings(
      [
        team({
          id: 'BOS',
          conferenceStandingsPlace: 2,
          divisionStandingsPlace: 2,
        }),
        team({
          id: 'TOR',
          conferenceStandingsPlace: 1,
          divisionStandingsPlace: 1,
        }),
        team({
          id: 'NYR',
          divisionName: 'Metropolitan',
          conferenceStandingsPlace: 3,
        }),
        team({ id: 'DAL', conferenceName: 'Western', divisionName: 'Central' }),
        team({ id: 'VAN', conferenceName: 'Western', divisionName: 'Pacific' }),
      ],
      'nhl',
    );

    expect(ids(slices.easternStandingsData)).toEqual(['TOR', 'BOS', 'NYR']);
    expect(ids(slices.westernStandingsData)).toEqual(['DAL', 'VAN']);
    expect(ids(slices.atlanticStandings)).toEqual(['TOR', 'BOS']);
    expect(ids(slices.metroOrNorthStandings)).toEqual(['NYR']);
    expect(ids(slices.centralStandings)).toEqual(['DAL']);
    expect(ids(slices.pacificStandings)).toEqual(['VAN']);
  });

  it("reads the AHL's North as its second Eastern division and gives the PWHL none", () => {
    const north = [team({ id: 'TOR', divisionName: 'North' })];
    expect(ids(splitStandings(north, 'ahl').metroOrNorthStandings)).toEqual([
      'TOR',
    ]);
    expect(splitStandings(north, 'pwhl').metroOrNorthStandings).toEqual([]);
  });

  it('lists lottery teams worst first, ties broken by league rank, at most 16', () => {
    const lotteryTeams = Array.from({ length: 18 }, (_, index) =>
      team({ id: `L${index}`, draftLotteryOdds: 1, leagueStanding: index }),
    );
    const slices = splitStandings(
      [
        team({ id: 'PLAYOFF', draftLotteryOdds: 0 }),
        team({ id: 'WORST', draftLotteryOdds: 25.5, leagueStanding: 32 }),
        ...lotteryTeams,
      ],
      'nhl',
    );

    expect(slices.draftLotteryOdds).toHaveLength(16);
    expect(ids(slices.draftLotteryOdds).slice(0, 3)).toEqual([
      'WORST',
      'L17',
      'L16',
    ]);
    expect(ids(slices.draftLotteryOdds)).not.toContain('PLAYOFF');
  });
});
