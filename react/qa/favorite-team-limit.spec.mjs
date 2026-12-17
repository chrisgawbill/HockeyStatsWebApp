const { test, expect } = await import(process.env.SPOTTER_TEST_MODULE);
import { accountResponses, token } from '../src/test/fixtures/account.mjs';
import {
  SEASON as AHL_SEASON,
  routeAhlApi,
} from '../src/test/fixtures/ahlLeague.mjs';

// HOME-HUB-05: 3 favorite teams per league and the one-time trim notice on
// home. The favorites API is a small stateful fake of API-HUB-01 (409 body
// `{ error, league, limit, message }`, `trimNotices` on GET, DELETE
// `/api/favorites/trim-notice?league=`); NHL standings, schedules and the
// team page are synthetic, AHL pages come from the synthetic AHL league.
test.use({ spotterSession: 'anonymous', timezoneId: 'America/Toronto' });

const API = 'http://api.spotter.test';
const NOW = '2026-12-12T17:00:00Z';

const NHL_NOTICE = {
  league: 'nhl',
  kept: ['TOR', 'MTL', 'BOS'],
  removed: ['OTT', 'BUF'],
  trimmedAt: '2026-12-16T12:00:00.000Z',
};
const AHL_NOTICE = {
  league: 'ahl',
  kept: ['LAV', 'TOR', 'HER'],
  removed: ['BEL'],
  trimmedAt: '2026-12-16T12:00:00.000Z',
};
const NHL_NOTICE_TEXT =
  "You can follow 3 teams per league; we kept Toronto Maple Leafs, Montréal Canadiens and Boston Bruins in the NHL. To swap one, use the star on a team's page.";
const NHL_LIMIT_TEXT =
  'You can follow up to 3 NHL teams. Unfavorite one first.';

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

function favoriteTeam(triCode, overrides = {}) {
  return {
    league: 'nhl',
    triCode,
    since: '2026-10-01T00:00:00.000Z',
    pushMuted: false,
    tier: 'fan',
    label: null,
    isPrimary: false,
    ...overrides,
  };
}

/**
 * The account API (on a browser context or a page) with stateful favorites
 * and trim notices. Set
 * `account.sendTrimNotices` false to answer like an API from before
 * API-HUB-01, `account.limitBody` to change the 409 body, and
 * `account.failDismiss` to fail dismissals. `account.writes` lists the
 * favorites writes (`METHOD path?query`).
 */
async function routeAccountApi(target, favorites, trimNotices = []) {
  const account = {
    favorites: [...favorites],
    trimNotices: [...trimNotices],
    sendTrimNotices: true,
    limitBody: null,
    failDismiss: false,
    writes: [],
  };
  await target.route(`${API}/api/**`, (route) => {
    const method = route.request().method();
    const url = new URL(route.request().url());
    const path = url.pathname;
    const league = url.searchParams.get('league') ?? 'nhl';
    if (method !== 'GET') account.writes.push(`${method} ${path}${url.search}`);

    if (path === '/api/favorites/trim-notice' && method === 'DELETE') {
      if (account.failDismiss) {
        return route.fulfill({ status: 500, json: { error: 'down' } });
      }
      account.trimNotices = account.trimNotices.filter(
        (notice) => notice.league !== league,
      );
      return route.fulfill({ json: { trimNotices: account.trimNotices } });
    }
    const team = path.match(/^\/api\/favorites\/([A-Z]{3})$/);
    if (team && method === 'PUT') {
      const inLeague = account.favorites.filter((f) => f.league === league);
      if (inLeague.length >= 3) {
        return route.fulfill({
          status: 409,
          json: account.limitBody ?? {
            error: 'favorite_team_limit',
            league,
            limit: 3,
            message: `You can favorite at most 3 ${league.toUpperCase()} teams.`,
          },
        });
      }
      account.favorites.push(favoriteTeam(team[1], { league }));
      return route.fulfill({ json: { favorites: account.favorites } });
    }
    if (path === '/api/favorites') {
      return route.fulfill({
        json: account.sendTrimNotices
          ? { favorites: account.favorites, trimNotices: account.trimNotices }
          : { favorites: account.favorites },
      });
    }
    const response = accountResponses[path];
    return response ? route.fulfill({ json: response }) : route.fallback();
  });
  return account;
}

