import { describe, expect, it } from 'vitest';
import {
  NO_RETRY,
  isTransientError,
  retryDelayMs,
  shouldRetryRead,
} from '@/lib/retryPolicy';

const policy = {
  retryDelaysMs: [1_000, 2_000, 4_000],
  retryableStatuses: [502, 503],
};

/** An error carrying an HTTP status, like ApiError. */
function statusError(status: number) {
  return Object.assign(new Error(`status ${status}`), { status });
}

describe('retryPolicy', () => {
  it('treats status-less failures and listed statuses as transient, others not', () => {
    expect(isTransientError(policy, new TypeError('Failed to fetch'))).toBe(
      true,
    );
    expect(isTransientError(policy, statusError(503))).toBe(true);
    expect(isTransientError(policy, statusError(404))).toBe(false);
  });

  it('retries transient failures until the delays run out, never 4xx or NO_RETRY', () => {
    const gateway = statusError(502);
    expect(
      [0, 1, 2, 3].map((i) => shouldRetryRead(policy, i, gateway)),
    ).toEqual([true, true, true, false]);
    expect(shouldRetryRead(policy, 0, statusError(404))).toBe(false);
    expect(shouldRetryRead(NO_RETRY, 0, gateway)).toBe(false);
  });

  it('waits the delay for each retry index, holding the last one', () => {
    expect([0, 1, 2, 3].map((i) => retryDelayMs(policy, i))).toEqual([
      1_000, 2_000, 4_000, 4_000,
    ]);
    expect(retryDelayMs(NO_RETRY, 0)).toBe(0);
  });
});
