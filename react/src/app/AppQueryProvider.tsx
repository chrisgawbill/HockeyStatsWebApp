import { lazy, ReactNode, Suspense, useEffect } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { subscribeToStatsChanges } from '@/hooks/statsVersion';
import { SKIP_STATS_INVALIDATION } from '@/config/queryDefaults';

/**
 * React Query Devtools, loaded only in development: the guard folds to
 * `null` in a production build, so the devtools never ship.
 */
const QueryDevtools = import.meta.env.DEV
  ? lazy(() =>
      import('@tanstack/react-query-devtools').then((devtools) => ({
        default: devtools.ReactQueryDevtools,
      })),
    )
  : null;

/**
 * Marks queries stale when the API's stored stats change, so the ones on
 * screen refetch quietly. Every query, not one feature's keys (the stats
 * version is the API's one "stored data changed" signal, and features join as
 * they move to Query; until then they keep their own listeners), except those
 * whose `meta` sets SKIP_STATS_INVALIDATION. Returns the unsubscribe function.
 */
export function invalidateQueriesOnStatsChange(
  client: QueryClient,
): () => void {
  return subscribeToStatsChanges(() => {
    client.invalidateQueries({
      predicate: (query) => !query.meta?.[SKIP_STATS_INVALIDATION],
    });
  });
}

/**
 * Provides `client` to the tree, wires the stats-version invalidation once,
 * and mounts the devtools in development.
 */
export default function AppQueryProvider({
  client,
  children,
}: {
  client: QueryClient;
  children: ReactNode;
}) {
  useEffect(() => invalidateQueriesOnStatsChange(client), [client]);

  return (
    <QueryClientProvider client={client}>
      {children}
      {QueryDevtools && (
        <Suspense fallback={null}>
          <QueryDevtools />
        </Suspense>
      )}
    </QueryClientProvider>
  );
}
