import { describe, expect, it } from 'vitest';
import { createAppQueryClient } from '@/app/queryClient';
import { ApiError } from '@/lib/apiClient';
import { QUERY_STALE_TIME_MS } from '@/config/queryDefaults';

type Retry = (failureCount: number, error: unknown) => boolean;
type RetryDelay = (attemptIndex: number) => number;

describe('app QueryClient defaults', () => {
  const defaults = createAppQueryClient().getDefaultOptions().queries!;
  const retry = defaults.retry as Retry;
  const retryDelay = defaults.retryDelay as RetryDelay;

  it('retries transient failures at most 3 times, never a 4xx', () => {
    const gateway = new ApiError(503, 'Unavailable');
    expect([0, 1, 2, 3].map((count) => retry(count, gateway))).toEqual([
      true,
      true,
      true,
      false,
    ]);
    expect(retry(0, new TypeError('Failed to fetch'))).toBe(true);
    expect(retry(0, new ApiError(408, 'Timeout'))).toBe(true);
    expect(retry(0, new ApiError(404, 'Not Found'))).toBe(false);
    expect(retry(0, new ApiError(401, 'Unauthorized'))).toBe(false);
  });

  it('waits 1s, 2s and 4s between retries', () => {
    expect([0, 1, 2].map(retryDelay)).toEqual([1_000, 2_000, 4_000]);
  });

  it('refreshes stale data on focus and reconnect', () => {
    expect(defaults).toMatchObject({
      staleTime: QUERY_STALE_TIME_MS,
      refetchOnWindowFocus: true,
      refetchOnReconnect: true,
    });
  });
});
