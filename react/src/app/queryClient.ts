import { QueryClient } from '@tanstack/react-query';
import {
  QUERY_STALE_TIME_MS,
  READ_RETRY_POLICY,
  REFETCH_ON_RECONNECT,
  REFETCH_ON_WINDOW_FOCUS,
} from '@/config/queryDefaults';
import { retryDelayMs, shouldRetryRead } from '@/lib/retryPolicy';

/**
 * Builds a QueryClient with the app's shared defaults from
 * `config/queryDefaults.ts`. Queries retry transient failures with the read
 * budget (the same rule `getWithRetry` uses), so `apiClient.get()` makes one
 * attempt and no read is retried twice. Mutations keep Query's default of no
 * retries.
 */
export function createAppQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: QUERY_STALE_TIME_MS,
        refetchOnWindowFocus: REFETCH_ON_WINDOW_FOCUS,
        refetchOnReconnect: REFETCH_ON_RECONNECT,
        retry: (failureCount, error) =>
          shouldRetryRead(READ_RETRY_POLICY, failureCount, error),
        retryDelay: (attemptIndex) =>
          retryDelayMs(READ_RETRY_POLICY, attemptIndex),
      },
    },
  });
}

/** The app's one QueryClient, provided at the root in `app/index.tsx`. */
export const queryClient = createAppQueryClient();
