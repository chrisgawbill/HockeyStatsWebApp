import { describe, expect, it, vi } from 'vitest';
import { QueryClient } from '@tanstack/react-query';
import { SKIP_STATS_INVALIDATION } from '@/config/queryDefaults';
import {
  GetCacheReport,
  GetHealth,
} from '@/features/diagnostics/api/diagnosticsApi';
import { diagnosticsQueries } from '@/features/diagnostics/api/diagnosticsQueries';

vi.mock('@/features/diagnostics/api/diagnosticsApi', () => ({
  GetHealth: vi.fn(async () => ({ status: 'ok' })),
  GetCacheReport: vi.fn(async () => ({ total: 3 })),
}));

describe('diagnosticsQueries', () => {
  it('fetches both reports with the passphrase', async () => {
    const report = await new QueryClient().fetchQuery(
      diagnosticsQueries.report('secret'),
    );

    expect(GetHealth).toHaveBeenCalledWith('secret');
    expect(GetCacheReport).toHaveBeenCalledWith('secret');
    expect(report).toEqual({
      health: { status: 'ok' },
      cacheReport: { total: 3 },
    });
  });

  it('is a snapshot: never refetched on focus, reconnect or a stats change', () => {
    expect(diagnosticsQueries.report('secret')).toMatchObject({
      queryKey: ['diagnostics', 'report', 'secret'],
      meta: { [SKIP_STATS_INVALIDATION]: true },
      staleTime: Infinity,
      refetchOnWindowFocus: false,
      refetchOnReconnect: false,
    });
  });
});
