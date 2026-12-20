import { describe, expect, it } from 'vitest';
import { SKIP_STATS_INVALIDATION, USER_DATA } from '@/config/queryDefaults';
import { afterActionReportsQueries } from '@/features/after-action-reports/api/afterActionReportsQueries';

describe('afterActionReportsQueries', () => {
  it('ARCH-11 polls the inbox every 5 minutes and keeps the stats refresh', () => {
    const inbox = afterActionReportsQueries.inbox('token-1');
    expect(inbox.queryKey).toContain('token-1');
    expect(inbox.meta?.[USER_DATA]).toBe(true);
    expect(inbox.refetchInterval).toBe(5 * 60 * 1000);
    expect(inbox.meta?.[SKIP_STATS_INVALIDATION]).toBe(undefined);
  });

  it('ARCH-11 keys the account switch on the session; the push config is shared', () => {
    const accountPush = afterActionReportsQueries.accountPush('token-1');
    expect(accountPush.queryKey).toContain('token-1');
    expect(accountPush.meta?.[USER_DATA]).toBe(true);
    expect(accountPush.meta?.[SKIP_STATS_INVALIDATION]).toBe(true);
    const config = afterActionReportsQueries.pushConfig();
    expect(config.meta?.[USER_DATA]).toBe(undefined);
    expect(config.staleTime).toBe('static');
  });
});
