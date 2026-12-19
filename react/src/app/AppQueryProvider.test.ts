import { describe, expect, it, vi } from 'vitest';
import { QueryClient } from '@tanstack/react-query';
import { SKIP_STATS_INVALIDATION } from '@/config/queryDefaults';
import { invalidateQueriesOnStatsChange } from '@/app/AppQueryProvider';

const statsListeners: Array<() => void> = [];
vi.mock('@/hooks/statsVersion', () => ({
  subscribeToStatsChanges: (listener: () => void) => {
    statsListeners.push(listener);
    return () => undefined;
  },
}));

describe('invalidateQueriesOnStatsChange', () => {
  it('ARCH-08 marks queries stale on a stats change, except those that opt out', () => {
    const client = new QueryClient();
    client.setQueryData(['schedule', 'season'], []);
    client
      .getQueryCache()
      .build(client, {
        queryKey: ['schedule', 'pastGame'],
        meta: { [SKIP_STATS_INVALIDATION]: true },
      })
      .setData(null);

    invalidateQueriesOnStatsChange(client);
    statsListeners.forEach((listener) => listener());

    const cache = client.getQueryCache();
    expect(
      cache.find({ queryKey: ['schedule', 'season'] })?.state.isInvalidated,
    ).toBe(true);
    expect(
      cache.find({ queryKey: ['schedule', 'pastGame'] })?.state.isInvalidated,
    ).toBe(false);
  });
});
