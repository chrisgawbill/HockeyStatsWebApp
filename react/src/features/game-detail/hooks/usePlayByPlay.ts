import { useQuery } from '@tanstack/react-query';
import { ApiError } from '@/lib/apiClient';
import { queryLoadState, type QueryLoadState } from '@/lib/queryLoadState';
import { gameDetailQueries } from '@/features/game-detail/api/gameDetailQueries';
import { GameDetailStatus } from '@/features/game-detail/types/gameDetail';

/**
 * `unavailable` means the API answered 404: the route is not deployed yet or
 * the game is unknown, and the page hides the shot views entirely.
 */
export type PlayByPlayState = 'loading' | 'ready' | 'unavailable' | 'error';

/** The shot views' state from the query's load state and error. */
function readPlayByPlayState(
  { isLoading, hasLoadError }: QueryLoadState,
  error: unknown,
): PlayByPlayState {
  if (isLoading) return 'loading';
  if (!hasLoadError) return 'ready';
  const isMissing = error instanceof ApiError && error.status === 404;
  return isMissing ? 'unavailable' : 'error';
}

/**
 * Loads a started game's shot events. While the game is live Query refreshes
 * them on the game page's polling rate; a failed refresh keeps the last
 * events. Nothing is fetched for a game that has not started.
 */
export function usePlayByPlay(
  gameId: string | undefined,
  status: GameDetailStatus,
) {
  const playByPlayQuery = useQuery({
    ...gameDetailQueries.playByPlay(Number(gameId), status),
    enabled: Boolean(gameId) && status !== 'preview',
  });

  return {
    playByPlay: playByPlayQuery.data ?? null,
    state: readPlayByPlayState(
      queryLoadState(playByPlayQuery),
      playByPlayQuery.error,
    ),
    retry: () => {
      playByPlayQuery.refetch();
    },
  };
}
