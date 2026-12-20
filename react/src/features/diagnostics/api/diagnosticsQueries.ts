import { queryOptions } from '@tanstack/react-query';
import { SKIP_STATS_INVALIDATION } from '@/config/queryDefaults';
import {
  CacheReportDto,
  GetCacheReport,
  GetHealth,
  HealthDataDto,
} from '@/features/diagnostics/api/diagnosticsApi';

/** The health and cache reports the diagnostics page shows. */
export interface DiagnosticsReport {
  health: HealthDataDto;
  cacheReport: CacheReportDto;
}

/** Query keys for diagnostics; components never build these. */
export const diagnosticsKeys = {
  all: ['diagnostics'] as const,
  report: (passphrase: string) =>
    [...diagnosticsKeys.all, 'report', passphrase] as const,
};

/** Fetches the health and cache reports, both authorized by the passphrase. */
async function fetchDiagnosticsReport(
  passphrase: string,
): Promise<DiagnosticsReport> {
  const [health, cacheReport] = await Promise.all([
    GetHealth(passphrase),
    GetCacheReport(passphrase),
  ]);
  return { health, cacheReport };
}

/** Query options for diagnostics, read by hooks through `useQuery`. */
export const diagnosticsQueries = {
  /**
   * The passphrase-gated reports, a snapshot fetched on unlock and on the
   * page's Refresh only: never refetched on focus, reconnect or a stats
   * change.
   */
  report: (passphrase: string) =>
    queryOptions({
      queryKey: diagnosticsKeys.report(passphrase),
      queryFn: () => fetchDiagnosticsReport(passphrase),
      meta: { [SKIP_STATS_INVALIDATION]: true },
      staleTime: Infinity,
      refetchOnWindowFocus: false,
      refetchOnReconnect: false,
    }),
};
