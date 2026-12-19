import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  getLeagueQueryValue,
  getLeagueSwitchPath,
  parseLeague,
  readRememberedLeague,
  rememberLeague,
  withLeagueQuery,
} from '@/config/league';

/** A minimal in-memory localStorage. */
function createStorage(): Storage {
  const values = new Map<string, string>();
  return {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => void values.set(key, value),
    removeItem: (key) => void values.delete(key),
    clear: () => values.clear(),
    key: () => null,
    length: 0,
  };
}

describe('league', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('parses only the two leagues', () => {
    expect(parseLeague('ahl')).toBe('ahl');
    expect(parseLeague('nhl')).toBe('nhl');
    for (const value of ['AHL', 'xhl', '', null]) {
      expect(parseLeague(value), String(value)).toBeNull();
    }
  });

  it('remembers the chosen league and defaults to the NHL', () => {
    vi.stubGlobal('localStorage', createStorage());
    expect(readRememberedLeague()).toBe('nhl');
    rememberLeague('ahl');
    expect(readRememberedLeague()).toBe('ahl');
  });

  it('falls back to the NHL when storage throws', () => {
    vi.stubGlobal('localStorage', {
      getItem: () => {
        throw new Error('blocked');
      },
      setItem: () => {
        throw new Error('blocked');
      },
    });
    expect(() => rememberLeague('ahl')).not.toThrow();
    expect(readRememberedLeague()).toBe('nhl');
  });

  it('sends a league to the API only for the AHL', () => {
    expect(getLeagueQueryValue('nhl')).toBeUndefined();
    expect(getLeagueQueryValue('ahl')).toBe('ahl');
  });

  it('stays on pages that exist in the other league and leaves the rest', () => {
    expect(getLeagueSwitchPath('/leagues/standings', 'ahl')).toBeNull();
    expect(getLeagueSwitchPath('/team/TOR', 'ahl')).toBeNull();
    expect(getLeagueSwitchPath('/team/BUF', 'ahl')).toBe('/leagues/teams');
    expect(getLeagueSwitchPath('/team/LAV', 'nhl')).toBe('/leagues/teams');
    expect(getLeagueSwitchPath('/game/2026020001', 'ahl')).toBe(
      '/leagues/schedule',
    );
    expect(getLeagueSwitchPath('/compare', 'ahl')).toBe('/');
    expect(getLeagueSwitchPath('/compare', 'nhl')).toBeNull();
  });

  it('parses pwhl', () => {
    expect(parseLeague('pwhl')).toBe('pwhl');
    expect(parseLeague('PWHL')).toBeNull();
  });

  it('remembers pwhl across reads', () => {
    vi.stubGlobal('localStorage', createStorage());
    rememberLeague('pwhl');
    expect(readRememberedLeague()).toBe('pwhl');
  });

  it('sends a league to the API for every non-NHL league', () => {
    expect(getLeagueQueryValue('pwhl')).toBe('pwhl');
    expect(getLeagueQueryValue('nhl')).toBeUndefined();
  });

  it('appends ?league= to paths for non-NHL leagues only', () => {
    expect(withLeagueQuery('/x', 'nhl')).toBe('/x');
    expect(withLeagueQuery('/x', 'ahl')).toBe('/x?league=ahl');
    expect(withLeagueQuery('/x', 'pwhl')).toBe('/x?league=pwhl');
  });

  it('moves a visitor off pages the PWHL does not have', () => {
    for (const nextLeague of ['pwhl', 'ahl', 'nhl'] as const) {
      expect(getLeagueSwitchPath('/game/1', nextLeague), nextLeague).toBe(
        '/leagues/schedule',
      );
      expect(
        getLeagueSwitchPath('/leagues/standings', nextLeague),
        nextLeague,
      ).toBe(null);
    }
    expect(getLeagueSwitchPath('/compare', 'pwhl')).toBe('/');
    expect(getLeagueSwitchPath('/board-game', 'pwhl')).toBe('/');
    expect(getLeagueSwitchPath('/compare', 'ahl')).toBe('/');
    expect(getLeagueSwitchPath('/compare', 'nhl')).toBeNull();
  });

  it('keeps a team page only when the PWHL list has the tri-code', () => {
    expect(getLeagueSwitchPath('/team/TOR', 'pwhl')).toBeNull();
    expect(getLeagueSwitchPath('/team/BUF', 'pwhl')).toBe('/leagues/teams');
    expect(getLeagueSwitchPath('/team/NY', 'nhl')).toBe('/leagues/teams');
    expect(getLeagueSwitchPath('/team/TOR', 'nhl')).toBeNull();
  });
});
