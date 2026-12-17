const { test, expect } = await import(process.env.SPOTTER_TEST_MODULE);
import { token } from '../src/test/fixtures/account.mjs';
import { SEASON, routeAhlApi } from '../src/test/fixtures/ahlLeague.mjs';

// AHL favorites in the shared favorites list. AHL pages come from the
// synthetic AHL league; the favorites API below is a small stateful fake with
// the API-HUB-01 limit of 3 teams per league. Toronto is on purpose: the Marlies and
// the Maple Leafs share `TOR`.
test.use({ spotterSession: 'anonymous' });

const signedInTest = test.extend({
  storageState: async ({ baseURL, colorScheme }, use) => {
    await use({
      cookies: [],
      origins: [
        {
          origin: new URL(baseURL).origin,
          localStorage: [
            { name: 'rinkquest-auth-token', value: token },
            { name: 'theme', value: colorScheme },
          ],
        },
      ],
    });
  },
});

/** A favorite team row as the API returns it. */
function favoriteTeam(triCode, league = 'nhl') {
  return {
    league,
    triCode,
    since: '2026-10-01T00:00:00.000Z',
    pushMuted: false,
    tier: 'fan',
    label: null,
  };
}

/**
 * Signed-in account API with stateful favorite teams. Registered after the
 * AHL routes so `?league=ahl` favorites calls land here. Returns the list of
 * favorites writes (`METHOD path?query`).
 */
async function routeAccountApi(page, initialTeams) {
  const teams = [...initialTeams];
  const writes = [];
  await page.route('http://api.spotter.test/api/**', (route) => {
    const request = route.request();
    const url = new URL(request.url());
    const method = request.method();
    const team = url.pathname.match(/^\/api\/favorites\/([A-Z]+)$/);
    if (team && (method === 'PUT' || method === 'DELETE')) {
      writes.push(`${method} ${url.pathname}${url.search}`);
      const league = url.searchParams.get('league') ?? 'nhl';
      const index = teams.findIndex(
        (favorite) =>
          favorite.league === league && favorite.triCode === team[1],
      );
      if (method === 'DELETE' && index >= 0) teams.splice(index, 1);
      if (method === 'PUT' && index < 0) {
        const inLeague = teams.filter((favorite) => favorite.league === league);
        if (inLeague.length >= 3) {
          return route.fulfill({
            status: 409,
            json: {
              error: 'favorite_team_limit',
              league,
              limit: 3,
              message: `You can favorite at most 3 ${league.toUpperCase()} teams.`,
            },
          });
        }
        teams.push(favoriteTeam(team[1], league));
      }
      return route.fulfill({ json: { favorites: teams } });
    }
    const fixed = {
      '/api/auth/me': { email: 'member@example.test' },
      '/api/push/config': { enabled: false, publicKey: '' },
      '/api/favorites': { favorites: teams },
      '/api/favorite-players': { favorites: [] },
      '/api/after-action-reports': { reports: [], unreadCount: 0 },
      '/api/weekly-player-reports': { reports: [], unreadCount: 0 },
      '/api/push/weekly-report': { enabled: false },
    };
    const response = fixed[url.pathname];
    return response ? route.fulfill({ json: response }) : route.fallback();
  });
  return writes;
}

const marliesPage = `./#/team/TOR?league=ahl&season=${SEASON}`;

signedInTest(
  'AHL-02 Verify: favoriting the AHL TOR keeps it apart from the NHL TOR, and unfavoriting removes only it',
  async ({ page }) => {
    await routeAhlApi(page);
    const writes = await routeAccountApi(page, [favoriteTeam('TOR')]);

    await page.goto(marliesPage);
    await page
      .getByRole('button', { name: 'Favorite Toronto Marlies', exact: true })
      .click();
    await expect(
      page.getByRole('button', {
        name: /Fan category and options for Toronto Marlies/,
      }),
    ).toBeVisible();
    expect(writes).toEqual(['PUT /api/favorites/TOR?league=ahl']);

    // HOME-HUB-04 took the "Your teams" row off home; each team page's star
    // shows its own league's favorite.
    await page
      .getByRole('button', {
        name: 'Fan category and options for Toronto Marlies',
      })
      .click();
    await page.getByRole('button', { name: 'Unfavorite' }).click();
    await expect(
      page.getByRole('button', {
        name: 'Favorite Toronto Marlies',
        exact: true,
      }),
    ).toBeVisible();

    await page.goto('./#/team/TOR?league=nhl');
    await expect(
      page.getByRole('button', {
        name: 'Fan category and options for Toronto Maple Leafs',
      }),
    ).toBeVisible();
    expect(writes).toEqual([
      'PUT /api/favorites/TOR?league=ahl',
      'DELETE /api/favorites/TOR?league=ahl',
    ]);
  },
);

signedInTest(
  'HOME-HUB-05 Verify: at 3 AHL teams a fourth shows the AHL limit, and 3 NHL teams do not block it',
  async ({ page }) => {
    await routeAhlApi(page);
    const writes = await routeAccountApi(page, [
      favoriteTeam('EDM'),
      favoriteTeam('MTL'),
      favoriteTeam('BOS'),
      favoriteTeam('LAV', 'ahl'),
      favoriteTeam('HER', 'ahl'),
    ]);

    // Three NHL teams leave room for a third AHL team.
    await page.goto(marliesPage);
    const favoriteMarlies = page.getByRole('button', {
      name: 'Favorite Toronto Marlies',
      exact: true,
    });
    await favoriteMarlies.click();
    await expect(
      page.getByRole('button', {
        name: 'Fan category and options for Toronto Marlies',
      }),
    ).toBeVisible();
    await expect
      .poll(() => writes)
      .toEqual(['PUT /api/favorites/TOR?league=ahl']);

    // A fourth AHL team is refused with the AHL limit, and the star stays off.
    await page
      .getByRole('button', {
        name: 'Fan category and options for Toronto Marlies',
      })
      .click();
    await page.getByRole('button', { name: 'Unfavorite' }).click();
    await expect(favoriteMarlies).toBeVisible();
    await routeAccountApi(page, [
      favoriteTeam('LAV', 'ahl'),
      favoriteTeam('HER', 'ahl'),
      favoriteTeam('BEL', 'ahl'),
    ]);
    await page.reload();
    await favoriteMarlies.click();
    await expect(page.getByRole('alert')).toHaveText(
      'You can follow up to 3 AHL teams. Unfavorite one first.',
    );
    await expect(favoriteMarlies).toHaveAttribute('aria-pressed', 'false');
  },
);
