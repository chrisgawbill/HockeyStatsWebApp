import { afterEach, describe, expect, it, vi } from 'vitest';
import { QueryClient } from '@tanstack/react-query';
import type { ScheduleGameDto } from '@/domain/scheduleContract';
import { ScheduledGame } from '@/domain/scheduledGame';
import { LIVE_POLL_INTERVAL_MS } from '@/config/livePolling';
import { GetScheduledGames } from '@/features/schedule/api/scheduleApi';
import { SKIP_STATS_INVALIDATION } from '@/config/queryDefaults';
import { fetchLiveGameScore } from '@/features/game-detail/api/liveGameScore';
import {
  scheduleKeys,
  scheduleQueries,
} from '@/features/schedule/api/scheduleQueries';

vi.mock('@/features/schedule/api/scheduleApi', () => ({
  GetScheduledGames: vi.fn(),
}));
vi.mock('@/features/game-detail/api/liveGameScore', () => ({
  fetchLiveGameScore: vi.fn(),
}));

/** One schedule contract row. */
function gameDto(overrides: Partial<ScheduleGameDto> = {}): ScheduleGameDto {
  return {
    gameId: 2025020001,
    date: '2025-10-07',
    gameTime: '7:00 PM',
    dayOfWeek: 'TUE',
    venue: 'Arena',
    homeTeam: 'TOR',
    homeLogo: 'tor.svg',
    homeScore: 3,
    awayTeam: 'MTL',
    awayLogo: 'mtl.svg',
    awayScore: 2,
    ticketLink: '',
    gameCenter: '/gamecenter/1',
    gameState: 'OFF',
    ...overrides,
  };
}

const liveScore = {
  homeScore: 1,
  awayScore: 0,
  periodType: 'REG',
  gameState: 'LIVE',
  clockLabel: 'P2 · 12:34',
};

afterEach(() => {
  vi.mocked(GetScheduledGames).mockReset();
  vi.mocked(fetchLiveGameScore).mockReset();
});

describe('scheduleQueries', () => {
  it('builds keys under one schedule root, by league then season or game', () => {
    expect(scheduleKeys.all).toEqual(['schedule']);
    expect(scheduleKeys.season('20252026', 'ahl')).toEqual([
      'schedule',
      'season',
      'ahl',
      '20252026',
    ]);
    expect(scheduleKeys.liveGame(42, 'nhl')).toEqual([
      'schedule',
      'liveGame',
      'nhl',
      42,
    ]);
    expect(scheduleQueries.season('20252026', 'ahl').queryKey).toEqual(
      scheduleKeys.season('20252026', 'ahl'),
    );
  });

  it('fetches a season and maps its contracts to games', async () => {
    vi.mocked(GetScheduledGames).mockResolvedValue({
      games: [gameDto(), gameDto({ gameId: 2025020002, gameState: 'FUT' })],
    });

    const games = await new QueryClient().fetchQuery(
      scheduleQueries.season('20252026', 'ahl'),
    );

    expect(GetScheduledGames).toHaveBeenCalledWith('20252026', 'ahl');
    expect(games).toHaveLength(2);
    expect(games[0]).toBeInstanceOf(ScheduledGame);
    expect(games[0].date).toEqual(new Date(2025, 9, 7));
    expect(games.map((game) => game.gameState)).toEqual(['OFF', 'FUT']);
  });

  it('tags a game score with its id, and answers null when the boxscore has none', async () => {
    const client = new QueryClient();
    vi.mocked(fetchLiveGameScore).mockResolvedValueOnce(liveScore);
    await expect(
      client.fetchQuery(scheduleQueries.liveGameScore(42, 'nhl')),
    ).resolves.toEqual({ gameId: 42, ...liveScore });
    expect(fetchLiveGameScore).toHaveBeenCalledWith(42, 'nhl');

    vi.mocked(fetchLiveGameScore).mockResolvedValueOnce(undefined);
    await expect(
      client.fetchQuery(scheduleQueries.pastGameScore(7, 'nhl')),
    ).resolves.toBeNull();
  });

  it('polls a live game until its boxscore says it ended; fetches a past game once', () => {
    const live = scheduleQueries.liveGameScore(42, 'nhl');
    const pollFor = (data: unknown) =>
      (live.refetchInterval as (query: unknown) => number | false)({
        state: { data },
      });

    expect(pollFor(undefined)).toBe(LIVE_POLL_INTERVAL_MS);
    expect(pollFor({ gameId: 42, ...liveScore })).toBe(LIVE_POLL_INTERVAL_MS);
    expect(pollFor({ gameId: 42, ...liveScore, gameState: 'OFF' })).toBe(false);

    expect(scheduleQueries.pastGameScore(7, 'nhl')).toMatchObject({
      queryKey: ['schedule', 'pastGame', 'nhl', 7],
      meta: { [SKIP_STATS_INVALIDATION]: true },
      staleTime: Infinity,
      refetchOnWindowFocus: false,
      refetchOnReconnect: false,
    });
  });
});
