import { beforeEach, describe, expect, it, vi } from 'vitest';

import { getWithRetry, post, put } from '@/test/fixtures/apiClient';
import { READ_RETRY_POLICY } from '@/config/queryDefaults';

vi.mock('@/lib/apiClient', () => import('@/test/fixtures/apiClient'));

import {
  fetchWeeklyReport,
  fetchWeeklyReportPush,
  fetchWeeklyReports,
  markWeeklyReportRead,
  setWeeklyReportPush,
} from '@/features/favorite-players/api/favoritePlayersApi';

const signedIn = { headers: { Authorization: 'Bearer token-1' } };

describe('Weekly Player Report API', () => {
  beforeEach(() => {
    getWithRetry.mockReset();
    post.mockReset();
    put.mockReset();
  });

  it('reads the inbox and one report, and marks a report read', async () => {
    const inbox = { reports: [], unreadCount: 0 };
    const report = { weekStart: '2026-10-19' };
    getWithRetry.mockResolvedValueOnce(inbox).mockResolvedValueOnce(report);

    expect(await fetchWeeklyReports('token-1')).toBe(inbox);
    expect(await fetchWeeklyReport('token-1', '2026-10-19')).toBe(report);
    await markWeeklyReportRead('token-1', '2026-10-19');

    expect(getWithRetry.mock.calls).toEqual([
      [READ_RETRY_POLICY, '/api/weekly-player-reports', undefined, signedIn],
      [
        READ_RETRY_POLICY,
        '/api/weekly-player-reports/2026-10-19',
        undefined,
        signedIn,
      ],
    ]);
    expect(post).toHaveBeenCalledWith(
      '/api/weekly-player-reports/2026-10-19/read',
      undefined,
      signedIn,
    );
  });

  it('reads and sets the weekly push switch as a plain boolean', async () => {
    getWithRetry.mockResolvedValue({ enabled: false });
    put.mockResolvedValue({ enabled: true });

    expect(await fetchWeeklyReportPush('token-1')).toBe(false);
    expect(await setWeeklyReportPush('token-1', true)).toBe(true);

    expect(getWithRetry).toHaveBeenCalledWith(
      READ_RETRY_POLICY,
      '/api/push/weekly-report',
      undefined,
      signedIn,
    );
    expect(put).toHaveBeenCalledWith(
      '/api/push/weekly-report',
      { enabled: true },
      signedIn,
    );
  });
});
