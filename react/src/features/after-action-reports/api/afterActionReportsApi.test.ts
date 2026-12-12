import { beforeEach, describe, expect, it, vi } from 'vitest';

import { get, post } from '@/test/fixtures/apiClient';

vi.mock('@/lib/apiClient', () => import('@/test/fixtures/apiClient'));

import {
  fetchAfterActionReports,
  fetchFavorites,
  markAfterActionReportRead,
  markAllAfterActionReportsRead,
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
  beforeEach(() => {
    get.mockReset();
  });

  it('reads isPrimary true as primary and a missing or non-boolean flag as false', async () => {
    const team = { since: '2026-10-29T00:00:00Z', pushMuted: false };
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
      false,
      false,
    ]);
  });
});
