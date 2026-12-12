import { beforeEach, describe, expect, it, vi } from 'vitest';

import { del, get, post, put } from '@/test/fixtures/apiClient';

vi.mock('@/lib/apiClient', () => import('@/test/fixtures/apiClient'));

import {
  clearPrimaryTeam,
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

    const favorites = await fetchFavorites('token-1');

    expect(favorites.map((favorite) => favorite.isPrimary)).toEqual([
      true,
      undefined,
      false,
    ]);
  });

  it('sets and clears the primary team and reads the returned favorites', async () => {
    const response = {
      favorites: [{ ...team, triCode: 'TOR', isPrimary: true }],
    };
    put.mockResolvedValue(response);
    del.mockResolvedValue(response);

    const afterSet = await setPrimaryTeam('token-1', 'TOR');
    await clearPrimaryTeam('token-1', 'TOR');

    expect(afterSet[0]).toMatchObject({ triCode: 'TOR', isPrimary: true });
    expect(put).toHaveBeenCalledWith(
      '/api/favorites/TOR/primary',
      undefined,
      signedIn,
    );
    expect(del).toHaveBeenCalledWith('/api/favorites/TOR/primary', signedIn);
  });
});
