import { describe, expect, it } from 'vitest';
import type { StandingsTeam } from '@/features/standings/types/standingsTeam';
import {
  getStandingsSections,
  hasDivisionView,
} from '@/features/standings/utils/standingsViewHelper';

const team = (id: string) => ({ id }) as unknown as StandingsTeam;

const standings = {
  easternStandingsData: [team('TOR'), team('MTL')],
  westernStandingsData: [team('MIN')],
  metroOrNorthStandings: [team('NYR')],
  atlanticStandings: [team('TOR')],
  centralStandings: [team('MIN')],
  pacificStandings: [team('SEA')],
};

describe('hasDivisionView', () => {
  it('offers divisions in the NHL and AHL but not the PWHL', () => {
    expect(hasDivisionView('nhl')).toBe(true);
    expect(hasDivisionView('ahl')).toBe(true);
    expect(hasDivisionView('pwhl')).toBe(false);
  });
});

describe('getStandingsSections', () => {
  it('shows one conference table in the conference view', () => {
    expect(
      getStandingsSections(standings, 'conference', 'Eastern', 'pwhl'),
    ).toEqual([
      {
        name: '',
        teams: standings.easternStandingsData,
        format: 'Conference',
      },
    ]);
  });

  it('shows the conference’s two division tables, named per league', () => {
    const names = (league: 'nhl' | 'ahl') =>
      getStandingsSections(standings, 'division', 'Eastern', league).map(
        (section) => section.name,
      );

    expect(names('nhl')).toEqual(['Metro', 'Atlantic']);
    expect(names('ahl')).toEqual(['North', 'Atlantic']);
  });
});
