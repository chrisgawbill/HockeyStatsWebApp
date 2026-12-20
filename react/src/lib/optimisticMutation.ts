import {
  useMutation,
  useQueryClient,
  type MutationOptions,
  type QueryClient,
  type QueryKey,
} from '@tanstack/react-query';

/** What one optimistic write needs to know about the cached data it changes. */
export interface OptimisticMutationConfig<TData, TVariables, TResult> {
  /** The cached query the write changes. */
  queryKey: QueryKey;
  /** Sends the write. */
  save: (variables: TVariables) => Promise<TResult>;
  /** The data to show while the write is in flight. */
  showOptimistic: (current: TData, variables: TVariables) => TData;
  /**
   * The data to show once the write is saved, from what the API answered;
   * leave out when the answer carries nothing to show.
   */
  showSaved?: (current: TData, result: TResult) => TData;
  /** Ends "Failed to …" in the console, e.g. "update push mute". */
  failureDescription: string;
}

/** A cached-data snapshot taken before an optimistic write. */
interface OptimisticSnapshot<TData> {
  previous: TData | undefined;
}

/**
 * The one pattern every write of cached server data follows: the screen
 * updates at once (`onMutate`), the previous data comes back when the write
 * is refused (`onError`; the caller shows its existing message from the
 * rejected `mutateAsync`), the API's answer replaces the guess
 * (`onSuccess`), and the query refetches either way (`onSettled`).
 */
export function optimisticMutationOptions<TData, TVariables, TResult>(
  client: QueryClient,
  {
    queryKey,
    save,
    showOptimistic,
    showSaved,
    failureDescription,
  }: OptimisticMutationConfig<TData, TVariables, TResult>,
): MutationOptions<TResult, Error, TVariables, OptimisticSnapshot<TData>> {
  return {
    mutationFn: save,
    onMutate: async (variables) => {
      await client.cancelQueries({ queryKey });
      const previous = client.getQueryData<TData>(queryKey);
      if (previous !== undefined) {
        client.setQueryData<TData>(
          queryKey,
          showOptimistic(previous, variables),
        );
      }
      return { previous };
    },
    onError: (error, _variables, snapshot) => {
      console.error(`Failed to ${failureDescription}:`, error);
      if (snapshot?.previous !== undefined) {
        client.setQueryData<TData>(queryKey, snapshot.previous);
      }
    },
    onSuccess: (result) => {
      if (!showSaved) return;
      client.setQueryData<TData>(queryKey, (current) =>
        current === undefined ? current : showSaved(current, result),
      );
    },
    onSettled: () => client.invalidateQueries({ queryKey }),
  };
}

/** `useMutation` with `optimisticMutationOptions` on the app's QueryClient. */
export function useOptimisticMutation<TData, TVariables, TResult>(
  config: OptimisticMutationConfig<TData, TVariables, TResult>,
) {
  return useMutation(optimisticMutationOptions(useQueryClient(), config));
}
