import { beforeEach, describe, expect, it, vi } from 'vitest';

import { del, get, post, put } from '@/test/fixtures/apiClient';

vi.mock('@/lib/apiClient', () => import('@/test/fixtures/apiClient'));

import {
  clearPrimaryTeam,
  dismissTrimNotice,
  fetchAfterActionReports,
  fetchFavorites,
  markAfterActionReportRead,
  markAllAfterActionReportsRead,
  setPrimaryTeam,
} from '@/features/after-action-reports/api/afterActionReportsApi';

const signedIn = { headers: { Authorization: 'Bearer token-1' } };

describe('After Action Report inbox API', () => {
  beforeEach(() => {
    get.mockReset();
    post.mockReset();
  });

  it('reads the inbox and marks one or every report read with the session token', async () => {
    const inbox = { reports: [], unreadCount: 0 };
    get.mockResolvedValue(inbox);
    post.mockResolvedValue(inbox);

    expect(await fetchAfterActionReports('token-1')).toBe(inbox);
    await markAfterActionReportRead('token-1', 2026020151);
    expect(await markAllAfterActionReportsRead('token-1')).toBe(inbox);

    expect(get).toHaveBeenCalledWith(
      '/api/after-action-reports',
      undefined,
      signedIn,
    );
    expect(post.mock.calls).toEqual([
      ['/api/after-action-reports/2026020151/read', undefined, signedIn],
      ['/api/after-action-reports/read-all', undefined, signedIn],
    ]);
  });
});

describe('favorites API primary flag', () => {
  const team = { since: '2026-10-29T00:00:00Z', pushMuted: false };

  beforeEach(() => {
    get.mockReset();
    put.mockReset();
    del.mockReset();
  });

  it('reads isPrimary true as primary, a non-boolean flag as false, and a missing flag as undefined', async () => {
    get.mockResolvedValue({
      favorites: [
        { ...team, triCode: 'TOR', isPrimary: true },
        { ...team, triCode: 'MTL' },
        { ...team, triCode: 'BOS', isPrimary: 'yes' },
      ],
    });

    const { favorites } = await fetchFavorites('token-1');

    expect(favorites.map((favorite) => favorite.isPrimary)).toEqual([
      true,
      undefined,
      false,
    ]);
  });

  it('sets and clears the primary team in its league and reads the returned favorites', async () => {
    const response = {
      favorites: [{ ...team, triCode: 'TOR', isPrimary: true }],
    };
    put.mockResolvedValue(response);
    del.mockResolvedValue(response);

    const afterSet = await setPrimaryTeam('token-1', 'TOR', 'nhl');
    await clearPrimaryTeam('token-1', 'TOR', 'nhl');
    await setPrimaryTeam('token-1', 'LAV', 'ahl');
    await clearPrimaryTeam('token-1', 'LAV', 'ahl');

    expect(afterSet[0]).toMatchObject({ triCode: 'TOR', isPrimary: true });
    expect(put.mock.calls).toEqual([
      ['/api/favorites/TOR/primary', undefined, signedIn],
      ['/api/favorites/LAV/primary?league=ahl', undefined, signedIn],
    ]);
    expect(del.mock.calls).toEqual([
      ['/api/favorites/TOR/primary', signedIn],
      ['/api/favorites/LAV/primary?league=ahl', signedIn],
    ]);
  });
});

describe('favorites API trim notices (HOME-HUB-05)', () => {
  const team = { since: '2026-10-29T00:00:00Z', pushMuted: false };
  const notice = {
    league: 'ahl',
    kept: ['LAV', 'TOR', 'BEL'],
    removed: ['HER'],
    trimmedAt: '2026-12-16T12:00:00.000Z',
  };

  beforeEach(() => {
    get.mockReset();
    del.mockReset();
  });

  it('reads trimNotices with the favorites, and none when the API leaves them out', async () => {
    get.mockResolvedValueOnce({
      favorites: [{ ...team, triCode: 'TOR' }],
      trimNotices: [notice],
    });
    get.mockResolvedValueOnce({ favorites: [{ ...team, triCode: 'TOR' }] });

    expect((await fetchFavorites('token-1')).trimNotices).toEqual([notice]);
    const older = await fetchFavorites('token-1');
    expect(older.trimNotices).toEqual([]);
    expect(older.favorites).toHaveLength(1);
  });

  it("dismisses a league's notice through the API and returns those left", async () => {
    del.mockResolvedValue({ trimNotices: [] });

    expect(await dismissTrimNotice('token-1', 'ahl')).toEqual([]);
    await dismissTrimNotice('token-1', 'nhl');

    expect(del.mock.calls).toEqual([
      ['/api/favorites/trim-notice?league=ahl', signedIn],
      ['/api/favorites/trim-notice', signedIn],
    ]);
  });
});
