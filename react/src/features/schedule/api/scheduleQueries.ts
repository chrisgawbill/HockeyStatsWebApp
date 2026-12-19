import { queryOptions } from '@tanstack/react-query';
import { League } from '@/config/league';
import { LIVE_POLL_INTERVAL_MS } from '@/config/livePolling';
import { ConvertContractsToGames } from '@/domain/scheduleContract';
import { ScheduledGame } from '@/domain/scheduledGame';
import { SKIP_STATS_INVALIDATION } from '@/config/queryDefaults';
import { GetScheduledGames } from '@/features/schedule/api/scheduleApi';
import { fetchLiveGameScore } from '@/features/game-detail/api/liveGameScore';
import {
  isStillLive,
  LiveGameUpdate,
} from '@/features/schedule/utils/liveGameScores';

/** Query keys for the schedule; components never build these. */
export const scheduleKeys = {
  all: ['schedule'] as const,
  season: (seasonId: string, league: League) =>
    [...scheduleKeys.all, 'season', league, seasonId] as const,
  liveGame: (gameId: number, league: League) =>
    [...scheduleKeys.all, 'liveGame', league, gameId] as const,
  pastGame: (gameId: number, league: League) =>
    [...scheduleKeys.all, 'pastGame', league, gameId] as const,
};

/** Fetches one season's schedule and maps the contracts to games. */
async function fetchSeasonGames(
  seasonId: string,
  league: League,
): Promise<ScheduledGame[]> {
  const response = await GetScheduledGames(seasonId, league);
  return ConvertContractsToGames(response.games);
}

/**
 * Fetches one game's refreshed score, tagged with its id; null when the
 * boxscore lacks the team data to update safely (Query data is never
 * undefined).
 */
async function fetchLiveGameUpdate(
  gameId: number,
  league: League,
): Promise<LiveGameUpdate | null> {
  const score = await fetchLiveGameScore(gameId, league);
  return score ? { gameId, ...score } : null;
}

/** Query options for the schedule, read by hooks through `useQuery`. */
export const scheduleQueries = {
  /** One season's games, mapped to `ScheduledGame`s. */
  season: (seasonId: string, league: League) =>
    queryOptions({
      queryKey: scheduleKeys.season(seasonId, league),
      queryFn: () => fetchSeasonGames(seasonId, league),
    }),

  /**
   * An in-progress game's score and clock, polled every
   * LIVE_POLL_INTERVAL_MS until the boxscore says it is no longer live.
   */
  liveGameScore: (gameId: number, league: League) =>
    queryOptions({
      queryKey: scheduleKeys.liveGame(gameId, league),
      queryFn: () => fetchLiveGameUpdate(gameId, league),
      refetchInterval: (query) =>
        isStillLive(query.state.data) ? LIVE_POLL_INTERVAL_MS : false,
    }),

  /**
   * A past game's missing score or final state, fetched once: a finished
   * game's boxscore does not change, so it is never refetched, not even when
   * the stats version moves.
   */
  pastGameScore: (gameId: number, league: League) =>
    queryOptions({
      queryKey: scheduleKeys.pastGame(gameId, league),
      queryFn: () => fetchLiveGameUpdate(gameId, league),
      meta: { [SKIP_STATS_INVALIDATION]: true },
      staleTime: Infinity,
      refetchOnWindowFocus: false,
      refetchOnReconnect: false,
    }),
};
