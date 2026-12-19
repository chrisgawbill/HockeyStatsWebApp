/**
 * The one retry decision for reads, shared by the QueryClient defaults
 * (`retry`, `retryDelay`) and `getWithRetry` in `lib/apiClient`. The policy's
 * numbers are passed in (from `config/queryDefaults.ts`), so this file holds
 * the rule and no budget of its own.
 */

/** How a read retries: the wait before each retry and the statuses worth one. */
export interface RetryPolicy {
  /** One retry per entry, waiting that many milliseconds first. */
  retryDelaysMs: readonly number[];
  /** HTTP statuses that are retried; errors without a status always are. */
  retryableStatuses: readonly number[];
}

/** A policy that never retries: writes make a single attempt. */
export const NO_RETRY: RetryPolicy = {
  retryDelaysMs: [],
  retryableStatuses: [],
};

/** The HTTP status an error carries (an `ApiError`), or undefined when none. */
function errorStatus(error: unknown): number | undefined {
  if (typeof error !== 'object' || error === null || !('status' in error)) {
    return undefined;
  }
  return typeof error.status === 'number' ? error.status : undefined;
}

/**
 * True for a failure worth retrying: a network failure or timeout (no status)
 * or a status the policy lists as transient.
 */
export function isTransientError(policy: RetryPolicy, error: unknown): boolean {
  const status = errorStatus(error);
  return status === undefined || policy.retryableStatuses.includes(status);
}

/**
 * True when a read that has already been retried `retryIndex` times (0 after
 * the first failure) should try again: the budget is not spent and the
 * failure is transient. Matches Query's `retry(failureCount, error)`.
 */
export function shouldRetryRead(
  policy: RetryPolicy,
  retryIndex: number,
  error: unknown,
): boolean {
  return (
    retryIndex < policy.retryDelaysMs.length && isTransientError(policy, error)
  );
}

/**
 * The wait in milliseconds before retry number `retryIndex` (0-based).
 * Matches Query's `retryDelay(attemptIndex)`.
 */
export function retryDelayMs(policy: RetryPolicy, retryIndex: number): number {
  const delays = policy.retryDelaysMs;
  return delays[Math.min(retryIndex, delays.length - 1)] ?? 0;
}