const TEAMS = {
  TOR: ['Toronto Maple Leafs', 10],
  MTL: ['Montréal Canadiens', 8],
  BOS: ['Boston Bruins', 6],
  OTT: ['Ottawa Senators', 9],
};

function standingsRow(triCode, [wins, losses, otLosses], sequence) {
  return {
    teamId: triCode,
    teamLogo: `https://assets.nhle.com/logos/nhl/svg/${triCode}_light.svg`,
    name: TEAMS[triCode][0],
    conferenceName: 'Eastern',
    divisionName: 'Atlantic',
    wins,
    losses,
    otLosses,
    points: 2 * wins + otLosses,
    pointPctg: (2 * wins + otLosses) / (2 * (wins + losses + otLosses)),
    leagueSequence: sequence,
    conferenceSequence: sequence,
    divisionSequence: sequence,
    wildcardSequence: 0,
    clinchingIndicator: '',
    leagueL10Sequence: sequence,
  };
}

/** Synthetic NHL data for home and the NHL team page. */
async function routeHockeyApi(page) {
  await page.route(`${API}/**`, (route) => {
    const url = new URL(route.request().url());
    if (url.searchParams.get('league') === 'ahl') return route.fallback();
    const path = url.pathname;
    if (path === '/standings') {
      return route.fulfill({
        json: {
          standings: [
            standingsRow('MTL', [13, 8, 2], 4),
            standingsRow('TOR', [12, 8, 3], 5),
            standingsRow('BOS', [9, 12, 2], 9),
            standingsRow('OTT', [9, 13, 1], 10),
          ],
        },
      });
    }
    if (path === '/standings/playoff-odds') {
      return route.fulfill({ status: 404, json: { error: 'Not found' } });
    }
    if (path.startsWith('/team/schedule/')) {
      return route.fulfill({ json: { games: [] } });
    }
    if (/^\/team\/(prospects|injuries)\//.test(path)) {
      return route.fulfill({
        json: { updatedAt: null, source: 'espn', prospects: [], players: [] },
      });
    }
    const team = path.match(/^\/team\/(\d+)$/);
    if (team) {
      const entry = Object.values(TEAMS).find(([, id]) => id === +team[1]);
      return route.fulfill({
        json: { data: [{ teamFullName: entry?.[0] ?? '' }] },
      });
    }
    if (path.startsWith('/team/roster/')) {
      return route.fulfill({ json: { players: [] } });
    }
    if (path.startsWith('/player/')) {
      return route.fulfill({
        json: path.endsWith('/summary') ? [] : { data: [] },
      });
    }
    return route.fallback();
  });
}

async function openHome(page) {
  await page.clock.setFixedTime(new Date(NOW));
  await page.goto('./');
  await expect(
    page.getByRole('heading', { level: 1, name: 'My Hockey' }),
  ).toBeVisible();
}

const teamCard = (page) => page.getByRole('region', { name: 'Your team' });
const notice = (page, league) =>
  page.getByRole('region', { name: `${league} teams trimmed` });
const anyNotice = (page) =>
  page.getByRole('region', { name: /teams trimmed$/ });

/** Attaches a screenshot to the test report. */
async function attachScreenshot(page, testInfo, name, fullPage = true) {
  await testInfo.attach(name, {
    body: await page.screenshot({ fullPage }),
    contentType: 'image/png',
  });
}

