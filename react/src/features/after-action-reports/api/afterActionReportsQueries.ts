import { queryOptions } from '@tanstack/react-query';
import { SKIP_STATS_INVALIDATION, USER_DATA } from '@/config/queryDefaults';
import { fetchAfterActionReports } from '@/features/after-action-reports/api/afterActionReportsApi';
import {
  fetchAccountPush,
  fetchPushConfig,
} from '@/features/after-action-reports/api/pushApi';

/** Background refresh of the inbox while a tab is open and visible. */
const INBOX_POLL_INTERVAL_MS = 5 * 60 * 1000;

/** Query keys for reports and push; components never build these. */
export const afterActionReportsKeys = {
  all: ['afterActionReports'] as const,
  inbox: (token: string) =>
    [...afterActionReportsKeys.all, 'inbox', token] as const,
  pushConfig: () => [...afterActionReportsKeys.all, 'pushConfig'] as const,
  accountPush: (token: string) =>
    [...afterActionReportsKeys.all, 'accountPush', token] as const,
};

/** Query options for reports and push, read by hooks through `useQuery`. */
export const afterActionReportsQueries = {
  /**
   * The After Action Report inbox. It polls every 5 minutes while the tab is
   * visible (hidden tabs do not poll), on top of the shared focus refresh, and
   * refreshes when the stats change because a finished game brings a report.
   */
  inbox: (token: string) =>
    queryOptions({
      queryKey: afterActionReportsKeys.inbox(token),
      queryFn: () => fetchAfterActionReports(token),
      meta: { [USER_DATA]: true },
      refetchInterval: INBOX_POLL_INTERVAL_MS,
    }),
  /**
   * Whether the API has Web Push and its public key. Server configuration
   * that changes only with a deploy, so it is fetched once per page load.
   */
  pushConfig: () =>
    queryOptions({
      queryKey: afterActionReportsKeys.pushConfig(),
      queryFn: fetchPushConfig,
      staleTime: 'static',
      meta: { [SKIP_STATS_INVALIDATION]: true },
    }),
  /** The account-wide notifications switch; a stats change leaves it alone. */
  accountPush: (token: string) =>
    queryOptions({
      queryKey: afterActionReportsKeys.accountPush(token),
      queryFn: () => fetchAccountPush(token),
      meta: { [USER_DATA]: true, [SKIP_STATS_INVALIDATION]: true },
    }),
};
