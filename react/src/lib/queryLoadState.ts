/** The parts of a TanStack Query result that decide a section's load display. */
export interface QueryStatusFlags {
  isPending: boolean;
  isLoadingError: boolean;
  isFetching: boolean;
}

/** What a section shows for a query: its loading state or its error state. */
export interface QueryLoadState {
  isLoading: boolean;
  hasLoadError: boolean;
}

/**
 * Reads a query's flags as the section's loading and error state. Only a
 * load with nothing to show is an error, so a failed background refresh keeps
 * the data on screen. While a failed load runs again (Try again, or a return
 * to the tab) the section shows its loading state, not the old error, for as
 * long as the retries take.
 */
export function queryLoadState(query: QueryStatusFlags): QueryLoadState {
  const isLoadingAgain = query.isLoadingError && query.isFetching;
  return {
    isLoading: query.isPending || isLoadingAgain,
    hasLoadError: query.isLoadingError && !query.isFetching,
  };
}
