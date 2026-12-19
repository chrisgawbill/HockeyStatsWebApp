import { describe, expect, it } from 'vitest';
import {
  APP_PATHS,
  LEAGUE_PAGE_LINKS,
  LEGACY_PATH_REDIRECTS,
  buildRedirectTarget,
  getRedirectPath,
  isPathInSection,
} from '@/config/appRoutes';

describe('appRoutes', () => {
  it('HOME-HUB-02/04: sends each old page path to its current page', () => {
    expect(LEGACY_PATH_REDIRECTS).toEqual({
      '/my-hockey': '/',
      '/schedule': '/leagues/schedule',
      '/standings': '/leagues/standings',
      '/teamList': '/leagues/teams',
    });
  });

  it('HOME-HUB-06: lists Overview, then the Leagues pills, each in the Leagues section', () => {
    expect(LEAGUE_PAGE_LINKS.map(({ label }) => label)).toEqual([
      'Overview',
      'Schedule',
      'Standings',
      'Team list',
    ]);
    expect(LEAGUE_PAGE_LINKS[0].path).toBe(APP_PATHS.leagues);
    for (const { path } of LEAGUE_PAGE_LINKS) {
      expect(isPathInSection(path, APP_PATHS.leagues)).toBe(true);
    }
  });

  it('HOME-HUB-02: keeps the query and hash when redirecting', () => {
    expect(
      buildRedirectTarget(APP_PATHS.schedule, {
        search: '?league=ahl&season=20252026&view=week',
        hash: '#top',
      }),
    ).toEqual({
      pathname: '/leagues/schedule',
      search: '?league=ahl&season=20252026&view=week',
      hash: '#top',
    });
    expect(
      buildRedirectTarget(APP_PATHS.leagues, { search: '', hash: '' }),
    ).toEqual({ pathname: '/leagues', search: '', hash: '' });
  });

  it('HOME-HUB-02: redirects old and unknown league addresses, and nothing else', () => {
    expect(getRedirectPath('/schedule')).toBe('/leagues/schedule');
    expect(getRedirectPath('/teamList/')).toBe('/leagues/teams');
    expect(getRedirectPath('/TEAMLIST')).toBe('/leagues/teams');
    expect(getRedirectPath('/leagues/nothing-here')).toBe('/leagues');
    expect(getRedirectPath('/my-hockey')).toBe('/');
    expect(getRedirectPath('/My-Hockey/')).toBe('/');
    for (const path of [
      '/',
      '/leagues',
      '/leagues/',
      '/leagues/standings',
      '/Leagues/Standings',
      '/team/TOR',
      '/schedule-x',
    ]) {
      expect(getRedirectPath(path), path).toBeNull();
    }
  });

  it('HOME-HUB-03: marks the Leagues tab on its pages and Home only on home', () => {
    expect(isPathInSection('/leagues', '/leagues')).toBe(true);
    expect(isPathInSection('/leagues/standings', '/leagues')).toBe(true);
    expect(isPathInSection('/leaguesx', '/leagues')).toBe(false);
    expect(isPathInSection('/', '/')).toBe(true);
    expect(isPathInSection('/leagues', '/')).toBe(false);
    expect(isPathInSection('/board-game', '/board-game')).toBe(true);
  });
});
