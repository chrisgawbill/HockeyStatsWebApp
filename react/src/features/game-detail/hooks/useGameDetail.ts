import { useQuery } from '@tanstack/react-query';
import { gameDetailQueries } from '@/features/game-detail/api/gameDetailQueries';
import { mapGameStateToStatus } from '@/features/game-detail/utils/gameDetailHelper';
import { League } from '@/config/league';
import { queryLoadState } from '@/lib/queryLoadState';

/**
 * Loads one game's boxscore and landing data and derives its status
 * (preview, live, or final). Query polls a live game so the page updates in
 * place and stops once it is final (see `api/gameDetailQueries.ts`); a failed
 * poll keeps the last good data rather than surfacing an error.
 */
export function useGameDetail(
  gameId: string | undefined,
  league: League = 'nhl',
) {
  const gameQuery = useQuery({
    ...gameDetailQueries.game(Number(gameId), league),
    enabled: Boolean(gameId),
  });
  const { isLoading, hasLoadError } = queryLoadState(gameQuery);
  const boxscore = gameQuery.data?.boxscore ?? null;

  return {
    boxscore,
    landing: gameQuery.data?.landing ?? null,
    loading: isLoading,
    error: hasLoadError,
    status: mapGameStateToStatus(boxscore?.gameState),
  };
}
