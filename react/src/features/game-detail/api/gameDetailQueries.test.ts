import { afterEach, describe, expect, it, vi } from 'vitest';
import { QueryClient } from '@tanstack/react-query';
import { LIVE_POLL_INTERVAL_MS } from '@/config/livePolling';
import { QUERY_STALE_TIME_MS } from '@/config/queryDefaults';
import {
  GetGameBoxscore,
  GetGameLanding,
} from '@/features/game-detail/api/gameDetailApi';
import {
  gameDetailKeys,
  gameDetailQueries,
} from '@/features/game-detail/api/gameDetailQueries';
import type { GameDetailBoxscore } from '@/features/game-detail/types/gameDetail';

vi.mock('@/features/game-detail/api/gameDetailApi', () => ({
  GetGameBoxscore: vi.fn(),
  GetGameLanding: vi.fn(async () => ({ summary: {} })),
  GetGamePlayByPlay: vi.fn(),
}));

afterEach(() => vi.clearAllMocks());

/** A boxscore in the given NHL game state. */
function boxscoreIn(gameState: string): GameDetailBoxscore {
  return { gameState } as GameDetailBoxscore;
}

/** Loads the game query and reads its polling and stale time from the cache. */
async function loadGameOptions(gameState: string) {
  vi.mocked(GetGameBoxscore).mockResolvedValue(boxscoreIn(gameState));
  const client = new QueryClient();
  const options = gameDetailQueries.game(2025020001, 'nhl');
  await client.fetchQuery(options);
  const query = client
    .getQueryCache()
    .find({ queryKey: options.queryKey }) as never;
  const refetchInterval = options.refetchInterval as (
    loadedQuery: never,
  ) => number | false;
  const staleTime = options.staleTime as (
    loadedQuery: never,
  ) => number | 'static';
  return {
    refetchInterval: refetchInterval(query),
    staleTime: staleTime(query),
  };
}

describe('gameDetailQueries', () => {
  it('keys a game by league and id, and play-by-play by id', () => {
    expect(gameDetailKeys.game(1, 'ahl')).toEqual([
      'gameDetail',
      'game',
      'ahl',
      1,
    ]);
    expect(gameDetailKeys.playByPlay(1)).toEqual([
      'gameDetail',
      'playByPlay',
      1,
    ]);
  });

  it('fetches the landing for NHL games only', async () => {
    vi.mocked(GetGameBoxscore).mockResolvedValue(boxscoreIn('OFF'));
    const client = new QueryClient();

    const ahlGame = await client.fetchQuery(gameDetailQueries.game(7, 'ahl'));
    const nhlGame = await client.fetchQuery(gameDetailQueries.game(7, 'nhl'));

    expect(ahlGame.landing).toBeNull();
    expect(nhlGame.landing).toEqual({ summary: {} });
    expect(GetGameLanding).toHaveBeenCalledTimes(1);
  });

  it('polls a live game at the live rate with the shared stale time', async () => {
    expect(await loadGameOptions('LIVE')).toEqual({
      refetchInterval: LIVE_POLL_INTERVAL_MS,
      staleTime: QUERY_STALE_TIME_MS,
    });
  });

  it('stops polling and freezes a final game', async () => {
    expect(await loadGameOptions('OFF')).toEqual({
      refetchInterval: false,
      staleTime: 'static',
    });
  });

  it('does not poll a preview game, which stays refreshable', async () => {
    expect(await loadGameOptions('FUT')).toEqual({
      refetchInterval: false,
      staleTime: QUERY_STALE_TIME_MS,
    });
  });

  it("follows the boxscore's status for play-by-play", () => {
    const live = gameDetailQueries.playByPlay(1, 'live');
    const final = gameDetailQueries.playByPlay(1, 'final');

    expect(live.refetchInterval).toBe(LIVE_POLL_INTERVAL_MS);
    expect(live.staleTime).toBe(QUERY_STALE_TIME_MS);
    expect(final.refetchInterval).toBe(false);
    expect(final.staleTime).toBe('static');
  });
});
