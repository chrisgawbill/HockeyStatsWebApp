import { describe, expect, it } from 'vitest';
import type { FavoriteTeam } from '@/domain/favoriteTeam';
import {
  supportsPrimaryTeam,
  withPrimaryTeam,
} from '@/features/favorite-teams/utils/favoriteTeamUpdates';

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
    isPrimary: false,
    ...overrides,
  };
}

function listPrimaryCodes(favorites: FavoriteTeam[]): string[] {
  return favorites
    .filter((team) => team.isPrimary)
    .map((team) => `${team.league}-${team.triCode}`);
}

describe('supportsPrimaryTeam', () => {
  it('is true once the API reports the flag and false while it predates it', () => {
    expect(supportsPrimaryTeam([favorite('TOR')])).toBe(true);
    expect(
      supportsPrimaryTeam([favorite('TOR', { isPrimary: undefined })]),
    ).toBe(false);
    expect(supportsPrimaryTeam([])).toBe(false);
  });
});

describe('withPrimaryTeam', () => {
  it("HOME-HUB-05: makes the chosen team its league's only primary and leaves other leagues' primaries", () => {
    const favorites = [
      favorite('TOR', { isPrimary: true }),
      favorite('MTL'),
      favorite('LAV', { league: 'ahl', isPrimary: true }),
      favorite('MTL', { league: 'ahl' }),
    ];

    expect(
      listPrimaryCodes(withPrimaryTeam(favorites, 'nhl', 'MTL', true)),
    ).toEqual(['nhl-MTL', 'ahl-LAV']);
    expect(
      listPrimaryCodes(withPrimaryTeam(favorites, 'ahl', 'MTL', true)),
    ).toEqual(['nhl-TOR', 'ahl-MTL']);
    expect(listPrimaryCodes(favorites)).toEqual(['nhl-TOR', 'ahl-LAV']);
  });

  it('clears only the chosen team', () => {
    const favorites = [
      favorite('TOR', { isPrimary: true }),
      favorite('TOR', { league: 'ahl', isPrimary: true }),
      favorite('MTL'),
    ];

    expect(
      listPrimaryCodes(withPrimaryTeam(favorites, 'nhl', 'TOR', false)),
    ).toEqual(['ahl-TOR']);
  });
});
