import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  addFavorite,
  fetchFavorites,
  removeFavorite,
  setFavoritePushMuted,
  updateFavoriteTeamCategory,
} from '@/features/favorite-teams/api/favoriteTeamsApi';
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

describe('league-aware favorite teams API', () => {
  it('sends league=ahl on AHL team routes and leaves NHL routes unchanged', async () => {
    const category = { tier: 'fan', label: null } as const;
    await addFavorite(token, 'TOR', 'nhl');
    await addFavorite(token, 'TOR', 'ahl');
    await removeFavorite(token, 'CV', 'ahl');
    await updateFavoriteTeamCategory(token, 'TOR', 'ahl', category);
    await setFavoritePushMuted(token, 'TOR', 'ahl', true);

    expect(sentRequests()).toEqual([
      `PUT ${API}/api/favorites/TOR`,
      `PUT ${API}/api/favorites/TOR?league=ahl`,
      `DELETE ${API}/api/favorites/CV?league=ahl`,
      `PATCH ${API}/api/favorites/TOR?league=ahl`,
      `PUT ${API}/api/favorites/TOR/push-mute?league=ahl`,
    ]);
  });

  it('keeps the same tri-code once per league, reading a missing league as NHL', async () => {
    const team = { since: '2026-10-29T00:00:00Z', pushMuted: false };
    fetchMock.mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          favorites: [
            { ...team, triCode: 'TOR' },
            { ...team, triCode: 'TOR', league: 'ahl' },
          ],
        }),
      ),
    );

    const { favorites: teams } = await fetchFavorites(token);

    expect(teams.map((t) => `${t.league} ${t.triCode}`)).toEqual([
      'nhl TOR',
      'ahl TOR',
    ]);
  });
});
