import { describe, expect, it } from 'vitest';
import {
  createAssetUrls,
  defaultHeadshotUrl,
  playerHeadshotUrl,
  readAssetHosts,
  teamLogoUrl,
} from '@/config/assetUrls';

const player = { playerId: 8478402, seasonId: '20262027', teamTriCode: 'EDM' };

describe('teamLogoUrl', () => {
  it('builds the NHL logo for each background scheme', () => {
    expect(teamLogoUrl('nhl', { triCode: 'TOR' }, 'light')).toBe(
      'https://assets.nhle.com/logos/nhl/svg/TOR_light.svg',
    );
    expect(teamLogoUrl('nhl', { triCode: 'TOR' }, 'dark')).toBe(
      'https://assets.nhle.com/logos/nhl/svg/TOR_dark.svg',
    );
  });

  it('builds AHL and PWHL logos from the file name, whatever the scheme', () => {
    const marlies = { triCode: 'TOR', logoFile: '335_94.png' };
    expect(teamLogoUrl('ahl', marlies, 'light')).toBe(
      'https://assets.leaguestat.com/ahl/logos/335_94.png',
    );
    expect(teamLogoUrl('ahl', marlies, 'dark')).toBe(
      teamLogoUrl('ahl', marlies, 'light'),
    );
    expect(
      teamLogoUrl('pwhl', { triCode: 'MIN', logoFile: '2.jpg' }, 'dark'),
    ).toBe('https://assets.leaguestat.com/pwhl/logos/2.jpg');
  });

  it('has no AHL or PWHL logo for a team without a file name', () => {
    expect(teamLogoUrl('ahl', { triCode: 'XXX' }, 'light')).toBe('');
    expect(teamLogoUrl('pwhl', { triCode: 'XXX' }, 'light')).toBe('');
  });
});

describe('playerHeadshotUrl', () => {
  it('builds the NHL headshot for a player, season and team', () => {
    expect(playerHeadshotUrl('nhl', player)).toBe(
      'https://assets.nhle.com/mugs/nhl/20262027/EDM/8478402.png',
    );
  });

  it('has no headshot in a league without them', () => {
    expect(playerHeadshotUrl('ahl', player)).toBe('');
    expect(playerHeadshotUrl('pwhl', player)).toBe('');
  });

  it('falls back to the NHL silhouette', () => {
    expect(defaultHeadshotUrl).toBe(
      'https://assets.nhle.com/mugs/nhl/skater/default.png',
    );
  });
});

describe('readAssetHosts', () => {
  it('uses the default hosts when no variable is set', () => {
    expect(readAssetHosts({})).toEqual({
      nhl: 'https://assets.nhle.com',
      leagueStat: 'https://assets.leaguestat.com',
    });
  });

  it('uses the variables, without a trailing slash', () => {
    expect(
      readAssetHosts({
        VITE_NHL_ASSET_HOST: 'https://nhl.cdn.test/',
        VITE_LEAGUESTAT_ASSET_HOST: 'https://ht.cdn.test',
      }),
    ).toEqual({
      nhl: 'https://nhl.cdn.test',
      leagueStat: 'https://ht.cdn.test',
    });
  });
});

describe('createAssetUrls', () => {
  it('builds every kind of address on the hosts it is given', () => {
    const urls = createAssetUrls({
      nhl: 'https://nhl.cdn.test',
      leagueStat: 'https://ht.cdn.test',
    });
    expect(urls.teamLogoUrl('nhl', { triCode: 'BUF' }, 'light')).toBe(
      'https://nhl.cdn.test/logos/nhl/svg/BUF_light.svg',
    );
    expect(
      urls.teamLogoUrl('ahl', { triCode: 'ROC', logoFile: '323.png' }, 'light'),
    ).toBe('https://ht.cdn.test/ahl/logos/323.png');
    expect(urls.playerHeadshotUrl('nhl', player)).toBe(
      'https://nhl.cdn.test/mugs/nhl/20262027/EDM/8478402.png',
    );
    expect(urls.defaultHeadshotUrl).toBe(
      'https://nhl.cdn.test/mugs/nhl/skater/default.png',
    );
  });
});
