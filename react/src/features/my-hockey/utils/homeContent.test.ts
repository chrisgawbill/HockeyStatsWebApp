import { describe, expect, it } from 'vitest';
import { chooseHomeContent } from '@/features/my-hockey/utils/homeContent';

const signedIn = {
  isRestoring: false,
  isSignedIn: true,
  hasLoadedFavorites: true,
  favoriteCount: 2,
};

describe('chooseHomeContent', () => {
  it('shows the favorites when the fan has any', () => {
    expect(chooseHomeContent(signedIn)).toBe('favorites');
  });

  it('invites a signed-out visitor to sign in', () => {
    expect(
      chooseHomeContent({ ...signedIn, isSignedIn: false, favoriteCount: 0 }),
    ).toBe('signedOut');
  });

  it('invites a signed-in fan with no favorites to pick some', () => {
    expect(chooseHomeContent({ ...signedIn, favoriteCount: 0 })).toBe(
      'noFavorites',
    );
  });

  it('waits while a saved session is checked or the favorites load, so no invitation flashes', () => {
    expect(chooseHomeContent({ ...signedIn, isRestoring: true })).toBe(
      'waiting',
    );
    expect(
      chooseHomeContent({
        ...signedIn,
        hasLoadedFavorites: false,
        favoriteCount: 0,
      }),
    ).toBe('waiting');
  });

  it('shows favorites already loaded while the other list still loads', () => {
    expect(chooseHomeContent({ ...signedIn, hasLoadedFavorites: false })).toBe(
      'favorites',
    );
  });
});
