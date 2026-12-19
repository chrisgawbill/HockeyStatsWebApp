import { beforeEach, describe, expect, it, vi } from 'vitest';

import { getWithRetry, post } from '@/test/fixtures/apiClient';
import { READ_RETRY_POLICY } from '@/config/queryDefaults';

vi.mock('@/lib/apiClient', () => import('@/test/fixtures/apiClient'));

import {
  fetchAfterActionReports,
  markAfterActionReportRead,
  markAllAfterActionReportsRead,
} from '@/features/after-action-reports/api/afterActionReportsApi';

const signedIn = { headers: { Authorization: 'Bearer token-1' } };

describe('After Action Report inbox API', () => {
  beforeEach(() => {
    getWithRetry.mockReset();
    post.mockReset();
  });

  it('reads the inbox and marks one or every report read with the session token', async () => {
    const inbox = { reports: [], unreadCount: 0 };
    getWithRetry.mockResolvedValue(inbox);
    post.mockResolvedValue(inbox);

    expect(await fetchAfterActionReports('token-1')).toBe(inbox);
    await markAfterActionReportRead('token-1', 2026020151);
    expect(await markAllAfterActionReportsRead('token-1')).toBe(inbox);

    expect(getWithRetry).toHaveBeenCalledWith(
      READ_RETRY_POLICY,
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
