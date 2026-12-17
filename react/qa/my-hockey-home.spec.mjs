const { test, expect } = await import(process.env.SPOTTER_TEST_MODULE);
import { accountResponses, token } from '../src/test/fixtures/account.mjs';
import { routeAhlApi } from '../src/test/fixtures/ahlLeague.mjs';

// HOME-HUB-04: My Hockey is home. The account, standings, favorite schedules
// and playoff odds are synthetic; every other call falls through to
// Spotter's recorded fixtures. The clock is pinned to the 2026-27 season.
test.use({ spotterSession: 'anonymous', timezoneId: 'America/Toronto' });

const API = 'http://api.spotter.test';
const NOW = '2026-12-12T17:00:00Z';
const SEASON_LABEL = /^\d{4}–\d{2}$/;
const SIGN_IN_INVITE =
  'Sign in to pick favorites, and your favorites will show up here.';
const PICK_INVITE =
  'Pick favorite teams and players, and they will show up here.';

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
function favoriteTeam(triCode, overrides = {}) {
  return {
    league: 'nhl',
    triCode,
    since: '2026-10-01T00:00:00.000Z',
    pushMuted: false,
    tier: 'fan',
    label: null,
    ...overrides,
  };
}

/** The account API with the given favorite teams; returns the paths asked. */
async function routeAccountApi(context, favorites) {
  const requested = [];
  await context.route(`${API}/api/**`, (route) => {
    const path = new URL(route.request().url()).pathname;
    requested.push(path);
    const response =
      path === '/api/favorites'
        ? { favorites, trimNotices: [] }
        : accountResponses[path];
    return response ? route.fulfill({ json: response }) : route.fallback();
  });
  return requested;
}

const TEAMS = {
  TOR: 'Toronto Maple Leafs',
  MTL: 'Montréal Canadiens',
  BOS: 'Boston Bruins',
};

function standingsRow(triCode, [wins, losses, otLosses], sequence) {
  return {
    teamId: triCode,
    teamLogo: `https://assets.nhle.com/logos/nhl/svg/${triCode}_light.svg`,
    name: TEAMS[triCode],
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

function scheduleGame(gameId, gameTime, home, away, score) {
  return {
    gameId,
    gameTime,
    gameState: score ? 'OFF' : 'FUT',
    homeTeam: home,
    awayTeam: away,
    homeScore: score ? score[0] : null,
    awayScore: score ? score[1] : null,
    periodType: score ? 'REG' : null,
  };
}

const TORONTO_GAMES = [
  scheduleGame(2026020390, '2026-12-10T00:00:00Z', 'TOR', 'MTL', [3, 2]),
  scheduleGame(2026020400, '2026-12-14T00:00:00Z', 'TOR', 'BOS'),
];

/** Synthetic NHL standings, team schedules and odds for home. */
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
          ],
        },
      });
    }
    if (path === '/standings/playoff-odds') {
      return route.fulfill({ status: 404, json: { error: 'Not found' } });
    }
    const schedule = path.match(/^\/team\/schedule\/([A-Z]{3})$/);
    if (schedule) {
      return route.fulfill({
        json: { games: schedule[1] === 'TOR' ? TORONTO_GAMES : [] },
      });
    }
    if (/^\/team\/(prospects|injuries)\//.test(path)) {
      return route.fulfill({
        json: { updatedAt: null, source: 'espn', prospects: [], players: [] },
      });
    }
    return route.fallback();
  });
}

async function openHome(page, path = './') {
  await page.clock.setFixedTime(new Date(NOW));
  await page.goto(path);
  await expect(
    page.getByRole('heading', { level: 1, name: 'My Hockey' }),
  ).toBeVisible();
}

const main = (page) => page.getByRole('main');
const teamCard = (page) => page.getByRole('region', { name: 'Your team' });
const seasonButton = (page) =>
  main(page).getByRole('button', { name: SEASON_LABEL });
const sectionHeading = (page, name) =>
  main(page).getByRole('heading', { name, exact: true });

/** Picks a season label from the open page's season listbox. */
async function pickSeason(page, label) {
  await seasonButton(page).click();
  await page
    .getByRole('listbox', { name: 'Select season' })
    .getByRole('option', { name: label, exact: true })
    .click();
  await expect(seasonButton(page)).toHaveText(label);
}

/** The page's top-to-bottom y of each located element. */
async function readTops(locators) {
  const boxes = await Promise.all(locators.map((item) => item.boundingBox()));
  return boxes.map((box) => box.y);
}

