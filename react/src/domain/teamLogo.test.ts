import { describe, expect, it } from 'vitest';
import { getTeamLogoUrl } from '@/domain/teamLogo';
import { getTeamPrimaryColor } from '@/domain/teamColor';

describe('league team lookups', () => {
  it('resolves a shared tri-code to the club of the shown league', () => {
    expect(getTeamLogoUrl('TOR', 'light')).toBe(
      'https://assets.nhle.com/logos/nhl/svg/TOR_light.svg',
    );
    expect(getTeamLogoUrl('TOR', 'dark', 'ahl')).toBe(
      'https://assets.leaguestat.com/ahl/logos/335_94.png',
    );
    expect(getTeamLogoUrl('XXX', 'light', 'ahl')).toBe('');
  });

  it('gives AHL clubs the neutral color, never the NHL club sharing the code', () => {
    expect(getTeamPrimaryColor('TOR')).not.toBe('#1f5f99');
    expect(getTeamPrimaryColor('TOR', 'ahl')).toBe('#1f5f99');
  });

  it('has no PWHL logo for an unknown code', () => {
    expect(getTeamLogoUrl('XXX', 'light', 'pwhl')).toBe('');
  });

  it('resolves PWHL TOR to the Sceptres, apart from the NHL and AHL clubs', () => {
    const pwhlLogo = getTeamLogoUrl('TOR', 'light', 'pwhl');
    expect(pwhlLogo).toBe('https://assets.leaguestat.com/pwhl/logos/6.png');
    expect(pwhlLogo).not.toBe(getTeamLogoUrl('TOR', 'light'));
    expect(pwhlLogo).not.toBe(getTeamLogoUrl('TOR', 'light', 'ahl'));
  });

  it('uses the one PWHL logo that is a jpg', () => {
    expect(getTeamLogoUrl('MIN', 'dark', 'pwhl')).toBe(
      'https://assets.leaguestat.com/pwhl/logos/2.jpg',
    );
  });

  it('gives PWHL clubs the neutral color, never the Maple Leafs blue', () => {
    expect(getTeamPrimaryColor('TOR', 'pwhl')).toBe('#1f5f99');
  });
});
