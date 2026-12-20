/**
 * Shared server-data settings: the defaults of the app's one QueryClient
 * (`app/queryClient.ts`) and the read retry budget every GET follows, whether
 * Query retries it or, for the few reads Query does not run (the session
 * and stats-version checks, the board game's streak sync), `getWithRetry` in
 * `lib/apiClient` does.
 */

/**
 * The wait before each retry of a failed read; one retry per entry. The
 * deployed API sleeps when idle and takes up to about a minute to wake: three
 * retries with the 15s per-attempt timeout in `lib/apiClient` give it roughly
 * 70s before the user sees an error.
 */
export const READ_RETRY_DELAYS_MS: readonly number[] = [1_000, 2_000, 4_000];

/**
 * HTTP statuses that signal a waking or overloaded API, so a read is retried.
 * Network failures and timeouts carry no status and are always retried; any
 * other status (a 404, a 401) fails at once.
 */
export const RETRYABLE_READ_STATUSES: readonly number[] = [
  408, 429, 500, 502, 503, 504,
];

/** The read retry budget, in the shape `lib/apiClient`'s retry helpers take. */
export const READ_RETRY_POLICY = {
  retryDelaysMs: READ_RETRY_DELAYS_MS,
  retryableStatuses: RETRYABLE_READ_STATUSES,
};

/**
 * How long fetched data counts as fresh. Within a minute a remount or a
 * return to the tab reuses the cache instead of asking again, so switching
 * pages or tabs does not hammer the API; after it, focus and reconnect bring
 * the data up to date. Final scores and stats changes arrive sooner through
 * the stats-version invalidation in `app/`, and live games poll on their own
 * interval.
 */
export const QUERY_STALE_TIME_MS = 60 * 1000;

/** Returning to the tab refreshes stale data. */
export const REFETCH_ON_WINDOW_FOCUS = true;

/** Coming back online refreshes stale data. */
export const REFETCH_ON_RECONNECT = true;

/**
 * Query `meta` flag for data that never changes once fetched (a finished
 * game's boxscore): the stats-version invalidation in `app/` skips queries
 * that set it, so a final score elsewhere does not refetch them.
 */
export const SKIP_STATS_INVALIDATION = 'skipStatsInvalidation';

/**
 * Query `meta` flag for the signed-in user's own data (favorites, reports,
 * push settings). Such a query's key holds the session token, and `app/`
 * removes every flagged query of another session when the user signs out or
 * changes, so no user data stays in the cache.
 */
export const USER_DATA = 'userData';