test.describe('favorite team limit', () => {
  test.use({ viewport: { width: 1280, height: 900 } });

  signedInTest(
    'HOME-HUB-05 Verify: a fourth NHL team leaves the star off and names the NHL and 3, while an AHL team can still be added @critical',
    async ({ page }) => {
      await routeHockeyApi(page);
      await routeAhlApi(page);
      // On the page, after the AHL routes, so `?league=ahl` favorites calls
      // land here.
      const account = await routeAccountApi(page, [
        favoriteTeam('TOR', { isPrimary: true }),
        favoriteTeam('MTL'),
        favoriteTeam('BOS'),
      ]);
      await page.clock.setFixedTime(new Date(NOW));
      await page.goto('./#/team/OTT');

      const ottawa = page.getByRole('button', {
        name: 'Favorite Ottawa Senators for After Action Reports',
      });
      await ottawa.click();
      await expect(page.getByRole('alert')).toHaveText(NHL_LIMIT_TEXT);
      await expect(ottawa).toHaveAttribute('aria-pressed', 'false');

      await page.goto(`./#/team/TOR?league=ahl&season=${AHL_SEASON}`);
      await page
        .getByRole('button', { name: 'Favorite Toronto Marlies', exact: true })
        .click();
      await expect(
        page.getByRole('button', {
          name: 'Fan category and options for Toronto Marlies',
        }),
      ).toBeVisible();
      expect(account.writes).toEqual([
        'PUT /api/favorites/OTT',
        'PUT /api/favorites/TOR?league=ahl',
      ]);
    },
  );

  signedInTest(
    'HOME-HUB-05 Verify: a 409 without a league or limit still names the league and its limit from the config',
    async ({ page, context }) => {
      const account = await routeAccountApi(context, [
        favoriteTeam('TOR'),
        favoriteTeam('MTL'),
        favoriteTeam('BOS'),
      ]);
      account.limitBody = { error: 'Limit' };
      await routeHockeyApi(page);
      await page.clock.setFixedTime(new Date(NOW));
      await page.goto('./#/team/OTT');
      await page
        .getByRole('button', {
          name: 'Favorite Ottawa Senators for After Action Reports',
        })
        .click();
      await expect(page.getByRole('alert')).toHaveText(NHL_LIMIT_TEXT);
    },
  );

  signedInTest(
    'HOME-HUB-05 Verify: a trimmed account sees each league notice once on home, above the cards, until it is dismissed',
    async ({ page, context, browser }) => {
      const favorites = [
        favoriteTeam('TOR', { isPrimary: true }),
        favoriteTeam('MTL'),
        favoriteTeam('BOS'),
        favoriteTeam('LAV', { league: 'ahl' }),
      ];
      const account = await routeAccountApi(context, favorites, [
        AHL_NOTICE,
        NHL_NOTICE,
      ]);
      await routeHockeyApi(page);
      await openHome(page);

      await expect(notice(page, 'NHL')).toContainText(NHL_NOTICE_TEXT);
      await expect(notice(page, 'AHL')).toContainText(
        'we kept Laval Rocket, Toronto Marlies and Hershey Bears in the AHL.',
      );
      await expect(anyNotice(page)).toHaveCount(2);
      const [nhlBox, ahlBox, cardBox] = await Promise.all([
        notice(page, 'NHL').boundingBox(),
        notice(page, 'AHL').boundingBox(),
        teamCard(page).boundingBox(),
      ]);
      expect(nhlBox.y).toBeLessThan(ahlBox.y);
      expect(ahlBox.y).toBeLessThan(cardBox.y);

      await notice(page, 'NHL').getByRole('button', { name: 'Got it' }).click();
      await expect(notice(page, 'NHL')).toHaveCount(0);
      await expect(notice(page, 'AHL')).toBeVisible();
      expect(account.writes).toEqual(['DELETE /api/favorites/trim-notice']);

      await page.reload();
      await expect(teamCard(page)).toBeVisible();
      await expect(notice(page, 'NHL')).toHaveCount(0);
      await expect(notice(page, 'AHL')).toBeVisible();

      await notice(page, 'AHL').getByRole('button', { name: 'Got it' }).click();
      await expect(anyNotice(page)).toHaveCount(0);
      expect(account.writes).toEqual([
        'DELETE /api/favorites/trim-notice',
        'DELETE /api/favorites/trim-notice?league=ahl',
      ]);

      // Another device signed in to the same account sees none.
      const otherDevice = await browser.newContext({
        storageState: await context.storageState(),
        viewport: { width: 1280, height: 900 },
      });
      await routeAccountApi(
        otherDevice,
        account.favorites,
        account.trimNotices,
      );
      const otherPage = await otherDevice.newPage();
      await routeHockeyApi(otherPage);
      await openHome(otherPage);
      await expect(teamCard(otherPage)).toBeVisible();
      await expect(anyNotice(otherPage)).toHaveCount(0);
      await otherDevice.close();
    },
  );

  signedInTest(
    'HOME-HUB-05 Verify: a failed dismiss keeps the notice showing',
    async ({ page, context }) => {
      const account = await routeAccountApi(
        context,
        [favoriteTeam('TOR', { isPrimary: true })],
        [NHL_NOTICE],
      );
      account.failDismiss = true;
      await routeHockeyApi(page);
      await openHome(page);

      await notice(page, 'NHL').getByRole('button', { name: 'Got it' }).click();
      await expect
        .poll(() => account.writes)
        .toEqual(['DELETE /api/favorites/trim-notice']);
      await expect(notice(page, 'NHL')).toBeVisible();
    },
  );

  signedInTest(
    'HOME-HUB-05 Verify: with no trimNotices field nothing shows and nothing fails',
    async ({ page, context }) => {
      const account = await routeAccountApi(context, [
        favoriteTeam('TOR', { isPrimary: true }),
      ]);
      account.sendTrimNotices = false;
      await routeHockeyApi(page);
      await openHome(page);

      await expect(
        teamCard(page).getByRole('heading', { name: 'Toronto Maple Leafs' }),
      ).toBeVisible();
      await expect(anyNotice(page)).toHaveCount(0);
      await expect(page.getByRole('alert')).toHaveCount(0);
    },
  );
});

