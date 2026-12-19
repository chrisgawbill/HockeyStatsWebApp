const { test, expect } = await import(process.env.SPOTTER_TEST_MODULE);
import { accountResponses, token } from '../src/test/fixtures/account.mjs';
import { routeAhlApi } from '../src/test/fixtures/ahlLeague.mjs';
import {
  expectLeague,
  openLeaguesPage,
} from '../src/test/fixtures/leaguePicker.mjs';

// GAME-LINK-01: game links name their game's league (`?gameLeague=`), so an
// NHL game opened from home loads as an NHL game even when this device last
// picked the AHL on the Leagues page, and that choice stays. The account,
// standings, Toronto's schedule and the game are synthetic; every
// `league=ahl` call is answered from the synthetic AHL league.
test.use({ spotterSession: 'anonymous', timezoneId: 'America/Toronto' });

const API = 'http://api.spotter.test';
const NOW = '2026-12-12T17:00:00Z';
const GAME_ID = 2026020390;
const REMEMBERED_LEAGUE_KEY = 'hockeystats:league';

/** Signed in, with the AHL remembered as the device's league. */
const ahlPickedTest = test.extend({
  storageState: async ({ baseURL, colorScheme }, use) => {
    await use({
      cookies: [],
      origins: [
        {
          origin: new URL(baseURL).origin,
          localStorage: [
            { name: 'rinkquest-auth-token', value: token },
            { name: 'theme', value: colorScheme },
            { name: REMEMBERED_LEAGUE_KEY, value: 'ahl' },
          ],
        },
      ],
    });
  },
});

const TORONTO_FINAL = {
  gameId: GAME_ID,
  gameTime: '2026-12-10T00:00:00Z',
  gameState: 'OFF',
  homeTeam: 'TOR',
  awayTeam: 'MTL',
  homeScore: 3,
  awayScore: 2,
  periodType: 'REG',
};

function boxscoreTeam(id, abbrev, name, score) {
  return {
    id,
    abbrev,
    commonName: { default: name },
    score,
    sog: 30,
    logo: '',
    darkLogo: '',
  };
}

const BOXSCORE = {
  id: GAME_ID,
  gameState: 'OFF',
  gameDate: '2026-12-09',
  startTimeUTC: TORONTO_FINAL.gameTime,
  venue: { default: 'Scotiabank Arena' },
  homeTeam: boxscoreTeam(10, 'TOR', 'Maple Leafs', 3),
  awayTeam: boxscoreTeam(8, 'MTL', 'Canadiens', 2),
  periodDescriptor: { number: 3, periodType: 'REG' },
  gameOutcome: { lastPeriodType: 'REG' },
};

/** The account API with an NHL Maple Leafs favorite. */
async function routeAccountApi(context) {
  await context.route(`${API}/api/**`, (route) => {
    const path = new URL(route.request().url()).pathname;
    const response =
      path === '/api/favorites'
        ? {
            favorites: [
              {
                league: 'nhl',
                triCode: 'TOR',
                since: '2026-10-01T00:00:00.000Z',
                pushMuted: false,
                tier: 'fan',
                label: null,
                isPrimary: true,
              },
            ],
            trimNotices: [],
          }
        : accountResponses[path];
    return response ? route.fulfill({ json: response }) : route.fallback();
  });
}

/**
 * Synthetic NHL data for home and the game; returns the league each request
 * for the game's box score asked for (null for none, which is the NHL).
 */
async function routeNhlApi(page) {
  const boxscoreLeagues = [];
  await page.route(`${API}/**`, (route) => {
    const url = new URL(route.request().url());
    const path = url.pathname;
    if (path === `/schedule/${GAME_ID}`) {
      boxscoreLeagues.push(url.searchParams.get('league'));
    }
    if (url.searchParams.get('league') === 'ahl') return route.fallback();
    if (path === '/standings')
      return route.fulfill({ json: { standings: [] } });
    if (path === '/standings/playoff-odds') {
      return route.fulfill({ status: 404, json: { error: 'Not found' } });
    }
    const schedule = path.match(/^\/team\/schedule\/([A-Z]{3})$/);
    if (schedule) {
      return route.fulfill({
        json: { games: schedule[1] === 'TOR' ? [TORONTO_FINAL] : [] },
      });
    }
    if (/^\/team\/(prospects|injuries)\//.test(path)) {
      return route.fulfill({
        json: { updatedAt: null, source: 'espn', prospects: [], players: [] },
      });
    }
    if (path === `/schedule/${GAME_ID}`) {
      return route.fulfill({ json: BOXSCORE });
    }
    if (path === `/schedule/landing/${GAME_ID}`) {
      return route.fulfill({
        json: {
          id: GAME_ID,
          gameState: 'OFF',
          summary: { scoring: [], threeStars: [] },
        },
      });
    }
    if (path === `/schedule/playbyplay/${GAME_ID}`) {
      return route.fulfill({ status: 404, json: { error: 'Not found' } });
    }
    return route.fallback();
  });
  // Registered last, so it answers AHL calls first and falls back for the rest.
  await routeAhlApi(page);
  return boxscoreLeagues;
}

const gameHeading = (page) => page.getByRole('heading', { name: 'MTL at TOR' });

test.describe('game links name their league', () => {
  ahlPickedTest(
    'GAME-LINK-01 Verify: with the AHL picked, a Last results game on home opens as an NHL game, and the Leagues page stays on the AHL @critical',
    async ({ page, context }) => {
      await routeAccountApi(context);
      const boxscoreLeagues = await routeNhlApi(page);
      await page.clock.setFixedTime(new Date(NOW));
      await page.goto('./');
      await expect(page).toHaveURL(/league=ahl/);

      await page
        .getByRole('main')
        .getByRole('link', { name: /3–2 vs MTL/ })
        .click();

      await expect(page).toHaveURL(/#\/game\/2026020390\?.*gameLeague=nhl/);
      await expect(gameHeading(page)).toBeAttached();
      await expect(page.getByText('Game data unavailable.')).toHaveCount(0);
      expect(boxscoreLeagues.length).toBeGreaterThan(0);
      expect(boxscoreLeagues.every((league) => league === null)).toBe(true);
      expect(
        await page.evaluate(
          (key) => localStorage.getItem(key),
          REMEMBERED_LEAGUE_KEY,
        ),
      ).toBe('ahl');

      await openLeaguesPage(page);
      await expectLeague(page, 'AHL');
    },
  );

  ahlPickedTest(
    'GAME-LINK-01 Verify: a shared NHL game link opens the NHL game on a device that last picked the AHL',
    async ({ page, context }) => {
      await routeAccountApi(context);
      const boxscoreLeagues = await routeNhlApi(page);
      await page.clock.setFixedTime(new Date(NOW));
      await page.goto(`./#/game/${GAME_ID}?gameLeague=nhl`);

      await expect(gameHeading(page)).toBeAttached();
      await expect(page.getByText('Game data unavailable.')).toHaveCount(0);
      expect(boxscoreLeagues.every((league) => league === null)).toBe(true);
    },
  );
});
