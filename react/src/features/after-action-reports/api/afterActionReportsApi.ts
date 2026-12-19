import { getWithRetry, post } from '@/lib/apiClient';
import { READ_RETRY_POLICY } from '@/config/queryDefaults';
import { authHeader } from '@/lib/auth/authApi';
import type { AfterActionReportInbox } from '@/features/after-action-reports/types/afterActionReport';

/** After Action Report inbox, newest first. */
export function fetchAfterActionReports(
  token: string,
): Promise<AfterActionReportInbox> {
  return getWithRetry<AfterActionReportInbox>(
    READ_RETRY_POLICY,
    '/api/after-action-reports',
    undefined,
    authHeader(token),
  );
}

export async function markAfterActionReportRead(
  token: string,
  gameId: number,
): Promise<void> {
  await post<unknown>(
    `/api/after-action-reports/${gameId}/read`,
    undefined,
    authHeader(token),
  );
}

export function markAllAfterActionReportsRead(
  token: string,
): Promise<AfterActionReportInbox> {
  return post<AfterActionReportInbox>(
    '/api/after-action-reports/read-all',
    undefined,
    authHeader(token),
  );
}
