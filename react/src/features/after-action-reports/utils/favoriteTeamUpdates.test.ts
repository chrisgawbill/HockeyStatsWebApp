import { afterEach, describe, expect, it, vi } from 'vitest';
import type { FavoriteTeam } from '@/features/after-action-reports/types/afterActionReport';
import {
  saveFavoritesWithRollback,
  supportsPrimaryTeam,
  withPrimaryTeam,
} from '@/features/after-action-reports/utils/favoriteTeamUpdates';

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
  it('makes the chosen NHL team the only primary one', () => {
    const favorites = [
      favorite('TOR', { isPrimary: true }),
      favorite('MTL'),
      favorite('MTL', { league: 'ahl' }),
    ];

    const updated = withPrimaryTeam(favorites, 'MTL', true);

    expect(listPrimaryCodes(updated)).toEqual(['nhl-MTL']);
    expect(listPrimaryCodes(favorites)).toEqual(['nhl-TOR']);
  });

  it('clears only the chosen team', () => {
    const favorites = [favorite('TOR', { isPrimary: true }), favorite('MTL')];

    expect(listPrimaryCodes(withPrimaryTeam(favorites, 'TOR', false))).toEqual(
      [],
    );
  });
});

describe('saveFavoritesWithRollback', () => {
  afterEach(() => vi.restoreAllMocks());

  const previousFavorites = [favorite('TOR', { isPrimary: true })];
  const optimisticFavorites = [favorite('TOR', { isPrimary: false })];

  it('shows the optimistic favorites at once, then the saved ones', async () => {
    const savedFavorites = [
      favorite('TOR'),
      favorite('MTL', { isPrimary: true }),
    ];
    const shown: FavoriteTeam[][] = [];

    await saveFavoritesWithRollback({
      previousFavorites,
      optimisticFavorites,
      save: async () => {
        expect(shown).toEqual([optimisticFavorites]);
        return savedFavorites;
      },
      showFavorites: (favorites) => shown.push(favorites),
      failureDescription: 'update primary team',
    });

    expect(shown).toEqual([optimisticFavorites, savedFavorites]);
  });

  it('restores the previous favorites and rejects when the save fails', async () => {
    const consoleError = vi
      .spyOn(console, 'error')
      .mockImplementation(() => {});
    const saveError = new Error('offline');
    const shown: FavoriteTeam[][] = [];

    await expect(
      saveFavoritesWithRollback({
        previousFavorites,
        optimisticFavorites,
        save: () => Promise.reject(saveError),
        showFavorites: (favorites) => shown.push(favorites),
        failureDescription: 'update primary team',
      }),
    ).rejects.toBe(saveError);

    expect(shown).toEqual([optimisticFavorites, previousFavorites]);
    expect(consoleError).toHaveBeenCalledWith(
      'Failed to update primary team:',
      saveError,
    );
  });
});
