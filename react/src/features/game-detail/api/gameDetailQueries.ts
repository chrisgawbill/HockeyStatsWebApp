import { queryOptions } from '@tanstack/react-query';
import { League } from '@/config/league';
import { LIVE_POLL_INTERVAL_MS } from '@/config/livePolling';
import { QUERY_STALE_TIME_MS } from '@/config/queryDefaults';
import {
  GetGameBoxscore,
  GetGameLanding,
  GetGamePlayByPlay,
} from '@/features/game-detail/api/gameDetailApi';
import {
  GameDetailBoxscore,
  GameDetailStatus,
  GameLanding,
} from '@/features/game-detail/types/gameDetail';
import { mapGameStateToStatus } from '@/features/game-detail/utils/gameDetailHelper';

/** Query keys for the game page; components never build these. */
export const gameDetailKeys = {
  all: ['gameDetail'] as const,
  game: (gameId: number, league: League) =>
    [...gameDetailKeys.all, 'game', league, gameId] as const,
  playByPlay: (gameId: number) =>
    [...gameDetailKeys.all, 'playByPlay', gameId] as const,
};

/** A game's boxscore with its landing payload (null outside the NHL). */
export interface GameDetailData {
  boxscore: GameDetailBoxscore;
  landing: GameLanding | null;
}

/**
 * Fetches a game's boxscore and landing payloads together. Other leagues have
 * no landing payload (scoring summary, three stars), so they get null.
 */
async function fetchGameDetail(
  gameId: number,
  league: League,
): Promise<GameDetailData> {
  const [boxscore, landing] = await Promise.all([
    GetGameBoxscore(gameId, league),
    league === 'nhl' ? GetGameLanding(gameId) : null,
  ]);
  return { boxscore, landing };
}

/** The game's status from loaded data; null until something has loaded. */
function readLoadedStatus(
  gameDetail: GameDetailData | undefined,
): GameDetailStatus | null {
  return gameDetail
    ? mapGameStateToStatus(gameDetail.boxscore.gameState)
    : null;
}

/** Poll at the live rate while live; never for a preview or final game. */
function pollWhileLive(status: GameDetailStatus | null): number | false {
  return status === 'live' ? LIVE_POLL_INTERVAL_MS : false;
}

/**
 * A finished game never changes, so its data is `'static'`: no refetch on
 * focus, reconnect or a stats-version change. Preview and live games keep the
 * shared stale time, so a preview refreshed on return can turn live.
 */
function staleTimeForStatus(status: GameDetailStatus | null) {
  return status === 'final' ? ('static' as const) : QUERY_STALE_TIME_MS;
}

/** Query options for the game page, read by hooks through `useQuery`. */
export const gameDetailQueries = {
  /**
   * One game's boxscore and landing data. Polls every LIVE_POLL_INTERVAL_MS
   * while the game is live (not in a hidden tab) and stops once it is final.
   */
  game: (gameId: number, league: League) =>
    queryOptions({
      queryKey: gameDetailKeys.game(gameId, league),
      queryFn: () => fetchGameDetail(gameId, league),
      refetchInterval: (query) =>
        pollWhileLive(readLoadedStatus(query.state.data)),
      staleTime: (query) =>
        staleTimeForStatus(readLoadedStatus(query.state.data)),
    }),

  /**
   * A started game's shot and goal events for the game flow and shot map.
   * Follows the game's status from its boxscore: polled while live, frozen
   * once final.
   */
  playByPlay: (gameId: number, status: GameDetailStatus) =>
    queryOptions({
      queryKey: gameDetailKeys.playByPlay(gameId),
      queryFn: () => GetGamePlayByPlay(gameId),
      refetchInterval: pollWhileLive(status),
      staleTime: staleTimeForStatus(status),
    }),
};
