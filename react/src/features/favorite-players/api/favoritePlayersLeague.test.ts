import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  addFavoritePlayer,
  fetchFavoritePlayers,
  removeFavoritePlayer,
  setFavoritePlayerPushMuted,
  updateFavoritePlayerCategory,
} from '@/features/favorite-players/api/favoritePlayersApi';
import { token } from '@/test/fixtures/account.mjs';

const API = 'http://localhost:9000';
const fetchMock = vi.fn();

beforeEach(() => {
  vi.stubGlobal('fetch', fetchMock);
  fetchMock.mockImplementation(
    async () => new Response(JSON.stringify({ favorites: [] })),
  );
});

afterEach(() => {
  fetchMock.mockReset();
  vi.unstubAllGlobals();
});

/** `METHOD url` of every request sent, in order. */
function sentRequests(): string[] {
  return fetchMock.mock.calls.map(
    ([url, init]) => `${(init as RequestInit).method} ${url}`,
  );
}

describe('league-aware favorite players API', () => {
  it('sends league=ahl on AHL player routes and leaves NHL routes unchanged', async () => {
    const category = { tier: 'fan', label: null } as const;
    await addFavoritePlayer(token, 42, 'nhl');
    await addFavoritePlayer(token, 42, 'ahl');
    await removeFavoritePlayer(token, 42, 'ahl');
    await updateFavoritePlayerCategory(token, 42, 'ahl', category);
    await setFavoritePlayerPushMuted(token, 42, 'ahl', true);

    expect(sentRequests()).toEqual([
      `PUT ${API}/api/favorite-players/42`,
      `PUT ${API}/api/favorite-players/42?league=ahl`,
      `DELETE ${API}/api/favorite-players/42?league=ahl`,
      `PATCH ${API}/api/favorite-players/42?league=ahl`,
      `PUT ${API}/api/favorite-players/42/push-mute?league=ahl`,
    ]);
  });

  it('keeps the same player id once per league, reading a missing league as NHL', async () => {
    const player = {
      playerId: 42,
      name: 'Sam Skater',
      teamTriCode: 'TOR',
      position: 'C',
      headshot: null,
      since: '2026-10-29T00:00:00Z',
    };
    fetchMock.mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          favorites: [player, { ...player, league: 'ahl' }],
        }),
      ),
    );

    const players = await fetchFavoritePlayers(token);

    expect(players.map((p) => `${p.league} ${p.playerId}`)).toEqual([
      'nhl 42',
      'ahl 42',
    ]);
  });
});