/** Attaches a full-page screenshot to the test report. */
async function attachScreenshot(page, testInfo, name) {
  await testInfo.attach(name, {
    body: await page.screenshot({ fullPage: true }),
    contentType: 'image/png',
  });
}

const VIEWS = [
  { width: 375, height: 812, colorScheme: 'light' },
  { width: 375, height: 812, colorScheme: 'dark' },
  { width: 1280, height: 900, colorScheme: 'light' },
  { width: 1280, height: 900, colorScheme: 'dark' },
];

test.describe('My Hockey home', () => {
  test.use({ viewport: { width: 1280, height: 900 } });

  signedInTest(
    'HOME-HUB-04 Verify: signed in with favorites, home shows the title and season, the NHL card, Your players, Up next and Last results, and nothing else @critical',
    async ({ page, context }) => {
      await routeAccountApi(context, [
        favoriteTeam('TOR', { isPrimary: true }),
        favoriteTeam('MTL'),
      ]);
      await routeHockeyApi(page);
      await openHome(page);

      await expect(seasonButton(page)).toHaveText('2026–27');
      const card = teamCard(page);
      await expect(
        card.getByRole('heading', { name: 'Toronto Maple Leafs' }),
      ).toBeVisible();
      const players = sectionHeading(page, 'Your players');
      const upNext = sectionHeading(page, 'Up next');
      const lastResults = sectionHeading(page, 'Last results');
      await expect(upNext).toBeVisible();
      await expect(players).toBeVisible();
      await expect(lastResults).toBeVisible();

      const [title, cardTop, playersTop, upNextTop, lastTop] = await readTops([
        page.getByRole('heading', { level: 1, name: 'My Hockey' }),
        card,
        players,
        upNext,
        lastResults,
      ]);
      expect(title).toBeLessThan(cardTop);
      expect(cardTop).toBeLessThan(playersTop);
      expect(playersTop).toBeLessThan(upNextTop);
      expect(upNextTop).toBeLessThanOrEqual(lastTop);

      await expect(
        page.getByRole('region', { name: 'Your teams' }),
      ).toHaveCount(0);
      await expect(sectionHeading(page, 'Your teams')).toHaveCount(0);
      await expect(page.locator('#draft-lottery')).toHaveCount(0);
      await expect(
        page.getByRole('button', { name: 'Simulate the draft lottery' }),
      ).toHaveCount(0);
      await expect(main(page).getByRole('table')).toHaveCount(0);
      await expect(main(page).getByText(/leaders/i)).toHaveCount(0);
      await expect(main(page).getByText(SIGN_IN_INVITE)).toHaveCount(0);
    },
  );

  test('HOME-HUB-04 Verify: signed out, home invites the fan to sign in and Go to Leagues opens /leagues, with no private calls', async ({
    page,
    context,
  }) => {
    const accountCalls = await routeAccountApi(context, []);
    await routeHockeyApi(page);
    await openHome(page);

    await expect(main(page).getByText(SIGN_IN_INVITE)).toBeVisible();
    await expect(teamCard(page)).toHaveCount(0);
    await expect(sectionHeading(page, 'Up next')).toHaveCount(0);
    expect(accountCalls).not.toContain('/api/favorites');

    await main(page).getByRole('link', { name: 'Go to Leagues' }).click();
    await expect(page).toHaveURL(/#\/leagues(\?|$)/);
  });

  signedInTest(
    'HOME-HUB-04 Verify: signed in with no favorites, home invites the fan to pick favorites and Go to Leagues opens /leagues',
    async ({ page, context }) => {
      await routeAccountApi(context, []);
      await routeHockeyApi(page);
      await openHome(page);

      await expect(main(page).getByText(PICK_INVITE)).toBeVisible();
      await expect(main(page).getByText(SIGN_IN_INVITE)).toHaveCount(0);
      await expect(teamCard(page)).toHaveCount(0);

      await main(page).getByRole('link', { name: 'Go to Leagues' }).click();
      await expect(page).toHaveURL(/#\/leagues(\?|$)/);
    },
  );

  test('HOME-HUB-04 Verify: the season in the title is a listbox, and home and the Leagues page share one season both ways', async ({
    page,
  }) => {
    await routeHockeyApi(page);
    await openHome(page);

    const button = seasonButton(page);
    await expect(button).toHaveAttribute('aria-haspopup', 'listbox');
    await button.focus();
    await page.keyboard.press('Enter');
    const listbox = page.getByRole('listbox', { name: 'Select season' });
    await expect(listbox).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(listbox).toHaveCount(0);
    await expect(button).toBeFocused();

    await pickSeason(page, '2025–26');
    await page
      .getByRole('link', { name: 'Leagues', exact: true })
      .filter({ visible: true })
      .first()
      .click();
    await expect(page).toHaveURL(/#\/leagues\?.*season=20252026/);
    await expect(seasonButton(page)).toHaveText('2025–26');

    await pickSeason(page, '2024–25');
    await page
      .getByRole('link', { name: 'Home', exact: true })
      .filter({ visible: true })
      .first()
      .click();
    await expect(
      page.getByRole('heading', { level: 1, name: 'My Hockey' }),
    ).toBeVisible();
    await expect(seasonButton(page)).toHaveText('2024–25');
  });

  test('HOME-HUB-04 Verify: #/my-hockey opens home with no extra history entry', async ({
    page,
  }) => {
    await routeHockeyApi(page);
    await page.clock.setFixedTime(new Date(NOW));
    await page.goto('./#/leagues');
    await expect(seasonButton(page)).toBeVisible();
    const historyLength = await page.evaluate(() => window.history.length);

    await page.evaluate(() => {
      window.location.hash = '#/my-hockey';
    });
    await expect(
      page.getByRole('heading', { level: 1, name: 'My Hockey' }),
    ).toBeVisible();
    await expect(page).toHaveURL(/#\/(\?|$)/);
    expect(await page.evaluate(() => window.history.length)).toBe(
      historyLength + 1,
    );

    await page.goBack();
    await expect(page).toHaveURL(/#\/leagues(\?|$)/);
  });

  signedInTest(
    'HOME-HUB-04 Verify: with the AHL picked on the Leagues page, the NHL card still reads NHL standings',
    async ({ page, context }) => {
      await routeAccountApi(context, [
        favoriteTeam('TOR', { isPrimary: true }),
      ]);
      await routeHockeyApi(page);
      const ahlRequests = await routeAhlApi(page);
      await openHome(page, './#/?league=ahl');

      const card = teamCard(page);
      await expect(
        card.getByRole('heading', { name: 'Toronto Maple Leafs' }),
      ).toBeVisible();
      await expect(card).toContainText('12-8-3 · 27 pts · 5th in NHL');
      expect(ahlRequests).not.toContain('/team/schedule/TOR');
    },
  );
});

for (const view of VIEWS) {
  const { width, height, colorScheme } = view;
  test.describe(`home screenshots at ${width} ${colorScheme}`, () => {
    test.use({ viewport: { width, height }, colorScheme });

    signedInTest(
      `HOME-HUB-04 Verify: home with favorites and the open title dropdown fit at ${width} ${colorScheme}`,
      async ({ page, context }, testInfo) => {
        await routeAccountApi(context, [
          favoriteTeam('TOR', { isPrimary: true }),
          favoriteTeam('MTL'),
        ]);
        await routeHockeyApi(page);
        await openHome(page);
        await expect(sectionHeading(page, 'Up next')).toBeVisible();
        expect(
          await page.evaluate(() => document.documentElement.scrollWidth),
        ).toBeLessThanOrEqual(width);
        await attachScreenshot(
          page,
          testInfo,
          `favorites-${width}-${colorScheme}`,
        );

        await seasonButton(page).click();
        await expect(
          page.getByRole('listbox', { name: 'Select season' }),
        ).toBeVisible();
        await attachScreenshot(
          page,
          testInfo,
          `dropdown-${width}-${colorScheme}`,
        );
      },
    );

    test(`HOME-HUB-04 Verify: the signed-out invitation fits at ${width} ${colorScheme}`, async ({
      page,
    }, testInfo) => {
      await routeHockeyApi(page);
      await openHome(page);
      await expect(main(page).getByText(SIGN_IN_INVITE)).toBeVisible();
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
      ).toBeLessThanOrEqual(width);
      await attachScreenshot(
        page,
        testInfo,
        `signed-out-${width}-${colorScheme}`,
      );
    });

    signedInTest(
      `HOME-HUB-04 Verify: the no-favorites invitation fits at ${width} ${colorScheme}`,
      async ({ page, context }, testInfo) => {
        await routeAccountApi(context, []);
        await routeHockeyApi(page);
        await openHome(page);
        await expect(main(page).getByText(PICK_INVITE)).toBeVisible();
        await attachScreenshot(
          page,
          testInfo,
          `no-favorites-${width}-${colorScheme}`,
        );
      },
    );
  });
}
