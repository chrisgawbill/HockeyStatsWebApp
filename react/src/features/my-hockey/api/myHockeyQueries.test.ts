import { afterEach, describe, expect, it, vi } from 'vitest';
import { QueryClient } from '@tanstack/react-query';
import { QUERY_STALE_TIME_MS } from '@/config/queryDefaults';
import {
  fetchGameBoxscore,
  fetchSkaterSeasonTotals,
  fetchTeamGames,
} from '@/features/my-hockey/api/myHockeyApi';
import {
  myHockeyKeys,
  myHockeyQueries,
} from '@/features/my-hockey/api/myHockeyQueries';

vi.mock('@/features/my-hockey/api/myHockeyApi', () => ({
  fetchTeamGames: vi.fn(async () => []),
  fetchGameBoxscore: vi.fn(),
  fetchSkaterSeasonTotals: vi.fn(async () => new Map()),
  fetchGoalieSeasonTotals: vi.fn(async () => new Map()),
}));

afterEach(() => vi.clearAllMocks());

const torForward = { playerId: 8, teamTriCode: 'TOR', position: 'C' };

describe('myHockeyQueries', () => {
  it('keys the feed by its favorites whatever their order', () => {
    const otherForward = { playerId: 9, teamTriCode: 'MTL', position: 'L' };

    expect(
      myHockeyKeys.feed(['TOR', 'MTL'], [torForward, otherForward]),
    ).toEqual(myHockeyKeys.feed(['MTL', 'TOR'], [otherForward, torForward]));
  });

  it('polls the feed every 5 minutes', () => {
    expect(myHockeyQueries.feed(['TOR'], []).refetchInterval).toBe(
      5 * 60 * 1000,
    );
  });

  it("reads the feed's schedules through the shared team key", async () => {
    const client = new QueryClient({
      defaultOptions: { queries: { staleTime: QUERY_STALE_TIME_MS } },
    });
    await client.fetchQuery(myHockeyQueries.teamGames('TOR'));

    const loaded = await client.fetchQuery(
      myHockeyQueries.feed(['TOR'], [torForward]),
    );

    expect(fetchTeamGames).toHaveBeenCalledTimes(1);
    expect(fetchSkaterSeasonTotals).toHaveBeenCalledTimes(1);
    expect(loaded.data.gamesByTeam.get('TOR')).toEqual([]);
    expect(loaded.loadedAt).toBeGreaterThan(0);
  });

  it('leaves out a team whose schedule fails', async () => {
    vi.mocked(fetchTeamGames).mockRejectedValueOnce(new Error('down'));
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const client = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });

    const loaded = await client.fetchQuery(
      myHockeyQueries.feed(['TOR', 'MTL'], []),
    );

    expect([...loaded.data.gamesByTeam.keys()]).toEqual(['MTL']);
    expect(fetchGameBoxscore).not.toHaveBeenCalled();
  });
});
