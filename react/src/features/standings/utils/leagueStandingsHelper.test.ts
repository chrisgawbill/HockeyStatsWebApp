import { CreateLeagueStandingsArray } from '@/features/standings/utils/leagueStandingsHelper';
import { standingsTeam as team } from '@/test/fixtures/standings';
import { makeStanding } from '@/lib/pwhlMock';
import { describe, expect, it } from 'vitest';

describe('CreateLeagueStandingsArray', () => {
  it('uses the NHL logo matching a known team when the API omits one', () => {
    expect(CreateLeagueStandingsArray([team])[0].teamLogo).toBe(
      'https://assets.nhle.com/logos/nhl/svg/BUF_light.svg',
    );
  });

  it('drops the AHL "Conference" and "Division" suffixes', () => {
    const [ahlTeam] = CreateLeagueStandingsArray([
      {
        ...team,
        conferenceName: 'Eastern Conference',
        divisionName: 'North Division',
      },
    ]);
    expect(ahlTeam.conferenceName).toBe('Eastern');
    expect(ahlTeam.divisionName).toBe('North');
  });

  it('shows a PWHL team with no games yet at a 0 points percentage', () => {
    const [pwhlTeam] = CreateLeagueStandingsArray([
      makeStanding('TOR', 'Eastern'),
    ]);
    expect(pwhlTeam.pointsPercentage).toBe(0);
    expect(pwhlTeam.conferenceName).toBe('Eastern');
  });
});