const VIEWS = [
  { width: 375, height: 812, colorScheme: 'light' },
  { width: 375, height: 812, colorScheme: 'dark' },
  { width: 1280, height: 900, colorScheme: 'light' },
  { width: 1280, height: 900, colorScheme: 'dark' },
];

for (const { width, height, colorScheme } of VIEWS) {
  test.describe(`limit and notice at ${width} ${colorScheme}`, () => {
    test.use({ viewport: { width, height }, colorScheme });

    signedInTest(
      `HOME-HUB-05 Verify: the trim notices and the limit message fit at ${width} ${colorScheme}`,
      async ({ page, context }, testInfo) => {
        await routeAccountApi(
          context,
          [
            favoriteTeam('TOR', { isPrimary: true }),
            favoriteTeam('MTL'),
            favoriteTeam('BOS'),
            favoriteTeam('LAV', { league: 'ahl' }),
          ],
          [NHL_NOTICE, AHL_NOTICE],
        );
        await routeHockeyApi(page);
        await openHome(page);
        await expect(notice(page, 'AHL')).toBeVisible();
        await expect(teamCard(page)).toBeVisible();
        expect(
          await page.evaluate(() => document.documentElement.scrollWidth),
        ).toBeLessThanOrEqual(width);
        await attachScreenshot(
          page,
          testInfo,
          `notices-${width}-${colorScheme}`,
        );

        await page.goto('./#/team/OTT');
        await page
          .getByRole('button', {
            name: 'Favorite Ottawa Senators for After Action Reports',
          })
          .click();
        await expect(page.getByRole('alert')).toHaveText(NHL_LIMIT_TEXT);
        expect(
          await page.evaluate(() => document.documentElement.scrollWidth),
        ).toBeLessThanOrEqual(width);
        await attachScreenshot(
          page,
          testInfo,
          `limit-${width}-${colorScheme}`,
          false,
        );
      },
    );
  });
}
