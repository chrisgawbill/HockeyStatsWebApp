import { FormEvent, useEffect, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';

import {
  diagnosticsKeys,
  diagnosticsQueries,
} from '@/features/diagnostics/api/diagnosticsQueries';

const SESSION_KEY = 'diagnostics-key';

/** True when a failed diagnostics request was rejected as unauthorized. */
function isUnauthorizedError(error: unknown): boolean {
  return (
    (error as { response?: { status?: number } } | null)?.response?.status ===
    401
  );
}

/**
 * Remembers the passphrase in sessionStorage once the reports load with it,
 * so a refresh within the tab session keeps the user unlocked, and forgets it
 * when they fail.
 */
function useRememberPassphrase(
  unlockedKey: string | null,
  status: 'pending' | 'error' | 'success',
) {
  useEffect(() => {
    if (!unlockedKey) return;
    if (status === 'success') sessionStorage.setItem(SESSION_KEY, unlockedKey);
    if (status === 'error') sessionStorage.removeItem(SESSION_KEY);
  }, [unlockedKey, status]);
}

/**
 * Passphrase-gated diagnostics session. `loadDiagnostics` reads the health
 * and cache reports with a passphrase through Query (see
 * `api/diagnosticsQueries.ts`); a stored passphrase from this tab session is
 * reused on mount. `handleSubmit` unlocks from the form; `handleLock` forgets
 * the passphrase and the reports.
 */
export function useDiagnostics() {
  const queryClient = useQueryClient();
  const [passphrase, setPassphrase] = useState(
    () => sessionStorage.getItem(SESSION_KEY) ?? '',
  );
  const [unlockedKey, setUnlockedKey] = useState<string | null>(() =>
    sessionStorage.getItem(SESSION_KEY),
  );
  const reportQuery = useQuery({
    ...diagnosticsQueries.report(unlockedKey ?? ''),
    enabled: unlockedKey !== null,
  });
  useRememberPassphrase(unlockedKey, reportQuery.status);

  const hasFailed = reportQuery.isError && !reportQuery.isFetching;
  const isUnauthorized = hasFailed && isUnauthorizedError(reportQuery.error);

  /** Loads the reports with `key`, again if it is the one already unlocked. */
  const loadDiagnostics = (key: string) => {
    if (key === unlockedKey) reportQuery.refetch();
    else setUnlockedKey(key);
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const key = passphrase.trim();
    if (!key) return;
    loadDiagnostics(key);
  };

  const handleLock = () => {
    sessionStorage.removeItem(SESSION_KEY);
    queryClient.removeQueries({ queryKey: diagnosticsKeys.all });
    setUnlockedKey(null);
    setPassphrase('');
  };

  return {
    passphrase,
    setPassphrase,
    health: reportQuery.data?.health ?? null,
    cacheReport: reportQuery.data?.cacheReport ?? null,
    authed: reportQuery.isSuccess,
    loading: reportQuery.isFetching,
    authError: isUnauthorized,
    fetchError: hasFailed && !isUnauthorized,
    loadDiagnostics,
    handleSubmit,
    handleLock,
  };
}
