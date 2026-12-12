const { test, expect } = await import(process.env.SPOTTER_TEST_MODULE);
import { accountResponses, token } from '../src/test/fixtures/account.mjs';
import { routeAhlApi } from '../src/test/fixtures/ahlLeague.mjs';

// The home favorite team card. The account, the standings, the favorite's
// schedule and the playoff odds are synthetic; every other home call falls
// through to Spotter's recorded fixtures. The clock is pinned so the season,
// the off-season and the draft lottery date are known.
test.use({ spotterSession: 'anonymous', timezoneId: 'America/Toronto' });

const API = 'http://api.spotter.test';
const tokenKey = 'rinkquest-auth-token';

/** Mid-season: the 2026-27 season, Toronto 23 games in. */
const MID_SEASON = '2026-12-12T17:00:00Z';

// apiClient retries a 500 three times (1s, 2s, 4s) before a section errors.
const ERROR_TIMEOUT = { timeout: 15_000 };

const signedInTest = test.extend({
  storageState: async ({ baseURL, colorScheme }, use) => {
    await use({
      cookies: [],
      origins: [
        {
          origin: new URL(baseURL).origin,
          localStorage: [
            { name: tokenKey, value: token },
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

/**
 * Synthetic account API with the given favorite teams. Returns the account;
 * set `account.favorites` to change what the next load sees.
 */
async function routeAccountApi(context, favorites) {
  const account = { favorites };
  await context.route(`${API}/api/**`, (route) => {
    const path = new URL(route.request().url()).pathname;
    const response =
      path === '/api/favorites'
        ? { favorites: account.favorites }
        : accountResponses[path];
    return response ? route.fulfill({ json: response }) : route.fallback();
  });
  return account;
}

const TEAMS = {
  TOR: { id: 10, name: 'Toronto Maple Leafs', division: 'Atlantic' },
  MTL: { id: 8, name: 'Montréal Canadiens', division: 'Atlantic' },
  BOS: { id: 6, name: 'Boston Bruins', division: 'Atlantic' },
  TBL: { id: 14, name: 'Tampa Bay Lightning', division: 'Atlantic' },
  CBJ: { id: 29, name: 'Columbus Blue Jackets', division: 'Metropolitan' },
};

/** One standings row; `record` is [wins, losses, otLosses]. */
function standingsRow(triCode, record, leagueSequence, clinchingIndicator) {
  const team = TEAMS[triCode];
  const [wins, losses, otLosses] = record;
  const gamesPlayed = wins + losses + otLosses;
  return {
    teamId: String(team.id),
    teamLogo: `https://assets.nhle.com/logos/nhl/svg/${triCode}_light.svg`,
    name: team.name,
    conferenceName: 'Eastern',
    divisionName: team.division,
    wins,
    losses,
    otLosses,
    points: 2 * wins + otLosses,
    pointPctg: gamesPlayed ? (2 * wins + otLosses) / (2 * gamesPlayed) : 0,
    leagueSequence,
    conferenceSequence: leagueSequence,
    divisionSequence: leagueSequence,
    wildcardSequence: 0,
    clinchingIndicator,
    leagueL10Sequence: leagueSequence,
  };
}

/** Standings with the favorite's record (default 12-8-3, 5th) and its rivals. */
function standings({
  record = [12, 8, 3],
  rank = 5,
  clinchingIndicator = '',
  triCode = 'TOR',
} = {}) {
  const rivals = Object.keys(TEAMS).filter((rival) => rival !== triCode);
  return {
    standings: [
      standingsRow(triCode, record, rank, clinchingIndicator),
      ...rivals.map((rival, index) =>
        standingsRow(rival, [10, 10, 3], rank + index + 1, ''),
      ),
    ],
  };
}

/** A schedule game as `/team/schedule/:triCode` returns it. */
function scheduleGame(gameId, gameTime, homeTeam, awayTeam, score = null) {
  return {
    gameId,
    gameTime,
    gameState: score ? 'OFF' : 'FUT',
    homeTeam,
    awayTeam,
    homeScore: score ? score[0] : null,
    awayScore: score ? score[1] : null,
    periodType: score ? 'REG' : null,
  };
}

/** Toronto mid-season: a final, then BOS at TOR on Dec 13. */
const MID_SEASON_GAMES = [
  scheduleGame(2026020390, '2026-12-10T00:00:00Z', 'TOR', 'MTL', [3, 2]),
  scheduleGame(2026020400, '2026-12-14T00:00:00Z', 'TOR', 'BOS'),
];

function playoffOdds(entries) {
  return {
    simulatedAt: '2026-12-12T08:00:00Z',
    basedOnGamesThrough: '2026-12-11',
    runs: 20000,
    teams: Object.entries(entries).map(([triCode, odds]) => ({
      triCode,
      playoffOdds: odds,
    })),
  };
}

/**
 * Synthetic standings, schedules and odds. Returns the state the routes read,
 * so a test can change it before a reload: `failing` holds the paths that
 * answer 500; odds of null answer 404 (API-TEAMCARD-04 not deployed);
 * `requested` lists the paths asked for.
 */
async function routeHockeyApi(
  page,
  { standingsBody = standings(), schedules = {}, odds = null } = {},
) {
  const api = {
    standingsBody,
    schedules,
    odds,
    failing: new Set(),
    requested: [],
  };
  await page.route(`${API}/**`, (route) => {
    const path = new URL(route.request().url()).pathname;
    api.requested.push(path);
    if (api.failing.has(path)) {
      return route.fulfill({ status: 500, json: { error: 'down' } });
    }
    if (path === '/standings')
      return route.fulfill({ json: api.standingsBody });
    if (path === '/standings/playoff-odds') {
      return api.odds
        ? route.fulfill({ json: api.odds })
        : route.fulfill({ status: 404, json: { error: 'Not found' } });
    }
    const schedule = path.match(/^\/team\/schedule\/([A-Z]{3})$/);
    if (schedule) {
      return route.fulfill({
        json: { games: api.schedules[schedule[1]] ?? [] },
      });
    }
    return route.fallback();
  });
  return api;
}

const teamCard = (page) => page.getByRole('region', { name: 'Your team' });
const upNextHeading = (page) =>
  page.getByRole('heading', { name: 'Up next', exact: true });
const modeChip = (page) => teamCard(page).getByTestId('team-color-chip');

/** Opens home at a pinned time. */
async function openHome(page, time = MID_SEASON) {
  await page.clock.setFixedTime(new Date(time));
  await page.goto('./');
}

/**
 * Waits until the card has asked for the odds (only a card with a team does)
 * and its schedule has been answered, so a hidden card is hidden by its rule
 * and not because it has not rendered yet.
 */
async function waitForCardRequests(api, triCode) {
  await expect
    .poll(() =>
      ['/standings/playoff-odds', `/team/schedule/${triCode}`].every((path) =>
        api.requested.includes(path),
      ),
    )
    .toBe(true);
}

async function expectNoHorizontalScroll(page) {
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
}

/**
 * Every element in the card whose text, fill or visible border uses one of
 * the card's team colors, outside the stripe, badge, rank and chip.
 */
async function findTeamColorLeaks(page) {
  return teamCard(page).evaluate((card) => {
    const cardRoot = card.querySelector('[style*="--team-stripe"]');
    const toRgb = (color) => {
      const probe = document.createElement('span');
      probe.style.color = color;
      document.body.append(probe);
      const rgb = getComputedStyle(probe).color;
      probe.remove();
      return rgb;
    };
    const teamColors = new Set(
      ['--team-stripe', '--team-accent', '--team-secondary'].map((name) =>
        toRgb(getComputedStyle(cardRoot).getPropertyValue(name).trim()),
      ),
    );
    const leaks = [];
    for (const element of [cardRoot, ...cardRoot.querySelectorAll('*')]) {
      if (element.closest('[data-testid^="team-color-"]')) continue;
      const style = getComputedStyle(element);
      const usedColors = [style.color, style.backgroundColor];
      for (const side of ['Top', 'Right', 'Bottom', 'Left']) {
        if (parseFloat(style[`border${side}Width`]) > 0) {
          usedColors.push(style[`border${side}Color`]);
        }
      }
      if (usedColors.some((color) => teamColors.has(color))) {
        leaks.push(element.className || element.tagName);
      }
    }
    return leaks;
  });
}

/** The WCAG contrast of the chip's fill against the card surface. */
async function readChipContrast(page) {
  return modeChip(page).evaluate((chip) => {
    // rgb() channels run 0-255; color(srgb …), from color-mix(), runs 0-1.
    const luminance = (color) => {
      const scale = color.startsWith('color(') ? 1 : 255;
      const [red, green, blue] = color
        .match(/\d*\.?\d+/g)
        .slice(0, 3)
        .map((channel) => {
          const value = Number(channel) / scale;
          return value <= 0.03928
            ? value / 12.92
            : ((value + 0.055) / 1.055) ** 2.4;
        });
      return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
    };
    const cardRoot = chip.closest('[style*="--team-stripe"]');
    const [lighter, darker] = [
      luminance(getComputedStyle(chip).backgroundColor),
      luminance(getComputedStyle(cardRoot).backgroundColor),
    ].sort((first, second) => second - first);
    return (lighter + 0.05) / (darker + 0.05);
  });
}

/** Tampa Bay 29th in the league (9.5% at No. 1), four spots from the bottom. */
async function routeTankingTeam(page, context, { rank = 29, odds = 12 } = {}) {
  await routeAccountApi(context, [favoriteTeam('TBL')]);
  return routeHockeyApi(page, {
    standingsBody: standings({ triCode: 'TBL', rank, record: [8, 15, 3] }),
    schedules: {
      TBL: [scheduleGame(2026020403, '2026-12-14T00:00:00Z', 'TBL', 'BOS')],
    },
    odds: playoffOdds({ TBL: odds }),
  });
}

test.describe('favorite team card', () => {
  test.use({ viewport: { width: 1280, height: 900 } });

  signedInTest(
    'TEAMCARD-01 Verify: the card sits above Up next with the record, rank and next game @critical',
    async ({ page, context }) => {
      await routeAccountApi(context, [
        favoriteTeam('TOR'),
        favoriteTeam('MTL', { since: '2026-11-01T00:00:00.000Z' }),
      ]);
      await routeHockeyApi(page, { schedules: { TOR: MID_SEASON_GAMES } });
      await openHome(page);

      const card = teamCard(page);
      await expect(
        card.getByRole('heading', { name: 'Toronto Maple Leafs' }),
      ).toBeVisible();
      await expect(card).toContainText('12-8-3 · 27 pts · 5th in NHL');
      await expect(
        card.getByRole('link', { name: /Toronto Maple Leafs/ }),
      ).toHaveAttribute('href', /#\/team\/TOR$/);
      const nextGame = card.getByRole('link', { name: /TOR vs BOS/ });
      await expect(nextGame).toHaveAttribute(
        'href',
        /#\/matchup\?teamA=BOS&teamB=TOR&game=2026020400$/,
      );

      await expect(upNextHeading(page)).toBeVisible();
      const cardBox = await card.boundingBox();
      const upNextBox = await upNextHeading(page).boundingBox();
      expect(cardBox.y + cardBox.height).toBeLessThanOrEqual(upNextBox.y);
      const introBox = await page
        .getByRole('heading', { level: 1, name: /at a glance/ })
        .boundingBox();
      expect(cardBox.y).toBeGreaterThan(introBox.y);
    },
  );

  signedInTest(
    'TEAMCARD-01 Verify: the card follows the primary team, else the first Diehard',
    async ({ page, context }) => {
      const favorites = [
        favoriteTeam('MTL', { since: '2025-01-01T00:00:00.000Z' }),
        favoriteTeam('BOS', { tier: 'diehard' }),
        favoriteTeam('TOR', { isPrimary: true }),
      ];
      const account = await routeAccountApi(context, favorites);
      await routeHockeyApi(page, {
        schedules: { TOR: MID_SEASON_GAMES, BOS: MID_SEASON_GAMES },
      });
      await openHome(page);
      await expect(
        teamCard(page).getByRole('heading', { name: 'Toronto Maple Leafs' }),
      ).toBeVisible();

      account.favorites = [favorites[0], favorites[1]];
      await page.reload();
      await expect(
        teamCard(page).getByRole('heading', { name: 'Boston Bruins' }),
      ).toBeVisible();
    },
  );

  test('TEAMCARD-01 Verify: signed out there is no card, only the Up next sign-in prompt', async ({
    page,
  }) => {
    await routeHockeyApi(page);
    await openHome(page);
    await expect(upNextHeading(page)).toBeVisible();
    await expect(
      page.getByText(
        'Sign in to follow your teams and see their next games here.',
      ),
    ).toBeVisible();
    await expect(teamCard(page)).toHaveCount(0);
  });

  signedInTest(
    'TEAMCARD-01 Verify: no card without an NHL favorite or in the AHL view',
    async ({ page, context }) => {
      const account = await routeAccountApi(context, [
        favoriteTeam('TOR', { league: 'ahl', isPrimary: true }),
      ]);
      const api = await routeHockeyApi(page);
      await openHome(page);
      await expect(
        page.getByRole('button', { name: 'Simulate the draft lottery' }),
      ).toBeVisible();
      await expect(teamCard(page)).toHaveCount(0);
      expect(api.requested).not.toContain('/standings/playoff-odds');

      account.favorites = [favoriteTeam('TOR')];
      await routeAhlApi(page);
      await page.goto('./#/?league=ahl');
      await expect(
        page
          .getByRole('group', { name: 'League' })
          .first()
          .getByRole('button', { name: 'AHL' }),
      ).toHaveAttribute('aria-pressed', 'true');
      await expect(
        page.getByRole('heading', { level: 1, name: /at a glance/ }),
      ).toBeVisible();
      await expect(teamCard(page)).toHaveCount(0);
    },
  );

  signedInTest(
    'TEAMCARD-01 Verify: a playoff team is shown mid-series and hidden once eliminated',
    async ({ page, context }) => {
      await routeAccountApi(context, [favoriteTeam('TOR')]);
      const regularSeason = [
        scheduleGame(2025021300, '2026-04-16T23:00:00Z', 'TOR', 'MTL', [3, 1]),
      ];
      const firstThree = [
        scheduleGame(2025030111, '2026-04-19T23:00:00Z', 'BOS', 'TOR', [3, 1]),
        scheduleGame(2025030112, '2026-04-21T23:00:00Z', 'BOS', 'TOR', [2, 4]),
        scheduleGame(2025030113, '2026-04-23T23:00:00Z', 'TOR', 'BOS', [1, 2]),
      ];
      const playoffStandings = standings({
        record: [45, 28, 9],
        clinchingIndicator: 'x',
      });
      const api = await routeHockeyApi(page, {
        standingsBody: playoffStandings,
        schedules: {
          TOR: [
            ...regularSeason,
            ...firstThree,
            scheduleGame(2025030114, '2026-04-25T23:00:00Z', 'TOR', 'BOS'),
          ],
        },
        odds: playoffOdds({ TOR: 100 }),
      });
      await openHome(page, '2026-04-24T16:00:00Z');
      await expect(
        teamCard(page).getByRole('heading', { name: 'Toronto Maple Leafs' }),
      ).toBeVisible();

      // Boston wins games 4 and 5 and takes the series 4-1.
      api.schedules = {
        TOR: [
          ...regularSeason,
          ...firstThree,
          scheduleGame(
            2025030114,
            '2026-04-25T23:00:00Z',
            'TOR',
            'BOS',
            [0, 3],
          ),
          scheduleGame(
            2025030115,
            '2026-04-27T23:00:00Z',
            'BOS',
            'TOR',
            [5, 2],
          ),
        ],
      };
      api.odds = playoffOdds({ TOR: 0 });
      api.requested.length = 0;
      await page.clock.setFixedTime(new Date('2026-04-28T16:00:00Z'));
      await page.reload();
      await waitForCardRequests(api, 'TOR');
      await expect(teamCard(page)).toHaveCount(0);
    },
  );

  signedInTest(
    'TEAMCARD-01 Verify: a team that missed the playoffs keeps its Lottery card through the lottery day and loses it the day after',
    async ({ page, context }) => {
      await routeAccountApi(context, [favoriteTeam('TOR')]);
      const api = await routeHockeyApi(page, {
        standingsBody: standings({
          record: [28, 44, 10],
          rank: 31,
          clinchingIndicator: 'e',
        }),
        schedules: {
          TOR: [
            scheduleGame(
              2025021300,
              '2026-04-16T23:00:00Z',
              'TOR',
              'MTL',
              [1, 4],
            ),
          ],
        },
        odds: playoffOdds({ TOR: 0 }),
      });

      // The 2025-26 draft lottery is on May 5, 2026.
      await openHome(page, '2026-05-05T22:00:00Z');
      const card = teamCard(page);
      await expect(modeChip(page)).toHaveText('Lottery');
      await expect(card).toContainText('0% playoff odds · Estimates');
      await expect(card).toContainText('No games scheduled');

      api.requested.length = 0;
      await page.clock.setFixedTime(new Date('2026-05-06T14:00:00Z'));
      await page.reload();
      await waitForCardRequests(api, 'TOR');
      await expect(teamCard(page)).toHaveCount(0);
    },
  );

  signedInTest(
    'TEAMCARD-01 Verify: 25% playoff odds read Lottery and 26% Playoff race',
    async ({ page, context }) => {
      await routeAccountApi(context, [favoriteTeam('TOR')]);
      const api = await routeHockeyApi(page, {
        schedules: { TOR: MID_SEASON_GAMES },
        odds: playoffOdds({ TOR: 25 }),
      });
      await openHome(page);
      await expect(modeChip(page)).toHaveText('Lottery');
      await expect(teamCard(page)).toContainText(
        '25% playoff odds · Estimates',
      );

      api.odds = playoffOdds({ TOR: 26 });
      await page.reload();
      await expect(modeChip(page)).toHaveText('Playoff race');
      await expect(teamCard(page)).toContainText(
        '26% playoff odds · Estimates',
      );
    },
  );

  signedInTest(
    'TEAMCARD-01 Verify: early-season odds are labeled Projections through the 10th game',
    async ({ page, context }) => {
      await routeAccountApi(context, [favoriteTeam('TOR')]);
      await routeHockeyApi(page, {
        standingsBody: standings({ record: [6, 3, 1] }),
        schedules: { TOR: MID_SEASON_GAMES },
        odds: playoffOdds({ TOR: 61.4 }),
      });
      await openHome(page, '2026-10-30T16:00:00Z');
      await expect(modeChip(page)).toHaveText('Playoff race');
      await expect(teamCard(page)).toContainText(
        '61% playoff odds · Projections',
      );
    },
  );

  signedInTest(
    'TEAMCARD-01 Verify: without odds the card is neutral, with the header and next game only',
    async ({ page, context }) => {
      await routeAccountApi(context, [favoriteTeam('TOR')]);
      const api = await routeHockeyApi(page, {
        schedules: { TOR: MID_SEASON_GAMES },
      });
      await openHome(page);
      const card = teamCard(page);
      await expect(
        card.getByRole('link', { name: /TOR vs BOS/ }),
      ).toBeVisible();
      await expect(card).toContainText('12-8-3 · 27 pts · 5th in NHL');
      expect(api.requested).toContain('/standings/playoff-odds');
      await expect(modeChip(page)).toHaveCount(0);
      await expect(card).not.toContainText('playoff odds');
      await expect(card.getByRole('alert')).toHaveCount(0);
    },
  );

  signedInTest(
    'TEAMCARD-01 Verify: a failed schedule shows only the card error while Up next stays, and Try again recovers it',
    async ({ page, context }) => {
      await routeAccountApi(context, [
        favoriteTeam('TOR', { isPrimary: true }),
        favoriteTeam('MTL'),
      ]);
      const api = await routeHockeyApi(page, {
        schedules: {
          TOR: MID_SEASON_GAMES,
          MTL: [scheduleGame(2026020401, '2026-12-14T00:30:00Z', 'MTL', 'OTT')],
        },
      });
      api.failing.add('/team/schedule/TOR');
      await openHome(page);

      const error = teamCard(page)
        .getByRole('alert')
        .filter({ hasText: "Couldn't load your team's schedule." });
      await expect(error).toBeVisible(ERROR_TIMEOUT);
      await expect(
        page.getByRole('link', { name: /MTL vs OTT/ }),
      ).toBeVisible();
      await expect(
        page.getByRole('button', { name: 'Simulate the draft lottery' }),
      ).toBeVisible();

      api.failing.delete('/team/schedule/TOR');
      await error.getByRole('button', { name: 'Try again' }).click();
      await expect(
        teamCard(page).getByRole('link', { name: /TOR vs BOS/ }),
      ).toBeVisible();
      await expect(error).toHaveCount(0);
    },
  );

  signedInTest(
    'TEAMCARD-01 Verify: failed standings show the card error and Try again reloads them',
    async ({ page, context }) => {
      await routeAccountApi(context, [favoriteTeam('TOR')]);
      const api = await routeHockeyApi(page, {
        schedules: { TOR: MID_SEASON_GAMES },
      });
      api.failing.add('/standings');
      await openHome(page);

      const error = teamCard(page)
        .getByRole('alert')
        .filter({ hasText: "Couldn't load standings." });
      await expect(error).toBeVisible(ERROR_TIMEOUT);
      await expect(upNextHeading(page)).toBeVisible();

      api.failing.delete('/standings');
      await error.getByRole('button', { name: 'Try again' }).click();
      await expect(teamCard(page)).toContainText(
        '12-8-3 · 27 pts · 5th in NHL',
      );
      await expect(error).toHaveCount(0);
    },
  );
  signedInTest(
    'TEAMCARD-03 Verify: tanking mode shows the lottery spot and first-pick odds the lottery board shows',
    async ({ page, context }) => {
      await routeTankingTeam(page, context);
      await openHome(page);
      const card = teamCard(page);
      await expect(modeChip(page)).toHaveText('Lottery');
      await expect(card).toContainText(
        'Lottery spot No. 4 · 9.5% odds at No. 1',
      );
      const board = page.locator('#draft-lottery');
      await expect(board).toContainText('Tampa Bay Lightning');
      await expect(board).toContainText('9.5%');
      expect(await findTeamColorLeaks(page)).toEqual([]);
    },
  );

  signedInTest(
    'TEAMCARD-03 Verify: a tanking team in a playoff spot is not in the lottery right now',
    async ({ page, context }) => {
      await routeTankingTeam(page, context, { rank: 5 });
      await openHome(page);
      await expect(modeChip(page)).toHaveText('Lottery');
      await expect(teamCard(page)).toContainText(
        'Not in the lottery right now',
      );
      await expect(teamCard(page)).not.toContainText('odds at No. 1');
    },
  );

  signedInTest(
    'TEAMCARD-03 Verify: Lottery board scrolls to the home draft lottery section',
    async ({ page, context }) => {
      await routeTankingTeam(page, context);
      await openHome(page);
      await teamCard(page)
        .getByRole('button', { name: 'Lottery board ↓' })
        .click();
      await expect(page.locator('#draft-lottery')).toBeInViewport();
    },
  );

  signedInTest(
    'TEAMCARD-03 Verify: playoff mode has no lottery section',
    async ({ page, context }) => {
      await routeTankingTeam(page, context, { odds: 40 });
      await openHome(page);
      await expect(modeChip(page)).toHaveText('Playoff race');
      await expect(teamCard(page)).not.toContainText('Lottery spot');
    },
  );
});

for (const width of [375, 1280]) {
  for (const colorScheme of ['light', 'dark']) {
    test.describe(`${width} ${colorScheme}`, () => {
      test.use({ viewport: { width, height: 900 }, colorScheme });

      signedInTest(
        'TEAMCARD-01 Verify: team color only on the stripe, badge, rank and chip, with no horizontal scroll',
        async ({ page, context }) => {
          await routeAccountApi(context, [favoriteTeam('CBJ')]);
          await routeHockeyApi(page, {
            standingsBody: standings({ triCode: 'CBJ' }),
            schedules: {
              CBJ: [
                scheduleGame(2026020402, '2026-12-14T00:00:00Z', 'CBJ', 'BOS'),
              ],
            },
            odds: playoffOdds({ CBJ: 40 }),
          });
          await openHome(page);
          await expect(page.locator('html')).toHaveAttribute(
            'data-theme',
            colorScheme,
          );
          await expect(modeChip(page)).toHaveText('Playoff race');
          await expect(
            teamCard(page).getByRole('heading', {
              name: 'Columbus Blue Jackets',
            }),
          ).toBeVisible();

          expect(await findTeamColorLeaks(page)).toEqual([]);
          const stripe = teamCard(page).getByTestId('team-color-stripe');
          await expect(stripe).toBeVisible();
          await expectNoHorizontalScroll(page);
        },
      );

      signedInTest(
        'TEAMCARD-01 Verify: a white secondary falls back to a tonal chip that stands out from the card',
        async ({ page, context }) => {
          await routeAccountApi(context, [favoriteTeam('TBL')]);
          await routeHockeyApi(page, {
            standingsBody: standings({ triCode: 'TBL' }),
            schedules: {
              TBL: [
                scheduleGame(2026020403, '2026-12-14T00:00:00Z', 'TBL', 'BOS'),
              ],
            },
            odds: playoffOdds({ TBL: 12 }),
          });
          await openHome(page);
          await expect(modeChip(page)).toHaveText('Lottery');
          expect(await readChipContrast(page)).toBeGreaterThanOrEqual(3);
          await expectNoHorizontalScroll(page);
        },
      );
      signedInTest(
        'TEAMCARD-03 Verify: tanking-mode card screenshot with no horizontal scroll',
        async ({ page, context }, testInfo) => {
          await routeTankingTeam(page, context);
          await openHome(page);
          await expect(teamCard(page)).toContainText('odds at No. 1');
          await expectNoHorizontalScroll(page);
          await testInfo.attach(`tanking-${width}-${colorScheme}`, {
            body: await teamCard(page).screenshot(),
            contentType: 'image/png',
          });
        },
      );
    });
  }
}
