const { test, expect } = await import(process.env.SPOTTER_TEST_MODULE);
import { accountResponses, token } from '../src/test/fixtures/account.mjs';
import {
  SEASON as AHL_SEASON,
  routeAhlApi,
} from '../src/test/fixtures/ahlLeague.mjs';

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
 * set `account.favorites` to change what the next load sees. PUT and DELETE
 * `/api/favorites/:triCode/primary` set and clear the primary team (each
 * call listed in `primaryRequests`); with `failPrimary` they answer 404.
 * DELETE `/api/favorites/:triCode` unfavorites.
 */
async function routeAccountApi(context, favorites) {
  const account = { favorites, failPrimary: false, primaryRequests: [] };
  await context.route(`${API}/api/**`, (route) => {
    const method = route.request().method();
    const url = new URL(route.request().url());
    const path = url.pathname;
    const primary = path.match(/^\/api\/favorites\/([A-Z]{3})\/primary$/);
    if (primary) {
      account.primaryRequests.push(`${method} ${primary[1]}${url.search}`);
      if (account.failPrimary) {
        return route.fulfill({ status: 404, json: { error: 'Not found' } });
      }
      // One primary per league (API-HUB-01).
      const league = url.searchParams.get('league') ?? 'nhl';
      account.favorites = account.favorites.map((team) => {
        if (team.league !== league) return team;
        return {
          ...team,
          isPrimary:
            method === 'PUT'
              ? team.triCode === primary[1]
              : team.isPrimary && team.triCode !== primary[1],
        };
      });
      return route.fulfill({ json: { favorites: account.favorites } });
    }
    const favorite = path.match(/^\/api\/favorites\/([A-Z]{3})$/);
    if (favorite && method === 'DELETE') {
      account.favorites = account.favorites.filter(
        (team) => team.triCode !== favorite[1],
      );
      return route.fulfill({ json: { favorites: account.favorites } });
    }
    const response =
      path === '/api/favorites'
        ? { favorites: account.favorites }
        : accountResponses[path];
    return response ? route.fulfill({ json: response }) : route.fallback();
  });
  return account;
}

const TEAMS = {
  TOR: { name: 'Toronto Maple Leafs', division: 'Atlantic' },
  MTL: { name: 'Montréal Canadiens', division: 'Atlantic' },
  BOS: { name: 'Boston Bruins', division: 'Atlantic' },
  TBL: { name: 'Tampa Bay Lightning', division: 'Atlantic' },
  CBJ: { name: 'Columbus Blue Jackets', division: 'Metropolitan' },
};

/** The rest of the Eastern Conference, for the TEAMCARD-06 playoff race. */
const EASTERN_TEAMS = {
  ...TEAMS,
  BUF: { name: 'Buffalo Sabres', division: 'Atlantic' },
  DET: { name: 'Detroit Red Wings', division: 'Atlantic' },
  FLA: { name: 'Florida Panthers', division: 'Atlantic' },
  OTT: { name: 'Ottawa Senators', division: 'Atlantic' },
  CAR: { name: 'Carolina Hurricanes', division: 'Metropolitan' },
  NJD: { name: 'New Jersey Devils', division: 'Metropolitan' },
  NYI: { name: 'New York Islanders', division: 'Metropolitan' },
  NYR: { name: 'New York Rangers', division: 'Metropolitan' },
  PHI: { name: 'Philadelphia Flyers', division: 'Metropolitan' },
  PIT: { name: 'Pittsburgh Penguins', division: 'Metropolitan' },
  WSH: { name: 'Washington Capitals', division: 'Metropolitan' },
};

/**
 * One standings row as the API returns it; its `teamId` is the tri-code.
 * `record` is [wins, losses, otLosses].
 */
function standingsRow(triCode, record, leagueSequence, clinchingIndicator) {
  const team = EASTERN_TEAMS[triCode];
  const [wins, losses, otLosses] = record;
  const gamesPlayed = wins + losses + otLosses;
  return {
    teamId: triCode,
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

/**
 * A schedule game as `/team/schedule/:triCode` returns it. A favorite's
 * schedule needs one played game: with only future games the card reads it
 * as before opening night and hides.
 */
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
    teams: Object.entries(entries).map(([triCode, odds]) =>
      typeof odds === 'number'
        ? { triCode, playoffOdds: odds }
        : { triCode, ...odds },
    ),
  };
}

/**
 * Synthetic standings, schedules, odds, prospects and injuries. Returns the
 * state the routes read, so a test can change it before a reload: `failing`
 * holds the paths that answer 500; odds of null answer 404 (API-TEAMCARD-04
 * not deployed); league games of null fall through to the recorded season
 * schedule; a team missing from `prospects` or `injuries` has an empty list;
 * `injuriesDown` makes the injuries route answer 503, as the API does when
 * no source answers; `requested` lists the paths asked for.
 */
async function routeHockeyApi(
  page,
  {
    standingsBody = standings(),
    schedules = {},
    odds = null,
    leagueGames = null,
    prospects = {},
    injuries = {},
  } = {},
) {
  const api = {
    standingsBody,
    schedules,
    odds,
    leagueGames,
    prospects,
    injuries,
    injuriesDown: false,
    failing: new Set(),
    requested: [],
  };
  await page.route(`${API}/**`, (route) => {
    const url = new URL(route.request().url());
    // AHL calls are the synthetic AHL league's, whichever routes came first.
    if (url.searchParams.get('league') === 'ahl') return route.fallback();
    const path = url.pathname;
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
    if (path === '/schedule/' && api.leagueGames) {
      return route.fulfill({ json: { games: api.leagueGames } });
    }
    const teamProspects = path.match(/^\/team\/prospects\/([A-Z]{3})$/);
    if (teamProspects) {
      return route.fulfill({
        json: api.prospects[teamProspects[1]] ?? {
          updatedAt: null,
          prospects: [],
        },
      });
    }
    const teamInjuries = path.match(/^\/team\/injuries\/([A-Z]{3})$/);
    if (teamInjuries) {
      if (api.injuriesDown) {
        return route.fulfill({
          status: 503,
          json: { error: 'Injury data is unavailable right now.' },
        });
      }
      return route.fulfill({
        json: api.injuries[teamInjuries[1]] ?? {
          updatedAt: '2026-12-12T12:00:00.000Z',
          source: 'espn',
          players: [],
        },
      });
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

/** The viewport y of the sticky app bar's bottom edge. */
const readAppBarBottom = (page) =>
  page.evaluate(
    () => document.querySelector('.ds-app-bar').getBoundingClientRect().bottom,
  );

/** Scrolls the page so the element's top sits `top` px from the viewport top. */
/**
 * Records the element's top on screen as it is pressed, so a late layout
 * shift between reading it and clicking cannot skew the comparison.
 */
async function recordScreenTopOnPress(locator) {
  await locator.evaluate((element) => {
    element.addEventListener(
      'pointerdown',
      () => {
        element.dataset.topOnPress = String(
          element.getBoundingClientRect().top,
        );
      },
      { once: true, capture: true },
    );
  });
  return async () =>
    Number(
      await locator
        .page()
        .evaluate(
          () =>
            document.querySelector('[data-top-on-press]')?.dataset.topOnPress,
        ),
    );
}
async function scrollElementTo(locator, top) {
  await locator.evaluate((element, wantedTop) => {
    window.scrollBy({
      top: element.getBoundingClientRect().top - wantedTop,
      behavior: 'instant',
    });
  }, top);
}
const upNextHeading = (page) =>
  page.getByRole('heading', { name: 'Up next', exact: true });
const modeChip = (page) => teamCard(page).getByTestId('team-color-chip');
const playoffOutlook = (page) =>
  teamCard(page).getByRole('region', { name: 'Playoff odds' });
/** One figure in the odds row, found by its label. */
const outlookValue = (page, label) =>
  playoffOutlook(page)
    .locator('div', { has: page.getByText(label, { exact: true }) })
    .locator('dd');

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

/**
 * A full-size lottery race with Tampa Bay 5th in the league: the 16 teams
 * with lottery odds are the 15 other Eastern teams (17th to 31st) and a
 * Western 32nd, so Tampa Bay is outside the lottery list.
 */
function standingsWithTampaInPlayoffSpot() {
  const others = Object.keys(EASTERN_TEAMS).filter((team) => team !== 'TBL');
  return {
    standings: [
      standingsRow('TBL', [16, 8, 3], 5, ''),
      ...others.map((team, index) =>
        standingsRow(team, [10, 13, 3], 17 + index, ''),
      ),
      {
        ...standingsRow('BOS', [6, 18, 3], 32, ''),
        teamId: 'DAL',
        name: 'Dallas Stars',
        conferenceName: 'Western',
        divisionName: 'Central',
      },
    ],
  };
}

/** Tampa Bay 29th in the league (9.5% at No. 1), four spots from the bottom. */
async function routeTankingTeam(
  page,
  context,
  {
    rank = 29,
    odds = 12,
    standingsBody = standings({ triCode: 'TBL', rank, record: [8, 15, 3] }),
    prospects = {},
  } = {},
) {
  await routeAccountApi(context, [favoriteTeam('TBL')]);
  return routeHockeyApi(page, {
    standingsBody,
    prospects,
    schedules: {
      TBL: [
        scheduleGame(2026020391, '2026-12-10T00:00:00Z', 'TBL', 'MTL', [2, 3]),
        scheduleGame(2026020403, '2026-12-14T00:00:00Z', 'TBL', 'BOS'),
      ],
    },
    odds: playoffOdds({ TBL: odds }),
  });
}

/*
 * TEAMCARD-06 playoff race, Toronto in the Atlantic. Boston, Florida and
 * Tampa Bay hold the Atlantic's top three and four Metropolitan teams hold
 * its top three and a wild card, all with no games left, so Toronto clinches
 * only when no contender can still reach its points (a tie blocks it).
 * Everyone else is far behind.
 */
const RACE_POINTS = {
  BOS: 130,
  FLA: 128,
  TBL: 126,
  CAR: 130,
  NJD: 128,
  NYR: 126,
  WSH: 124,
  TOR: 60,
  MTL: 60,
  BUF: 60,
  DET: 60,
  OTT: 60,
  CBJ: 60,
  NYI: 60,
  PHI: 60,
  PIT: 60,
};

/** Conference standings with the given points; Toronto may carry an NHL clinch mark. */
function raceStandings(points, torontoIndicator = '') {
  const pointsByTeam = { ...RACE_POINTS, ...points };
  const ranked = Object.keys(pointsByTeam).sort(
    (first, second) => pointsByTeam[second] - pointsByTeam[first],
  );
  return {
    standings: ranked.map((triCode, index) => {
      const teamPoints = pointsByTeam[triCode];
      const otLosses = teamPoints % 2;
      const wins = (teamPoints - otLosses) / 2;
      return standingsRow(
        triCode,
        [wins, 78 - wins - otLosses, otLosses],
        index + 1,
        triCode === 'TOR' ? torontoIndicator : '',
      );
    }),
  };
}

/** A league schedule game as `/schedule/` returns it. */
function leagueGame(gameId, gameTime, homeTeam, awayTeam) {
  const date = new Date(gameTime).toLocaleDateString('en-CA', {
    timeZone: 'America/Toronto',
  });
  return {
    gameId,
    date,
    gameTime,
    dayOfWeek: '',
    venue: '',
    homeTeam,
    homeLogo: '',
    homeScore: null,
    awayTeam,
    awayLogo: '',
    awayScore: null,
    broadcasts: [],
    ticketLink: '',
    gameCenter: '',
    isPlayoff: false,
    isPreseason: false,
    gameState: 'FUT',
  };
}

/** Tonight (Dec 12, 7 p.m. in Toronto) and two days later. */
const TONIGHT = '2026-12-13T00:00:00Z';
const LATER = '2026-12-15T00:00:00Z';

/** Toronto hosts Buffalo tonight. */
const TORONTO_TONIGHT = leagueGame(2026020410, TONIGHT, 'TOR', 'BUF');

/** Montréal plays once more, after tonight. */
const MONTREAL_LATER = leagueGame(2026020411, LATER, 'MTL', 'DET');

/** Pittsburgh plays Ottawa tonight and once more. */
const PITTSBURGH_GAMES = [
  leagueGame(2026020412, TONIGHT, 'PIT', 'OTT'),
  leagueGame(2026020413, LATER, 'PIT', 'NYI'),
];

/** Toronto in playoff mode with the given race standings and league games. */
async function routePlayoffRace(
  page,
  context,
  { points, leagueGames, indicator },
) {
  await routeAccountApi(context, [favoriteTeam('TOR')]);
  return routeHockeyApi(page, {
    standingsBody: raceStandings(points, indicator),
    // Toronto's own schedule agrees with the league's: tonight vs Buffalo.
    schedules: {
      TOR: [
        MID_SEASON_GAMES[0],
        scheduleGame(2026020410, TONIGHT, 'TOR', 'BUF'),
      ],
    },
    odds: playoffOdds({ TOR: 80 }),
    leagueGames,
  });
}

/** The strip's line: the text after the clinch marker. */
const clinchStrip = (page) =>
  teamCard(page).locator('p', {
    has: page.getByTestId('team-color-clinch-marker'),
  });

/** Each strip state with its race standings and league games. */
const STRIP_STATES = [
  {
    name: 'a win',
    points: { TOR: 95, MTL: 94 },
    leagueGames: [TORONTO_TONIGHT, MONTREAL_LATER],
    line: 'Clinch tonight: win',
  },
  {
    name: 'one point',
    points: { TOR: 96, MTL: 94 },
    leagueGames: [TORONTO_TONIGHT, MONTREAL_LATER],
    line: 'Clinch tonight: one point',
  },
  {
    name: 'a win plus a rival loss',
    points: { TOR: 95, MTL: 94, PIT: 93 },
    leagueGames: [TORONTO_TONIGHT, MONTREAL_LATER, ...PITTSBURGH_GAMES],
    line: 'Clinch tonight: win + PIT loss',
  },
  {
    name: 'help',
    points: { TOR: 96, MTL: 92, PIT: 92, CBJ: 92 },
    leagueGames: [
      leagueGame(2026020414, TONIGHT, 'MTL', 'DET'),
      MONTREAL_LATER,
      ...PITTSBURGH_GAMES,
      leagueGame(2026020415, TONIGHT, 'CBJ', 'PHI'),
      leagueGame(2026020416, LATER, 'CBJ', 'PHI'),
    ],
    line: 'Clinch tonight: needs help',
  },
];

/** An NHL clinch: the Clinched badge (TEAMCARD-10) takes the strip's place. */
const NHL_CLINCH = {
  points: { TOR: 95, MTL: 94 },
  indicator: 'x',
  leagueGames: [TORONTO_TONIGHT, MONTREAL_LATER],
};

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

  test('TEAMCARD-01 Verify: signed out there is no card, only the sign-in invitation', async ({
    page,
  }) => {
    await routeHockeyApi(page);
    await openHome(page);
    await expect(
      page.getByText(
        'Sign in to pick favorites, and your favorites will show up here.',
      ),
    ).toBeVisible();
    await expect(upNextHeading(page)).toHaveCount(0);
    await expect(teamCard(page)).toHaveCount(0);
  });

  signedInTest(
    'TEAMCARD-01 Verify: no NHL card without an NHL favorite, and an AHL view keeps the NHL card on NHL data',
    async ({ page, context }) => {
      const account = await routeAccountApi(context, [
        favoriteTeam('TOR', { league: 'ahl', isPrimary: true }),
      ]);
      const api = await routeHockeyApi(page);
      await openHome(page);
      await expect(
        page.getByRole('heading', { level: 1, name: 'My Hockey' }),
      ).toBeAttached();
      await expect(teamCard(page)).toHaveCount(0);
      expect(api.requested).not.toContain('/standings/playoff-odds');

      // HOME-HUB-04: home shows the NHL card whatever league the Leagues
      // page has selected, read from NHL standings, not the AHL's.
      account.favorites = [favoriteTeam('TOR')];
      await routeAhlApi(page);
      await page.goto('./#/?league=ahl');
      await expect(
        teamCard(page).getByRole('heading', { name: 'Toronto Maple Leafs' }),
      ).toBeVisible();
      await expect(teamCard(page)).toContainText('5th in NHL');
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
      await expect(card).toContainText('0% playoff odds');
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
      await expect(teamCard(page)).toContainText('25% playoff odds');

      api.odds = playoffOdds({ TOR: 26 });
      await page.reload();
      await expect(modeChip(page)).toHaveText('Playoff race');
      // In playoff mode the odds move to the odds row (TEAMCARD-07), dated
      // with no Estimates label (Product Owner, 2026-12-14).
      await expect(outlookValue(page, 'Playoff odds')).toHaveText('26%');
      await expect(playoffOutlook(page)).toContainText('Updated Fri, Dec 11');
      await expect(teamCard(page)).not.toContainText('Estimates');
    },
  );

  signedInTest(
    'TEAMCARD-01 Verify: early-season odds carry no Projections or Estimates label (Product Owner, 2026-12-14)',
    async ({ page, context }) => {
      await routeAccountApi(context, [favoriteTeam('TOR')]);
      const api = await routeHockeyApi(page, {
        standingsBody: standings({ record: [6, 3, 1] }),
        schedules: { TOR: MID_SEASON_GAMES },
        odds: playoffOdds({ TOR: 21.4 }),
      });
      await openHome(page, '2026-10-30T16:00:00Z');
      await expect(modeChip(page)).toHaveText('Lottery');
      await expect(teamCard(page)).toContainText('21% playoff odds');
      await expect(teamCard(page)).not.toContainText(/Projections|Estimates/);

      api.odds = playoffOdds({ TOR: 61.4 });
      await page.reload();
      await expect(modeChip(page)).toHaveText('Playoff race');
      await expect(playoffOutlook(page)).toContainText('Updated Fri, Dec 11');
      await expect(teamCard(page)).not.toContainText(/Projections|Estimates/);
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
      await expect(upNextHeading(page)).toBeVisible();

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
      expect(await findTeamColorLeaks(page)).toEqual([]);

      // The lottery board is on the Leagues page since HOME-HUB-04.
      await card.getByRole('link', { name: 'Lottery board →' }).click();
      const board = page.locator('#draft-lottery');
      await expect(board).toContainText('Tampa Bay Lightning');
      await expect(board).toContainText('9.5%');
    },
  );

  signedInTest(
    'TEAMCARD-03 Verify: a tanking team in a playoff spot is not in the lottery right now',
    async ({ page, context }) => {
      await routeTankingTeam(page, context, {
        standingsBody: standingsWithTampaInPlayoffSpot(),
      });
      await openHome(page);
      await expect(modeChip(page)).toHaveText('Lottery');
      await expect(teamCard(page)).toContainText(
        'Not in the lottery right now',
      );
      await expect(teamCard(page)).not.toContainText('odds at No. 1');
    },
  );

  signedInTest(
    'HOME-HUB-03 Verify: Lottery board opens the Leagues page, lands the board below the app bar and moves focus to it',
    async ({ page, context }, testInfo) => {
      await page.setViewportSize({ width: 390, height: 600 });
      await routeTankingTeam(page, context);
      await openHome(page);
      await teamCard(page)
        .getByRole('link', { name: 'Lottery board →' })
        .click();
      await expect(page).toHaveURL(/#\/leagues.*#draft-lottery/);
      await expect(page.locator('#draft-lottery')).toContainText(
        'Tampa Bay Lightning',
      );
      const readBoardTop = () =>
        page
          .locator('#draft-lottery')
          .evaluate((board) => board.getBoundingClientRect().top);
      // Waits for the smooth scroll to settle.
      let lastTop = Number.NaN;
      await expect
        .poll(async () => {
          const top = await readBoardTop();
          const isSettled = Math.abs(top - lastTop) < 1;
          lastTop = top;
          return isSettled;
        })
        .toBe(true);

      const appBarBottom = await readAppBarBottom(page);
      expect(lastTop).toBeGreaterThanOrEqual(appBarBottom);
      // The board is the Leagues page's last section: it lands just below
      // the app bar, or as high as it can when the page ends first.
      const isScrolledToEnd = await page.evaluate(
        () =>
          window.scrollY >=
          document.documentElement.scrollHeight - window.innerHeight - 1,
      );
      if (!isScrolledToEnd) expect(lastTop).toBeLessThan(appBarBottom + 40);
      expect(
        await page.evaluate(() =>
          Boolean(document.activeElement?.closest('#draft-lottery')),
        ),
      ).toBe(true);
      await testInfo.attach('lottery-board-below-app-bar', {
        body: await page.screenshot(),
        contentType: 'image/png',
      });
    },
  );

  for (const state of STRIP_STATES) {
    signedInTest(
      `TEAMCARD-06 Verify: the clinch strip reads "${state.line}" for ${state.name}`,
      async ({ page, context }) => {
        await routePlayoffRace(page, context, state);
        await openHome(page);
        await expect(modeChip(page)).toHaveText('Playoff race');
        await expect(clinchStrip(page)).toHaveText(state.line);
        expect(await findTeamColorLeaks(page)).toEqual([]);
      },
    );
  }

  signedInTest(
    'TEAMCARD-06 Verify: an NHL clinch shows the Clinched badge in place of the strip',
    async ({ page, context }) => {
      await routePlayoffRace(page, context, NHL_CLINCH);
      await openHome(page);
      await expect(modeChip(page)).toHaveText('Playoff race');
      await expect(
        teamCard(page).locator('.ds-aero-glass').first(),
      ).toContainText('Clinched');
      await expect(clinchStrip(page)).toHaveCount(0);
      expect(await findTeamColorLeaks(page)).toEqual([]);
    },
  );

  signedInTest(
    'TEAMCARD-06 Verify: no clinch strip when tonight cannot change anything',
    async ({ page, context }) => {
      const api = await routePlayoffRace(page, context, {
        points: { TOR: 95, MTL: 94 },
        leagueGames: [
          leagueGame(2026020417, LATER, 'TOR', 'BUF'),
          MONTREAL_LATER,
        ],
      });
      await openHome(page);
      await expect(modeChip(page)).toHaveText('Playoff race');
      await expect.poll(() => api.requested).toContain('/schedule/');
      await expect(
        teamCard(page).getByRole('link', { name: /TOR vs BUF/ }),
      ).toBeVisible();
      await expect(
        teamCard(page).getByTestId('team-color-clinch-marker'),
      ).toHaveCount(0);
      await expect(teamCard(page)).not.toContainText('Clinch');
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
                scheduleGame(
                  2026020392,
                  '2026-12-10T00:00:00Z',
                  'CBJ',
                  'MTL',
                  [2, 3],
                ),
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
                scheduleGame(
                  2026020392,
                  '2026-12-10T00:00:00Z',
                  'TBL',
                  'MTL',
                  [2, 3],
                ),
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
        'TEAMCARD-06 Verify: clinch strip screenshot with team color only on its marker and no horizontal scroll',
        async ({ page, context }, testInfo) => {
          await routePlayoffRace(page, context, STRIP_STATES[2]);
          await openHome(page);
          await expect(clinchStrip(page)).toHaveText(STRIP_STATES[2].line);
          expect(await findTeamColorLeaks(page)).toEqual([]);
          await expectNoHorizontalScroll(page);
          await testInfo.attach(`clinch-strip-${width}-${colorScheme}`, {
            body: await teamCard(page).screenshot(),
            contentType: 'image/png',
          });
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

// TEAMCARD-02: Make primary in the favorite star's menu, on the team page's
// star since HOME-HUB-04 took the "Your teams" row off home. Home is reached
// by changing the hash, so the page never reloads (a marker on `window`
// would not survive one).
test.describe('choosing the primary team', () => {
  test.use({ viewport: { width: 1280, height: 900 } });

  /** Montréal mid-season: a final, then MTL at DET. */
  const MONTREAL_GAMES = [
    scheduleGame(2026020391, '2026-12-10T00:00:00Z', 'MTL', 'OTT', [4, 1]),
    scheduleGame(2026020401, '2026-12-14T00:00:00Z', 'DET', 'MTL'),
  ];

  /** Toronto (Diehard, so the card's fallback) and Montréal, neither primary. */
  const PRIMARY_FAVORITES = [
    favoriteTeam('TOR', { tier: 'diehard', isPrimary: false }),
    favoriteTeam('MTL', { isPrimary: false }),
  ];

  /** The team page's name for each NHL team id it opens. */
  const TEAM_PAGE_NAMES = { 8: TEAMS.MTL.name, 10: TEAMS.TOR.name };

  /**
   * The team page's own calls, answered with a summary and empty tables. Its
   * schedule asks for a season and reads each game's local `date`.
   */
  async function routeTeamPages(page, schedules) {
    await page.route(`${API}/**`, (route) => {
      const url = new URL(route.request().url());
      if (url.searchParams.get('league') === 'ahl') return route.fallback();
      const path = url.pathname;
      const schedule = path.match(/^\/team\/schedule\/([A-Z]{3})$/);
      if (schedule && url.searchParams.has('season')) {
        const games = (schedules[schedule[1]] ?? []).map((game) => ({
          ...game,
          date: game.gameTime.slice(0, 10),
        }));
        return route.fulfill({ json: { games } });
      }
      const team = path.match(/^\/team\/(\d+)$/);
      if (team) {
        const teamFullName = TEAM_PAGE_NAMES[team[1]] ?? '';
        return route.fulfill({ json: { data: [{ teamFullName }] } });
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

  /**
   * The account on the page, so it answers before AHL routes registered
   * earlier (`?league=ahl` primary calls).
   */
  async function routePrimaryTeams(page, context, favorites) {
    const account = await routeAccountApi(page, favorites);
    const schedules = { TOR: MID_SEASON_GAMES, MTL: MONTREAL_GAMES };
    await routeHockeyApi(page, { schedules });
    await routeTeamPages(page, schedules);
    return account;
  }

  const star = (page, name) =>
    page.getByRole('button', { name: `Fan category and options for ${name}` });
  const menu = (page) => page.getByRole('dialog', { name: /Fan category for/ });
  const primaryButton = (page) =>
    menu(page).getByRole('button', { name: /Make primary|Primary team/ });

  /** Opens a team page at the pinned time and marks the document. */
  async function openTeamPage(page, path, name) {
    await page.clock.setFixedTime(new Date(MID_SEASON));
    await page.goto(`./#/team/${path}`);
    await expect(star(page, name)).toBeVisible();
    await page.evaluate(() => {
      window.notReloaded = true;
    });
  }

  /** Changes the hash and checks the page did not reload. */
  async function goWithoutReload(page, hash) {
    await page.evaluate((nextHash) => {
      window.location.hash = nextHash;
    }, hash);
    expect(await page.evaluate(() => window.notReloaded)).toBe(true);
  }

  async function goHomeWithoutReload(page) {
    await goWithoutReload(page, '#/');
    await expect(teamCard(page)).toBeVisible();
  }

  async function makePrimary(page, name) {
    await star(page, name).click();
    await expect(primaryButton(page)).toHaveText('Make primary');
    await expect(primaryButton(page)).toHaveAttribute('aria-pressed', 'false');
    await primaryButton(page).click();
    await expect(menu(page)).toHaveCount(0);
  }

  /** Opens the star's menu, checks its primary state, and closes it. */
  async function expectPrimaryState(page, name, isPrimary) {
    await star(page, name).click();
    await expect(primaryButton(page)).toHaveText(
      isPrimary ? 'Primary team ✓' : 'Make primary',
    );
    await expect(primaryButton(page)).toHaveAttribute(
      'aria-pressed',
      String(isPrimary),
    );
    await page.keyboard.press('Escape');
    await expect(menu(page)).toHaveCount(0);
  }

  signedInTest(
    'TEAMCARD-02 Verify: Make primary moves the home card to the chosen team, and choosing another switches it, without a reload',
    async ({ page, context }) => {
      const account = await routePrimaryTeams(page, context, PRIMARY_FAVORITES);
      await openTeamPage(page, 'MTL', 'Montréal Canadiens');

      await makePrimary(page, 'Montréal Canadiens');
      await expectPrimaryState(page, 'Montréal Canadiens', true);
      await goHomeWithoutReload(page);
      await expect(
        teamCard(page).getByRole('heading', { name: 'Montréal Canadiens' }),
      ).toBeVisible();

      await goWithoutReload(page, '#/team/TOR');
      await makePrimary(page, 'Toronto Maple Leafs');
      await expectPrimaryState(page, 'Toronto Maple Leafs', true);

      await goHomeWithoutReload(page);
      await expect(
        teamCard(page).getByRole('heading', { name: 'Toronto Maple Leafs' }),
      ).toBeVisible();
      await goWithoutReload(page, '#/team/MTL');
      await expectPrimaryState(page, 'Montréal Canadiens', false);
      expect(account.primaryRequests).toEqual(['PUT MTL', 'PUT TOR']);
    },
  );

  signedInTest(
    'TEAMCARD-02 Verify: a failed save keeps the menu open with the error and rolls the choice back',
    async ({ page, context }) => {
      const account = await routePrimaryTeams(page, context, PRIMARY_FAVORITES);
      account.failPrimary = true;
      await openTeamPage(page, 'MTL', 'Montréal Canadiens');

      await star(page, 'Montréal Canadiens').click();
      await primaryButton(page).click();
      await expect(menu(page).getByRole('alert')).toHaveText(
        "Couldn't save. Try again in a moment.",
      );
      await expect(primaryButton(page)).toHaveText('Make primary');
      await page.keyboard.press('Escape');

      await goHomeWithoutReload(page);
      await expect(
        teamCard(page).getByRole('heading', { name: 'Toronto Maple Leafs' }),
      ).toBeVisible();
    },
  );

  signedInTest(
    'TEAMCARD-02 Verify: the menu works from the keyboard and focus returns to the star',
    async ({ page, context }) => {
      const account = await routePrimaryTeams(page, context, PRIMARY_FAVORITES);
      await openTeamPage(page, 'MTL', 'Montréal Canadiens');

      await star(page, 'Montréal Canadiens').focus();
      await page.keyboard.press('Enter');
      await expect(
        menu(page).getByRole('radio', { name: 'Fan' }),
      ).toBeFocused();
      await page.keyboard.press('Shift+Tab');
      await expect(primaryButton(page)).toBeFocused();
      await page.keyboard.press('Enter');
      await expect(menu(page)).toHaveCount(0);
      await expect(star(page, 'Montréal Canadiens')).toBeFocused();
      expect(account.primaryRequests).toEqual(['PUT MTL']);
      await expectPrimaryState(page, 'Montréal Canadiens', true);
    },
  );

  signedInTest(
    'TEAMCARD-02 Verify: unfavoriting the primary team falls back to the first Diehard',
    async ({ page, context }) => {
      await routePrimaryTeams(page, context, [
        favoriteTeam('TOR', { tier: 'diehard', isPrimary: false }),
        favoriteTeam('MTL', { isPrimary: true }),
      ]);
      await openTeamPage(page, 'MTL', 'Montréal Canadiens');

      await star(page, 'Montréal Canadiens').click();
      await menu(page).getByRole('button', { name: 'Unfavorite' }).click();
      await expect(
        page.getByRole('button', {
          name: 'Favorite Montréal Canadiens for After Action Reports',
        }),
      ).toBeVisible();

      await goHomeWithoutReload(page);
      await expect(
        teamCard(page).getByRole('heading', { name: 'Toronto Maple Leafs' }),
      ).toBeVisible();
    },
  );

  signedInTest(
    'HOME-HUB-05 Verify: Make primary in the AHL keeps the NHL primary, and no Make primary while the API predates the flag',
    async ({ page, context }) => {
      await routeAhlApi(page);
      const account = await routePrimaryTeams(page, context, [
        favoriteTeam('TOR', { isPrimary: true }),
        favoriteTeam('MTL', { tier: 'diehard', isPrimary: false }),
        favoriteTeam('TOR', { league: 'ahl', isPrimary: false }),
      ]);
      await openTeamPage(
        page,
        `TOR?league=ahl&season=${AHL_SEASON}`,
        'Toronto Marlies',
      );
      await makePrimary(page, 'Toronto Marlies');
      await expectPrimaryState(page, 'Toronto Marlies', true);
      expect(account.primaryRequests).toEqual(['PUT TOR?league=ahl']);

      await goHomeWithoutReload(page);
      await expect(
        teamCard(page).getByRole('heading', { name: 'Toronto Maple Leafs' }),
      ).toBeVisible();

      account.favorites = [favoriteTeam('TOR')];
      await page.goto('./#/team/TOR?league=nhl');
      await star(page, 'Toronto Maple Leafs').click();
      await expect(menu(page)).toBeVisible();
      await expect(primaryButton(page)).toHaveCount(0);
    },
  );
});

// TEAMCARD-04: tanking mode's top prospects, from the ranked prospects route
// (API-TEAMCARD-02 with API-TEAMCARD-07's ranking fields).
test.describe('top prospects', () => {
  test.use({ viewport: { width: 1280, height: 900 } });

  /** One ranked prospect as `/team/prospects/:triCode` returns it. */
  function rankedProspect(rank, name, overrides = {}) {
    return {
      playerId: 8480000 + rank,
      name,
      position: 'C',
      birthDate: '2006-05-01',
      headshot: null,
      currentTeam: 'London Knights',
      currentLeague: 'OHL',
      draftYear: 2025,
      draftRound: 2,
      draftOverall: 50 + rank,
      draftDate: null,
      rank,
      score: 100 - rank,
      rankBasis: 'performance',
      alwaysListed: false,
      currentSeason: {
        league: 'OHL',
        gamesPlayed: 20,
        goals: 10,
        assists: 18,
        points: 28,
      },
      nhlEquivalentPoints: null,
      ...overrides,
    };
  }

  /**
   * Tampa Bay's eight prospects: last year's No. 7 pick (no games yet, ranked
   * 7th), a goalie, a prospect with no club or league, and five ranked on
   * performance.
   */
  const TAMPA_PROSPECTS = {
    updatedAt: '2026-12-07T15:00:00.000Z',
    prospects: [
      rankedProspect(1, 'Alex Arnold', {
        currentSeason: {
          league: 'OHL',
          gamesPlayed: 25,
          goals: 15,
          assists: 20,
          points: 35,
        },
      }),
      rankedProspect(2, 'Ben Brooks', {
        position: 'G',
        currentTeam: 'Rockford IceHogs',
        currentLeague: 'AHL',
        currentSeason: {
          league: 'AHL',
          gamesPlayed: 12,
          goals: 0,
          assists: 1,
          points: 1,
          savePct: 0.915,
        },
      }),
      rankedProspect(3, 'Cal Cole', {
        position: 'D',
        currentTeam: null,
        currentLeague: null,
      }),
      rankedProspect(4, 'Dan Diaz', { position: 'L' }),
      rankedProspect(5, 'Eli Evans'),
      rankedProspect(6, 'Finn Ford'),
      rankedProspect(7, 'Gus Gray', {
        draftYear: 2026,
        draftRound: 1,
        draftOverall: 7,
        rankBasis: 'draftPosition',
        alwaysListed: true,
        currentSeason: null,
      }),
      rankedProspect(8, 'Hal Hart'),
    ],
  };

  const prospectsSection = (page) =>
    teamCard(page).getByRole('region', { name: 'Top prospects' });
  const prospectRows = (page) => prospectsSection(page).getByRole('listitem');

  signedInTest(
    'TEAMCARD-04 Verify: five prospects in rank order with every first-rounder and real stats',
    async ({ page, context }) => {
      await routeTankingTeam(page, context, {
        prospects: { TBL: TAMPA_PROSPECTS },
      });
      await openHome(page);

      await expect(prospectRows(page)).toHaveCount(5);
      await expect(
        prospectRows(page).locator('span[class*="prospectName"]'),
      ).toHaveText([
        'Alex Arnold',
        'Ben Brooks',
        'Cal Cole',
        'Dan Diaz',
        'Gus Gray',
      ]);
      await expect(prospectRows(page).nth(0)).toContainText(
        'C · London Knights · OHL',
      );
      await expect(prospectRows(page).nth(0)).toContainText(
        '1.4 pts/game · 25 GP',
      );
      await expect(prospectRows(page).nth(1)).toContainText(
        'G · Rockford IceHogs · AHL',
      );
      await expect(prospectRows(page).nth(1)).toContainText('.915 SV% · 12 GP');
      await expect(prospectRows(page).nth(1)).not.toContainText('pts/game');
      await expect(prospectRows(page).nth(4)).toContainText('No. 7 pick, 2026');
      await expect(prospectsSection(page)).toContainText('Updated Dec 7');
    },
  );

  signedInTest(
    'TEAMCARD-04 Verify: +N more opens the next best prospects in place, up to ten in all',
    async ({ page, context }) => {
      await routeTankingTeam(page, context, {
        prospects: { TBL: TAMPA_PROSPECTS },
      });
      await openHome(page);
      await expect(prospectRows(page)).toHaveCount(5);

      const more = prospectsSection(page).getByRole('button', {
        name: '+3 more prospects',
      });
      await expect(more).toHaveAttribute('aria-expanded', 'false');
      await more.click();
      await expect(prospectRows(page)).toHaveCount(8);
      await expect(
        prospectRows(page).locator('span[class*="prospectName"]'),
      ).toHaveText([
        'Alex Arnold',
        'Ben Brooks',
        'Cal Cole',
        'Dan Diaz',
        'Gus Gray',
        'Eli Evans',
        'Finn Ford',
        'Hal Hart',
      ]);
      await prospectsSection(page)
        .getByRole('button', { name: 'Show fewer' })
        .click();
      await expect(prospectRows(page)).toHaveCount(5);
    },
  );

  signedInTest(
    'TEAMCARD-04 Verify: missing fields are left out and a missing headshot shows the default mug',
    async ({ page, context }) => {
      await routeTankingTeam(page, context, {
        prospects: { TBL: TAMPA_PROSPECTS },
      });
      await openHome(page);

      const noClubRow = prospectRows(page).nth(2);
      await expect(noClubRow).toContainText('Cal Cole');
      await expect(
        noClubRow.locator('span[class*="prospectDetail"]'),
      ).toHaveText('D');
      await expect(noClubRow).not.toContainText('null');
      await expect(noClubRow).not.toContainText('undefined');
      await expect(noClubRow.locator('img')).toHaveAttribute(
        'src',
        'https://assets.nhle.com/mugs/nhl/skater/default.png',
      );
    },
  );

  signedInTest(
    'TEAMCARD-04 Verify: fewer prospects show fewer rows; an empty, unranked or failed list hides the section without a card error',
    async ({ page, context }) => {
      const api = await routeTankingTeam(page, context, {
        prospects: {
          TBL: {
            updatedAt: TAMPA_PROSPECTS.updatedAt,
            prospects: TAMPA_PROSPECTS.prospects.slice(0, 2),
          },
        },
      });
      await openHome(page);
      await expect(prospectRows(page)).toHaveCount(2);

      const unranked = TAMPA_PROSPECTS.prospects.map(
        ({ rank, score, rankBasis, alwaysListed, ...prospect }) => prospect,
      );
      const hiddenCases = [
        { updatedAt: null, prospects: [] },
        { updatedAt: TAMPA_PROSPECTS.updatedAt, prospects: unranked },
        'failing',
      ];
      const countProspectRequests = () =>
        api.requested.filter((path) => path === '/team/prospects/TBL').length;
      for (const hiddenCase of hiddenCases) {
        if (hiddenCase === 'failing') api.failing.add('/team/prospects/TBL');
        else api.prospects.TBL = hiddenCase;
        const requestsBefore = countProspectRequests();
        await page.reload();
        await expect(teamCard(page)).toContainText('odds at No. 1');
        await expect
          .poll(countProspectRequests)
          .toBeGreaterThan(requestsBefore);
        await expect(prospectsSection(page)).toHaveCount(0);
        await expect(
          teamCard(page).getByRole('button', { name: 'Try again' }),
        ).toHaveCount(0);
      }
    },
  );

  signedInTest(
    'TEAMCARD-04 Verify: playoff mode does not ask for prospects',
    async ({ page, context }) => {
      await routeAccountApi(context, [favoriteTeam('TOR')]);
      const api = await routeHockeyApi(page, {
        schedules: { TOR: MID_SEASON_GAMES },
        odds: playoffOdds({ TOR: 80 }),
        prospects: { TOR: TAMPA_PROSPECTS },
      });
      await openHome(page);
      await expect(modeChip(page)).toBeVisible();
      await expect(prospectsSection(page)).toHaveCount(0);
      expect(api.requested).not.toContain('/team/prospects/TOR');
    },
  );
});

// TEAMCARD-08: "Injuries" on every card (playoff, tanking and neutral),
// from `/team/injuries/:triCode` (API-TEAMCARD-05). The clock is pinned to
// Dec 12 in Toronto.
test.describe('injuries', () => {
  test.use({ viewport: { width: 1280, height: 900 } });

  function injury(name, overrides = {}) {
    return {
      playerId: 8480000 + name.length,
      name,
      position: 'C',
      status: 'out',
      detail: null,
      expectedReturn: null,
      lastUpdated: '2026-12-12T12:00:00.000Z',
      source: 'espn',
      ...overrides,
    };
  }

  /** Four injuries in ESPN's order, not soonest back first. */
  const TORONTO_INJURIES = {
    updatedAt: '2026-12-12T12:00:00.000Z',
    source: 'espn',
    players: [
      injury('Dan Vladar', {
        position: 'G',
        status: 'injured-reserve',
        detail: 'Lower Body',
        expectedReturn: '2027-01-03',
      }),
      injury('Max Out', { position: 'D' }),
      injury('Porter Martone', {
        position: 'R',
        status: 'day-to-day',
        detail: 'Illness',
        expectedReturn: '2026-12-14',
      }),
      injury('Dee Tee', { status: 'day-to-day', position: 'L' }),
    ],
  };

  async function routePlayoffTeam(page, context, injuries) {
    await routeAccountApi(context, [favoriteTeam('TOR')]);
    return routeHockeyApi(page, {
      schedules: { TOR: MID_SEASON_GAMES },
      odds: playoffOdds({ TOR: 80 }),
      injuries: injuries ? { TOR: injuries } : {},
    });
  }

  const whosBack = (page) =>
    teamCard(page).getByRole('region', { name: 'Injuries' });

  signedInTest(
    'TEAMCARD-08 Verify: the card lists up to three injured players, soonest back first, with status in words',
    async ({ page, context }) => {
      await routePlayoffTeam(page, context, TORONTO_INJURIES);
      await openHome(page);

      const rows = whosBack(page).getByRole('listitem');
      await expect(rows).toHaveCount(3);
      await expect(rows.nth(0)).toHaveText(
        /Porter Martone\s*RW · Illness\s*Day-to-day · back in ~2 days/,
      );
      await expect(rows.nth(1)).toHaveText(
        /Dan Vladar\s*G · Lower Body\s*Injured reserve · back in ~22 days/,
      );
      await expect(rows.nth(2)).toHaveText(/Dee Tee\s*LW\s*Day-to-day/);
      // Each injury gets a small decorative icon for its kind.
      await expect(
        rows.nth(0).locator('svg[data-icon="illness"]'),
      ).toHaveAttribute('aria-hidden', 'true');
      await expect(
        rows.nth(1).locator('svg[data-icon="lowerBody"]'),
      ).toHaveCount(1);
      // The status words are tinted to scan: injured reserve in the theme's
      // danger red, day-to-day in its warning amber; "Out" stays plain.
      const statusColor = (row, words) =>
        row
          .getByText(words, { exact: true })
          .evaluate((element) => getComputedStyle(element).color);
      const themeColor = (name) =>
        page.evaluate((token) => {
          const probe = document.createElement('span');
          probe.style.color = `var(${token})`;
          document.body.append(probe);
          const color = getComputedStyle(probe).color;
          probe.remove();
          return color;
        }, name);
      expect(await statusColor(rows.nth(1), 'Injured reserve')).toBe(
        await themeColor('--color-danger'),
      );
      expect(await statusColor(rows.nth(0), 'Day-to-day')).toBe(
        await themeColor('--ds-color-warning'),
      );
      await expect(
        whosBack(page).getByRole('button', { name: '+1 more injured' }),
      ).toBeVisible();
      await expect(whosBack(page)).toContainText('Updated Dec 12');
      expect(await findTeamColorLeaks(page)).toEqual([]);
    },
  );

  signedInTest(
    "TEAMCARD-16 Verify: the card's injuries open the rest in place and Show fewer closes them",
    async ({ page, context }) => {
      await routePlayoffTeam(page, context, {
        ...TORONTO_INJURIES,
        players: [
          ...TORONTO_INJURIES.players,
          injury('Fifth Player', { position: 'D', detail: 'Knee' }),
        ],
      });
      await openHome(page);

      const rows = whosBack(page).getByRole('listitem');
      await expect(rows).toHaveCount(3);
      const more = whosBack(page).getByRole('button', {
        name: '+2 more injured',
      });
      await expect(more).toHaveAttribute('aria-expanded', 'false');
      await more.click();
      await expect(rows).toHaveCount(5);
      await expect(rows.nth(4)).toContainText(/Max Out|Fifth Player/);
      const fewer = whosBack(page).getByRole('button', { name: 'Show fewer' });
      await expect(fewer).toHaveAttribute('aria-expanded', 'true');
      await fewer.click();
      await expect(rows).toHaveCount(3);
      await expect(
        whosBack(page).getByRole('button', { name: '+2 more injured' }),
      ).toBeVisible();
    },
  );

  signedInTest(
    'TEAMCARD-08 Verify: a healthy team shows No injuries',
    async ({ page, context }) => {
      await routePlayoffTeam(page, context, null);
      await openHome(page);
      await expect(whosBack(page)).toContainText('No injuries');
      await expect(whosBack(page).getByRole('listitem')).toHaveCount(0);
    },
  );

  signedInTest(
    'TEAMCARD-08 Verify: when the injury source is down the section is hidden and the card shows no error',
    async ({ page, context }) => {
      const api = await routePlayoffTeam(page, context, TORONTO_INJURIES);
      api.injuriesDown = true;
      await openHome(page);
      await expect(modeChip(page)).toBeVisible();
      // apiClient retries a 503 three times before giving up.
      await expect
        .poll(
          () =>
            api.requested.filter((path) => path === '/team/injuries/TOR')
              .length,
          ERROR_TIMEOUT,
        )
        .toBe(4);
      await expect(whosBack(page)).toHaveCount(0);
      await expect(
        teamCard(page).getByRole('button', { name: 'Try again' }),
      ).toHaveCount(0);
    },
  );

  signedInTest(
    'TEAMCARD-08 Verify: tanking-mode and neutral cards show injuries too',
    async ({ page, context }) => {
      const api = await routeTankingTeam(page, context);
      api.injuries.TBL = TORONTO_INJURIES;
      await openHome(page);
      await expect(teamCard(page)).toContainText('odds at No. 1');
      await expect(whosBack(page).getByRole('listitem')).toHaveCount(3);

      api.odds = null;
      await page.reload();
      await expect(teamCard(page)).toContainText('Next game');
      await expect(modeChip(page)).toHaveCount(0);
      await expect(whosBack(page).getByRole('listitem')).toHaveCount(3);
    },
  );
});

// TEAMCARD-10: once the NHL marks a clinch, playoff mode shows a Clinched
// badge and a Game 1 countdown, the card's only Aero glass. The countdown
// runs on a local timer, so the clock is installed and fast-forwarded.
test.describe('clinched look', () => {
  const regularSeasonFinal = scheduleGame(
    2025021300,
    '2026-04-16T23:00:00Z',
    'TOR',
    'MTL',
    [3, 1],
  );
  const gameOne = scheduleGame(
    2025030111,
    '2026-04-19T23:00:00Z',
    'TOR',
    'BOS',
  );
  const glass = (page) => teamCard(page).locator('.ds-aero-glass');
  const BACKGROUND_REFRESHES = new Set([
    '/team/schedule/TOR',
    '/api/weekly-player-reports',
    '/api/after-action-reports',
    '/player/stats/version',
  ]);

  async function routeClinchedToronto(page, context, games, indicator = 'y') {
    await routeAccountApi(context, [favoriteTeam('TOR')]);
    return routeHockeyApi(page, {
      standingsBody: standings({
        record: [50, 22, 10],
        clinchingIndicator: indicator,
      }),
      schedules: { TOR: games },
      odds: playoffOdds({ TOR: 100 }),
    });
  }

  signedInTest(
    'TEAMCARD-10 Verify: a clinched team without a playoff schedule shows the badge and Game 1 date TBD',
    async ({ page, context }) => {
      await routeClinchedToronto(page, context, [regularSeasonFinal]);
      await openHome(page, '2026-04-17T16:00:00Z');
      await expect(glass(page)).toHaveCount(2);
      await expect(glass(page).nth(0)).toHaveText('ClinchedDivision');
      await expect(glass(page).nth(1)).toHaveText('Game 1 date TBD');
      await expect(
        teamCard(page).getByTestId('team-color-clinch-marker'),
      ).toHaveCount(0);
    },
  );

  signedInTest(
    'TEAMCARD-10 Verify: the Game 1 countdown counts down on a local timer and links to the preview at puck drop',
    async ({ page, context }) => {
      const api = await routeClinchedToronto(page, context, [
        regularSeasonFinal,
        gameOne,
      ]);
      await page.clock.install({ time: new Date('2026-04-18T20:29:00Z') });
      await page.clock.pauseAt(new Date('2026-04-18T20:30:00Z'));
      await page.goto('./');
      const timer = teamCard(page).getByRole('timer');
      await expect(timer).toHaveText('in 1 day 2 hours');
      await expect(glass(page).nth(1)).toContainText(
        'Game 1 vs BOS · Tomorrow, 7:00 PM',
      );
      const requestsBefore = api.requested.length;

      await page.clock.fastForward('02:00:00');
      await expect(timer).toHaveText('in 1 day');
      await page.clock.fastForward('23:45:00');
      await expect(timer).toHaveText('in 45 minutes');
      // The countdown asks for nothing: the only requests in those hours
      // are the app's own background refreshes (Up next, the account's
      // reports, the stats version), which run with or without it.
      expect(
        api.requested
          .slice(requestsBefore)
          .filter((path) => !BACKGROUND_REFRESHES.has(path)),
      ).toEqual([]);

      await page.clock.fastForward('00:45:00');
      const preview = teamCard(page).getByRole('link', {
        name: /Game 1 vs BOS.*Preview/,
      });
      await expect(preview).toHaveAttribute('href', /game=2025030111/);
      await expect(timer).toHaveCount(0);
    },
  );

  signedInTest(
    'TEAMCARD-10 Verify: once Game 1 is final the series card takes over from the badge and countdown',
    async ({ page, context }) => {
      await routeClinchedToronto(
        page,
        context,
        [
          regularSeasonFinal,
          scheduleGame(
            2025030111,
            '2026-04-19T23:00:00Z',
            'TOR',
            'BOS',
            [4, 2],
          ),
          scheduleGame(2025030112, '2026-04-21T23:00:00Z', 'TOR', 'BOS'),
        ],
        'x',
      );
      await openHome(page, '2026-04-20T16:00:00Z');
      // TEAMCARD-13: the card hands over to the series at Game 1.
      await expect(
        teamCard(page).getByRole('region', { name: 'Playoff series' }),
      ).toBeVisible();
      await expect(glass(page)).toHaveCount(0);
    },
  );

  signedInTest(
    'TEAMCARD-10 Verify: a playoff-mode team that has not clinched has no glass',
    async ({ page, context }) => {
      await routeAccountApi(context, [favoriteTeam('TOR')]);
      await routeHockeyApi(page, {
        schedules: { TOR: MID_SEASON_GAMES },
        odds: playoffOdds({ TOR: 80 }),
      });
      await openHome(page);
      await expect(modeChip(page)).toHaveText('Playoff race');
      await expect(glass(page)).toHaveCount(0);
    },
  );
});

// TEAMCARD-05: tanking mode's young core, roster players 25 and under (ages
// on the regular season's first day) against last season. The roster,
// this season's team lines and last season's league-wide lines are
// synthetic; the clock is mid-season 2026-27.
// TEAMCARD-07: playoff mode's odds row, likely first-round opponent and
// estimate label, all from the API's nightly run.
test.describe('playoff odds', () => {
  test.use({ viewport: { width: 1280, height: 900 } });

  /** Toronto in a playoff race, as one night's run might give it. */
  const TORONTO_ODDS = {
    playoffOdds: 72.4,
    seedOdds: { 3: 18.1, 4: 21.6, 5: 14.2, 6: 9.5, 7: 5.3, 8: 3.7 },
    projectedSeed: 4,
    firstRoundOpponents: [
      { triCode: 'TBL', pct: 19.8 },
      { triCode: 'BOS', pct: 24.3 },
      { triCode: 'CAR', pct: 11.6 },
    ],
    cupOdds: 4.6,
  };

  /** Montréal's schedule, for the second team's strip. */
  const MONTREAL_GAMES = [
    scheduleGame(2026020391, '2026-12-10T00:00:00Z', 'MTL', 'BUF', [4, 2]),
    scheduleGame(2026020405, '2026-12-14T00:00:00Z', 'MTL', 'DET'),
  ];

  async function routeTorontoOdds(page, context, odds, standingsBody) {
    await routeAccountApi(context, [favoriteTeam('TOR')]);
    return routeHockeyApi(page, {
      standingsBody,
      schedules: { TOR: MID_SEASON_GAMES },
      odds: playoffOdds({ TOR: odds }),
    });
  }

  signedInTest(
    "TEAMCARD-07 Verify: the odds row shows the API's playoff odds, projected seed and Cup odds, with the likeliest opponent and the run's night",
    async ({ page, context }) => {
      await routeTorontoOdds(page, context, TORONTO_ODDS);
      await openHome(page);

      await expect(modeChip(page)).toHaveText('Playoff race');
      await expect(outlookValue(page, 'Playoff odds')).toHaveText('72%');
      await expect(outlookValue(page, 'Projected seed')).toHaveText('Div. 2nd');
      await expect(outlookValue(page, 'Cup odds')).toHaveText('5%');
      // Boston has the highest share of runs, though the API lists it second.
      await expect(playoffOutlook(page)).toContainText(
        'Likely first roundBoston Bruins24%',
      );
      await expect(playoffOutlook(page)).toContainText('Updated Fri, Dec 11');
      // The mode tag leaves the odds to the row below it.
      await expect(teamCard(page)).not.toContainText('playoff odds ·');
      expect(await findTeamColorLeaks(page)).toEqual([]);
    },
  );

  signedInTest(
    'TEAMCARD-07 Verify: the likely opponent opens the two teams on the matchup page',
    async ({ page, context }) => {
      await routeTorontoOdds(page, context, TORONTO_ODDS);
      await openHome(page);

      const opponent = playoffOutlook(page).getByRole('link', {
        name: /Boston Bruins/,
      });
      await expect(opponent).toHaveAttribute(
        'href',
        /#\/matchup\?teamA=TOR&teamB=BOS$/,
      );
      await opponent.click();
      await expect(page).toHaveURL(/#\/matchup\?teamA=TOR&teamB=BOS$/);
    },
  );

  signedInTest(
    'TEAMCARD-07 Verify: odds under 1% read "<1%" and over 99% ">99%" until the NHL marks a clinch, then 100%',
    async ({ page, context }) => {
      const nearlyIn = {
        playoffOdds: 99.6,
        projectedSeed: 1,
        firstRoundOpponents: [{ triCode: 'CBJ', pct: 0.3 }],
        cupOdds: 0,
      };
      const api = await routeTorontoOdds(page, context, nearlyIn);
      await openHome(page);

      await expect(outlookValue(page, 'Playoff odds')).toHaveText('>99%');
      await expect(outlookValue(page, 'Projected seed')).toHaveText('Div. 1st');
      await expect(outlookValue(page, 'Cup odds')).toHaveText('<1%');
      await expect(
        playoffOutlook(page).getByTestId('team-color-opponent-odds'),
      ).toHaveText('<1%');

      api.standingsBody = standings({ clinchingIndicator: 'x' });
      api.odds = playoffOdds({ TOR: { ...nearlyIn, playoffOdds: 100 } });
      await page.reload();
      await expect(outlookValue(page, 'Playoff odds')).toHaveText('100%');
    },
  );

  signedInTest(
    'TEAMCARD-07 Verify: when the odds fail, the odds row is hidden and the second team strip still shows',
    async ({ page, context }) => {
      await routeAccountApi(context, [
        favoriteTeam('TOR', { tier: 'diehard' }),
        favoriteTeam('MTL'),
      ]);
      const api = await routeHockeyApi(page, {
        schedules: { TOR: MID_SEASON_GAMES, MTL: MONTREAL_GAMES },
        odds: playoffOdds({ TOR: TORONTO_ODDS, MTL: 61.6 }),
      });
      api.failing.add('/standings/playoff-odds');
      await openHome(page);

      await expect(
        page
          .getByRole('region', { name: 'Your second team' })
          .getByRole('button', { name: /Montréal Canadiens/ }),
      ).toBeVisible(ERROR_TIMEOUT);
      await expect(
        teamCard(page).getByRole('link', { name: /TOR vs BOS/ }),
      ).toBeVisible();
      await expect(playoffOutlook(page)).toHaveCount(0);
      await expect(teamCard(page).getByRole('alert')).toHaveCount(0);
    },
  );

  for (const width of [375, 1280]) {
    for (const colorScheme of ['light', 'dark']) {
      test.describe(`${width} ${colorScheme}`, () => {
        test.use({ viewport: { width, height: 900 }, colorScheme });

        signedInTest(
          'TEAMCARD-07 Verify: odds row screenshot with no horizontal scroll',
          async ({ page, context }, testInfo) => {
            await routeTorontoOdds(page, context, TORONTO_ODDS);
            await openHome(page);
            await expect(outlookValue(page, 'Cup odds')).toHaveText('5%');
            await expectNoHorizontalScroll(page);
            await testInfo.attach(`playoff-odds-${width}-${colorScheme}`, {
              body: await teamCard(page).screenshot(),
              contentType: 'image/png',
            });
          },
        );
      });
    }
  }
});

test.describe('young core', () => {
  test.use({ viewport: { width: 1280, height: 900 } });

  function rosterPlayer(id, name, birthDate, position = 'C') {
    return { id, name, number: id % 100, position, headshot: '', birthDate };
  }

  /** Tampa Bay's roster: five qualifying players, one 26, one goalie. */
  const ROSTER = [
    rosterPlayer(8480001, 'Ava Center', '2004-02-10'),
    rosterPlayer(8480002, 'Ben Wing', '2003-07-01', 'L'),
    rosterPlayer(8480003, 'Cal Traded', '2002-11-20', 'R'),
    rosterPlayer(8480004, 'Dan Same', '2005-01-05', 'D'),
    rosterPlayer(8480005, 'Eli Rookie', '2006-03-03'),
    rosterPlayer(8480006, 'Old Vet', '2000-09-14'),
    rosterPlayer(8480007, 'Gus Goalie', '2002-04-04', 'G'),
  ];
  const skaterLine = (playerId, gamesPlayed, points) => ({
    playerId,
    gamesPlayed,
    points,
  });
  const THIS_SEASON_SKATERS = [
    skaterLine(8480001, 26, 26),
    skaterLine(8480002, 26, 13),
    skaterLine(8480003, 26, 20),
    skaterLine(8480004, 26, 13),
    skaterLine(8480005, 20, 9),
    skaterLine(8480006, 26, 30),
  ];
  // Cal Traded's line is under another team: the league-wide list finds it.
  const LAST_SEASON_SKATERS = [
    skaterLine(8480001, 80, 60),
    skaterLine(8480002, 80, 60),
    skaterLine(8480003, 70, 35),
    skaterLine(8480004, 40, 20),
  ];
  const THIS_SEASON_GOALIES = [
    { goalieId: 8480007, gamesPlayed: 15, savePctg: 0.912 },
  ];
  // TEAMCARD-12: last-10 totals. Ben Wing has played 6 of them; Dan Same's
  // game log could not be read; Old Vet (26) is not served.
  const RECENT = {
    players: [
      {
        playerId: 8480001,
        last10: { gamesPlayed: 10, goals: 6, assists: 9, points: 15 },
      },
      {
        playerId: 8480002,
        last10: { gamesPlayed: 6, goals: 1, assists: 2, points: 3 },
      },
      {
        playerId: 8480003,
        last10: { gamesPlayed: 10, goals: 2, assists: 3, points: 5 },
      },
      { playerId: 8480004, last10: null },
      {
        playerId: 8480005,
        last10: { gamesPlayed: 10, goals: 2, assists: 4, points: 6 },
      },
      {
        playerId: 8480007,
        last10: { gamesPlayed: 10, saves: 180, shotsAgainst: 200 },
      },
    ],
  };

  /**
   * Routes the young core's requests after routeHockeyApi (later routes win).
   * Returns the summary requests' query strings; `rosterAsked` turns true
   * once the roster is requested; `recentAsked` counts last-10 requests
   * (`recentDown` makes them answer 500).
   */
  async function routeYoungCore(
    page,
    { roster = ROSTER, summariesDown = false, recentDown = false } = {},
  ) {
    const summaryQueries = [];
    summaryQueries.recentAsked = 0;
    await page.route(`${API}/team/young-core-recent/TBL**`, (route) => {
      summaryQueries.recentAsked += 1;
      return recentDown
        ? route.fulfill({ status: 500, json: { error: 'down' } })
        : route.fulfill({ json: RECENT });
    });
    await page.route(`${API}/team/roster/TBL**`, (route) => {
      summaryQueries.rosterAsked = true;
      return route.fulfill({ json: { players: roster } });
    });
    await page.route(`${API}/player/*/summary**`, (route) => {
      const url = new URL(route.request().url());
      summaryQueries.push(`${url.pathname}?${url.searchParams}`);
      if (summariesDown) {
        return route.fulfill({ status: 500, json: { error: 'down' } });
      }
      const isThisSeason = url.searchParams.get('season') === '20262027';
      if (url.pathname.endsWith('/goalie/summary')) {
        return route.fulfill({ json: isThisSeason ? THIS_SEASON_GOALIES : [] });
      }
      return route.fulfill({
        json: isThisSeason ? THIS_SEASON_SKATERS : LAST_SEASON_SKATERS,
      });
    });
    return summaryQueries;
  }

  const youngCore = (page) =>
    teamCard(page).getByRole('region', { name: 'Young core' });

  signedInTest(
    'TEAMCARD-05 Verify: up to four players 25 and under by points per game, each against last season, with +N more opening the rest in place',
    async ({ page, context }) => {
      await routeTankingTeam(page, context);
      const summaryQueries = await routeYoungCore(page);
      await openHome(page);

      const rows = youngCore(page).getByRole('listitem');
      await expect(rows).toHaveCount(4);
      await expect(rows.nth(0)).toContainText('Ava Center');
      await expect(rows.nth(0)).toContainText('1.00 pts/game');
      await expect(rows.nth(0)).toContainText('Up 0.25');
      await expect(rows.nth(1)).toContainText('Cal Traded');
      await expect(rows.nth(1)).toContainText('Up 0.27');
      await expect(rows.nth(2)).toContainText('Ben Wing');
      await expect(rows.nth(2)).toContainText('Down 0.25');
      await expect(rows.nth(3)).toContainText('Dan Same');
      await expect(rows.nth(3)).toContainText('Same as last season');
      await expect(youngCore(page)).not.toContainText('Old Vet');
      // "+2 more" opens the other two in place, in the same order.
      const more = youngCore(page).getByRole('button', {
        name: '+2 more on the roster',
      });
      await expect(more).toHaveAttribute('aria-expanded', 'false');
      await more.click();
      await expect(rows).toHaveCount(6);
      await expect(rows.nth(4)).toContainText('Eli Rookie');
      await expect(rows.nth(4)).toContainText('First season');
      await expect(rows.nth(5)).toContainText('Gus Goalie');
      await expect(rows.nth(5)).toContainText('.912 SV%');
      const fewer = youngCore(page).getByRole('button', { name: 'Show fewer' });
      await expect(fewer).toHaveAttribute('aria-expanded', 'true');
      await fewer.click();
      await expect(rows).toHaveCount(4);

      // This season by team; last season league-wide, so trades are found.
      expect(summaryQueries).toContain(
        '/player/skater/summary?season=20262027&teamId=14',
      );
      expect(summaryQueries).toContain(
        '/player/skater/summary?season=20252026',
      );
    },
  );

  signedInTest(
    'TEAMCARD-16 Verify: Show fewer keeps its button where it was on screen',
    async ({ page, context }) => {
      await page.setViewportSize({ width: 390, height: 600 });
      await routeTankingTeam(page, context);
      await routeYoungCore(page);
      await openHome(page);

      await youngCore(page)
        .getByRole('button', { name: '+2 more on the roster' })
        .click();
      const fewer = youngCore(page).getByRole('button', { name: 'Show fewer' });
      await expect(youngCore(page).getByRole('listitem')).toHaveCount(6);
      await scrollElementTo(fewer, 400);
      const readTopBefore = await recordScreenTopOnPress(fewer);
      await fewer.click();
      const topBefore = await readTopBefore();
      await expect(youngCore(page).getByRole('listitem')).toHaveCount(4);
      await page.waitForTimeout(300);
      const toggle = youngCore(page).getByRole('button', {
        name: '+2 more on the roster',
      });
      expect(
        Math.abs((await toggle.boundingBox()).y - topBefore),
      ).toBeLessThanOrEqual(3);
    },
  );

  signedInTest(
    'TEAMCARD-05 Verify: a roster without birth dates hides the section and asks for no season lines',
    async ({ page, context }) => {
      await routeTankingTeam(page, context);
      const summaryQueries = await routeYoungCore(page, {
        roster: ROSTER.map(({ birthDate, ...player }) => player),
      });
      await openHome(page);
      await expect(modeChip(page)).toHaveText('Lottery');
      await expect.poll(() => summaryQueries.rosterAsked).toBe(true);
      await expect(youngCore(page)).toHaveCount(0);
      expect([...summaryQueries]).toEqual([]);
    },
  );

  signedInTest(
    'TEAMCARD-05 Verify: failed season lines hide the section without a card error',
    async ({ page, context }) => {
      await routeTankingTeam(page, context);
      await routeYoungCore(page, { summariesDown: true });
      await openHome(page);
      await expect(modeChip(page)).toHaveText('Lottery');
      await page.waitForTimeout(8_000);
      await expect(youngCore(page)).toHaveCount(0);
      await expect(teamCard(page)).not.toContainText("Couldn't load");
    },
  );

  const viewButton = (page, name) =>
    youngCore(page)
      .getByRole('group', { name: 'Young core comparison' })
      .getByRole('button', { name, exact: true });

  signedInTest(
    'TEAMCARD-12 Verify: Last 10 switches the same rows to last 10 games against the season average, without a reload',
    async ({ page, context }) => {
      await routeTankingTeam(page, context);
      const queries = await routeYoungCore(page);
      await openHome(page);

      const rows = youngCore(page).getByRole('listitem');
      await expect(viewButton(page, 'Season')).toHaveAttribute(
        'aria-pressed',
        'true',
      );
      await expect(youngCore(page)).toContainText('vs last season');
      await expect(rows.nth(0)).toContainText('Up 0.25');
      await page.evaluate(() => {
        window.notReloaded = true;
      });

      await viewButton(page, 'Last 10').click();
      await expect(viewButton(page, 'Last 10')).toHaveAttribute(
        'aria-pressed',
        'true',
      );
      await expect(youngCore(page)).toContainText(
        'Last 10 games vs season average',
      );
      await expect(rows).toHaveCount(4);
      await expect(rows.nth(0)).toContainText('Ava Center');
      await expect(rows.nth(0)).toContainText('1.50 pts/game');
      await expect(rows.nth(0)).toContainText('Up 0.50');
      await expect(rows.nth(1)).toContainText('Cal Traded');
      await expect(rows.nth(1)).toContainText('0.50 pts/game');
      await expect(rows.nth(1)).toContainText('Down 0.27');
      // A short sample shows its real count.
      await expect(rows.nth(2)).toContainText('0.50 pts/game · Last 6 games');
      await expect(rows.nth(2)).toContainText('Same as season average');
      await expect(rows.nth(3)).toContainText('Last 10 not available');
      await youngCore(page)
        .getByRole('button', { name: '+2 more on the roster' })
        .click();
      await expect(rows.nth(4)).toContainText('Up 0.15');
      await expect(rows.nth(5)).toContainText('.900 SV%');
      await expect(rows.nth(5)).toContainText('Down .012');

      await viewButton(page, 'Season').click();
      await expect(rows.nth(0)).toContainText('Up 0.25');
      expect(await page.evaluate(() => window.notReloaded)).toBe(true);
      expect(queries.recentAsked).toBe(1);
    },
  );

  signedInTest(
    'TEAMCARD-12 Verify: the keyboard reaches and switches the toggle',
    async ({ page, context }) => {
      await routeTankingTeam(page, context);
      await routeYoungCore(page);
      await openHome(page);

      await viewButton(page, 'Season').focus();
      await expect(viewButton(page, 'Season')).toBeFocused();
      await page.keyboard.press('Tab');
      await expect(viewButton(page, 'Last 10')).toBeFocused();
      await page.keyboard.press('Enter');
      await expect(viewButton(page, 'Last 10')).toHaveAttribute(
        'aria-pressed',
        'true',
      );
      await expect(youngCore(page).getByRole('listitem').nth(0)).toContainText(
        '1.50 pts/game',
      );
      await page.keyboard.press('Shift+Tab');
      await page.keyboard.press('Space');
      await expect(viewButton(page, 'Season')).toHaveAttribute(
        'aria-pressed',
        'true',
      );
    },
  );

  signedInTest(
    'TEAMCARD-12 Verify: the choice holds for the session, and a new visit starts on Season',
    async ({ page, context }) => {
      await routeTankingTeam(page, context);
      await routeYoungCore(page);
      await openHome(page);
      await viewButton(page, 'Last 10').click();

      await page.reload();
      await expect(viewButton(page, 'Last 10')).toHaveAttribute(
        'aria-pressed',
        'true',
      );

      const newVisit = await context.newPage();
      await routeTankingTeam(newVisit, context);
      await routeYoungCore(newVisit);
      await openHome(newVisit);
      await expect(viewButton(newVisit, 'Season')).toHaveAttribute(
        'aria-pressed',
        'true',
      );
    },
  );

  signedInTest(
    'TEAMCARD-12 Verify: a failing last-10 fetch leaves the season view with no toggle and no card error',
    async ({ page, context }) => {
      await routeTankingTeam(page, context);
      const queries = await routeYoungCore(page, { recentDown: true });
      await openHome(page);

      const rows = youngCore(page).getByRole('listitem');
      await expect(rows.nth(0)).toContainText('Up 0.25');
      await expect.poll(() => queries.recentAsked, ERROR_TIMEOUT).toBe(4);
      await expect(
        youngCore(page).getByRole('group', { name: 'Young core comparison' }),
      ).toHaveCount(0);
      await expect(youngCore(page)).toContainText('vs last season');
      await expect(teamCard(page)).not.toContainText("Couldn't load");
    },
  );

  for (const width of [375, 1280]) {
    for (const colorScheme of ['light', 'dark']) {
      test.describe(`${width} ${colorScheme}`, () => {
        test.use({ viewport: { width, height: 900 }, colorScheme });

        signedInTest(
          'TEAMCARD-12 Verify: Last 10 view screenshot with no horizontal scroll',
          async ({ page, context }, testInfo) => {
            await routeTankingTeam(page, context);
            await routeYoungCore(page);
            await openHome(page);
            await viewButton(page, 'Last 10').click();
            await expect(
              youngCore(page).getByRole('listitem').nth(0),
            ).toContainText('1.50 pts/game');
            await expectNoHorizontalScroll(page);
            await testInfo.attach(
              `young-core-last-10-${width}-${colorScheme}`,
              {
                body: await teamCard(page).screenshot(),
                contentType: 'image/png',
              },
            );
          },
        );
      });
    }
  }

  signedInTest(
    'TEAMCARD-05 Verify: playoff mode has no young core',
    async ({ page, context }) => {
      await routeAccountApi(context, [favoriteTeam('TOR')]);
      await routeHockeyApi(page, {
        schedules: { TOR: MID_SEASON_GAMES },
        odds: playoffOdds({ TOR: 80 }),
      });
      await openHome(page);
      await expect(modeChip(page)).toHaveText('Playoff race');
      await expect(
        teamCard(page).getByRole('region', { name: 'Young core' }),
      ).toHaveCount(0);
    },
  );
});

// TEAMCARD-11: a slim strip under the card for the second NHL favorite, in
// its own colors, with its record, mode chip and one stat. Since TEAMCARD-15
// the whole strip is a button that expands that team's card (an accordion).
test.describe('second team strip', () => {
  const secondStrip = (page) =>
    page.getByRole('region', { name: 'Your second team' });

  /** Montréal's schedule: a final, then a game ahead. */
  const MONTREAL_GAMES = [
    scheduleGame(2026020391, '2026-12-10T00:00:00Z', 'MTL', 'BUF', [4, 2]),
    scheduleGame(2026020405, '2026-12-14T00:00:00Z', 'MTL', 'DET'),
  ];

  /** The `--team-stripe` a team-colored root sets. */
  function readStripeColor(locator) {
    return locator
      .locator('[style*="--team-stripe"]')
      .first()
      .evaluate((root) => root.style.getPropertyValue('--team-stripe'));
  }

  /** Toronto (Diehard, primary) and Montréal (Fan), both in playoff mode. */
  async function routeTwoFavorites(page, context, favorites) {
    await routeAccountApi(
      context,
      favorites ?? [
        favoriteTeam('TOR', { tier: 'diehard' }),
        favoriteTeam('MTL'),
      ],
    );
    return routeHockeyApi(page, {
      schedules: { TOR: MID_SEASON_GAMES, MTL: MONTREAL_GAMES },
      odds: playoffOdds({ TOR: 60, MTL: 61.6 }),
    });
  }

  signedInTest(
    'TEAMCARD-11 Verify: the second favorite shows under the card with its record, Playoff race tag and playoff odds',
    async ({ page, context }) => {
      await page.setViewportSize({ width: 1280, height: 900 });
      await routeTwoFavorites(page, context);
      await openHome(page);

      const strip = secondStrip(page);
      const link = strip.getByRole('button', { name: /Montréal Canadiens/ });
      await expect(link).toHaveAttribute('aria-expanded', 'false');
      await expect(link).toContainText('10-10-3 · 23 pts');
      await expect(strip.getByTestId('strip-color-chip')).toHaveText(
        'Playoff race',
      );
      await expect(link).toContainText('62% playoff odds');
      await expect(
        teamCard(page).getByRole('heading', { name: 'Toronto Maple Leafs' }),
      ).toBeVisible();

      const cardBox = await teamCard(page).boundingBox();
      const stripBox = await strip.boundingBox();
      expect(stripBox.y).toBeGreaterThanOrEqual(cardBox.y + cardBox.height);
      expect(stripBox.height).toBeLessThan(cardBox.height / 2);

      // Its colors are Montréal's own, not the card's Toronto colors.
      const cardStripe = await readStripeColor(teamCard(page));
      const stripStripe = await readStripeColor(strip);
      expect(stripStripe).not.toBe('');
      expect(stripStripe).not.toBe(cardStripe);
      const accent = await strip
        .getByTestId('strip-color-accent')
        .evaluate((bar) => getComputedStyle(bar).backgroundColor);
      expect(accent).not.toBe('rgba(0, 0, 0, 0)');
    },
  );

  const expandButton = (page, region, name) =>
    page
      .getByRole('region', { name: region })
      .getByRole('button', { name: new RegExp(name) });
  // Both favorite regions together, clipped from a full-page capture so the
  // sticky header and bottom navigation stay out of the picture.
  const screenshotFavorites = async (page) => {
    const first = await teamCard(page).boundingBox();
    const second = await page
      .getByRole('region', { name: 'Your second team' })
      .boundingBox();
    const scroll = await page.evaluate(() => window.scrollY);
    const top = first.y + scroll - 8;
    const bottom = second.y + scroll + second.height + 8;
    return page.screenshot({
      fullPage: true,
      clip: {
        x: 0,
        y: top,
        width: page.viewportSize().width,
        height: bottom - top,
      },
    });
  };
  const cardHeading = (page, region, name) =>
    page.getByRole('region', { name: region }).getByRole('heading', { name });

  signedInTest(
    'TEAMCARD-15 Verify: tapping the second team expands its card and collapses the primary, and tapping the primary does the reverse, without leaving home',
    async ({ page, context }) => {
      await page.setViewportSize({ width: 1280, height: 900 });
      await routeTwoFavorites(page, context);
      await openHome(page);

      // The primary starts expanded, with no way to collapse it.
      await expect(
        cardHeading(page, 'Your team', 'Toronto Maple Leafs'),
      ).toBeVisible();
      await expect(
        page.getByRole('region', { name: 'Your team' }).getByRole('button', {
          name: /Toronto Maple Leafs/,
        }),
      ).toHaveCount(0);
      await page.evaluate(() => {
        window.notReloaded = true;
      });

      await expandButton(
        page,
        'Your second team',
        'Montréal Canadiens',
      ).click();
      await expect(
        cardHeading(page, 'Your second team', 'Montréal Canadiens'),
      ).toBeVisible();
      await expect(
        cardHeading(page, 'Your team', 'Toronto Maple Leafs'),
      ).toHaveCount(0);
      const torontoButton = expandButton(
        page,
        'Your team',
        'Toronto Maple Leafs',
      );
      await expect(torontoButton).toHaveAttribute('aria-expanded', 'false');
      await expect(torontoButton).toContainText('12-8-3 · 27 pts');
      // Order stays: Toronto above Montréal.
      const torontoBox = await teamCard(page).boundingBox();
      const montrealBox = await page
        .getByRole('region', { name: 'Your second team' })
        .boundingBox();
      expect(torontoBox.y).toBeLessThan(montrealBox.y);
      // Exactly one card expanded.
      await expect(
        page
          .getByRole('heading', { level: 2 })
          .filter({ hasText: /Toronto Maple Leafs|Montréal Canadiens/ }),
      ).toHaveCount(1);

      await torontoButton.click();
      await expect(
        cardHeading(page, 'Your team', 'Toronto Maple Leafs'),
      ).toBeVisible();
      await expect(
        cardHeading(page, 'Your second team', 'Montréal Canadiens'),
      ).toHaveCount(0);
      await expect(
        expandButton(page, 'Your second team', 'Montréal Canadiens'),
      ).toBeVisible();
      await expect(page).toHaveURL(/#\/(\?[^/]*)?$/);
      expect(await page.evaluate(() => window.notReloaded)).toBe(true);
    },
  );

  signedInTest(
    'TEAMCARD-15 Verify: the keyboard expands a collapsed card and lands on it, and each visit starts on the primary',
    async ({ page, context }) => {
      await page.setViewportSize({ width: 1280, height: 900 });
      await routeTwoFavorites(page, context);
      await openHome(page);

      const montreal = expandButton(
        page,
        'Your second team',
        'Montréal Canadiens',
      );
      await montreal.focus();
      await page.keyboard.press('Enter');
      await expect(
        cardHeading(page, 'Your second team', 'Montréal Canadiens'),
      ).toBeVisible();
      // Focus moves into the expanded card, not lost to the page.
      await expect
        .poll(() =>
          page.evaluate(() =>
            Boolean(
              document.activeElement?.closest(
                '[aria-label="Your second team"]',
              ),
            ),
          ),
        )
        .toBe(true);
      // The collapsed card is the only control left to switch back.
      const toronto = expandButton(page, 'Your team', 'Toronto Maple Leafs');
      await toronto.focus();
      await page.keyboard.press('Space');
      await expect(
        cardHeading(page, 'Your team', 'Toronto Maple Leafs'),
      ).toBeVisible();

      await montreal.click();
      await page.reload();
      await expect(
        cardHeading(page, 'Your team', 'Toronto Maple Leafs'),
      ).toBeVisible();
      await expect(
        expandButton(page, 'Your second team', 'Montréal Canadiens'),
      ).toBeVisible();
    },
  );

  signedInTest(
    'TEAMCARD-15 Verify: with reduced motion the cards switch without a height animation',
    async ({ page, context }) => {
      await page.setViewportSize({ width: 1280, height: 900 });
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await routeTwoFavorites(page, context);
      await openHome(page);

      await expandButton(
        page,
        'Your second team',
        'Montréal Canadiens',
      ).click();
      await expect(
        cardHeading(page, 'Your second team', 'Montréal Canadiens'),
      ).toBeVisible();
      const durations = await page
        .locator('[data-open]')
        .evaluateAll((nodes) =>
          nodes.map((node) => getComputedStyle(node).transitionDuration),
        );
      expect(durations.length).toBeGreaterThan(0);
      for (const duration of durations) expect(duration).toBe('0s');
    },
  );

  // TEAMCARD-16: the card above the tapped strip shrinks while it opens;
  // the tapped team stays where it was on screen, below the app bar.
  for (const reducedMotion of ['no-preference', 'reduce']) {
    signedInTest(
      `TEAMCARD-16 Verify: on a phone, tapping a team keeps its card in view (reduced motion: ${reducedMotion})`,
      async ({ page, context }, testInfo) => {
        await page.setViewportSize({ width: 390, height: 600 });
        await page.emulateMedia({ reducedMotion });
        await routeTwoFavorites(page, context);
        await openHome(page);

        const montrealRegion = page.getByRole('region', {
          name: 'Your second team',
        });
        const montreal = expandButton(
          page,
          'Your second team',
          'Montréal Canadiens',
        );
        await expect(montreal).toBeVisible();
        await scrollElementTo(montrealRegion, 120);
        const topBefore = (await montrealRegion.boundingBox()).y;
        await montreal.click();
        await expect(
          cardHeading(page, 'Your second team', 'Montréal Canadiens'),
        ).toBeVisible();
        await page.waitForTimeout(600);

        const appBarBottom = await readAppBarBottom(page);
        const montrealTop = (await montrealRegion.boundingBox()).y;
        expect(montrealTop).toBeGreaterThanOrEqual(appBarBottom);
        expect(montrealTop).toBeLessThan(600);
        expect(Math.abs(montrealTop - topBefore)).toBeLessThanOrEqual(40);
        await testInfo.attach(`second-team-opened-in-place-${reducedMotion}`, {
          body: await page.screenshot(),
          contentType: 'image/png',
        });

        // Tapping the primary back keeps it in place the same way.
        const torontoRegion = page.getByRole('region', { name: 'Your team' });
        await scrollElementTo(torontoRegion, 120);
        const torontoBefore = (await torontoRegion.boundingBox()).y;
        await expandButton(page, 'Your team', 'Toronto Maple Leafs').click();
        await expect(
          cardHeading(page, 'Your team', 'Toronto Maple Leafs'),
        ).toBeVisible();
        await page.waitForTimeout(600);
        const torontoTop = (await torontoRegion.boundingBox()).y;
        expect(torontoTop).toBeGreaterThanOrEqual(appBarBottom);
        expect(Math.abs(torontoTop - torontoBefore)).toBeLessThanOrEqual(40);
      },
    );
  }

  signedInTest(
    'TEAMCARD-16 Verify: the accordion animates on the 250ms medium motion',
    async ({ page, context }) => {
      await page.setViewportSize({ width: 1280, height: 900 });
      await routeTwoFavorites(page, context);
      await openHome(page);
      await expect(
        expandButton(page, 'Your second team', 'Montréal Canadiens'),
      ).toBeVisible();
      const durations = await page
        .locator('[data-open]')
        .evaluateAll((nodes) =>
          nodes.map((node) => getComputedStyle(node).transitionDuration),
        );
      expect(durations.length).toBeGreaterThan(0);
      for (const duration of durations) expect(duration).toBe('0.25s');
    },
  );

  for (const width of [375, 1280]) {
    for (const colorScheme of ['light', 'dark']) {
      test.describe(`${width} ${colorScheme}`, () => {
        test.use({ viewport: { width, height: 900 }, colorScheme });

        signedInTest(
          'TEAMCARD-15 Verify: second team expanded screenshot with no horizontal scroll',
          async ({ page, context }, testInfo) => {
            await routeTwoFavorites(page, context);
            await openHome(page);
            await testInfo.attach(`accordion-primary-${width}-${colorScheme}`, {
              body: await screenshotFavorites(page),
              contentType: 'image/png',
            });
            await expandButton(
              page,
              'Your second team',
              'Montréal Canadiens',
            ).click();
            await expect(
              cardHeading(page, 'Your second team', 'Montréal Canadiens'),
            ).toBeVisible();
            await expect(
              expandButton(page, 'Your team', 'Toronto Maple Leafs'),
            ).toBeVisible();
            await page.waitForTimeout(600);
            await expectNoHorizontalScroll(page);
            await testInfo.attach(`accordion-second-${width}-${colorScheme}`, {
              body: await screenshotFavorites(page),
              contentType: 'image/png',
            });
          },
        );
      });
    }
  }

  signedInTest(
    'TEAMCARD-11 Verify: one NHL favorite shows no strip',
    async ({ page, context }) => {
      const api = await routeTwoFavorites(page, context, [
        favoriteTeam('TOR'),
        favoriteTeam('MTL', { league: 'ahl' }),
      ]);
      await openHome(page);
      await waitForCardRequests(api, 'TOR');
      await expect(
        teamCard(page).getByRole('heading', { name: 'Toronto Maple Leafs' }),
      ).toBeVisible();
      await expect(secondStrip(page)).toHaveCount(0);
      expect(api.requested).not.toContain('/team/schedule/MTL');
    },
  );

  signedInTest(
    'TEAMCARD-11 Verify: a tanking second team shows the Lottery tag and its lottery spot',
    async ({ page, context }) => {
      await routeAccountApi(context, [
        favoriteTeam('TBL', { tier: 'diehard' }),
        favoriteTeam('DAL'),
      ]);
      await routeHockeyApi(page, {
        standingsBody: standingsWithTampaInPlayoffSpot(),
        schedules: {
          TBL: [
            scheduleGame(
              2026020391,
              '2026-12-10T00:00:00Z',
              'TBL',
              'MTL',
              [4, 2],
            ),
            scheduleGame(2026020403, '2026-12-14T00:00:00Z', 'TBL', 'BOS'),
          ],
          DAL: [
            scheduleGame(
              2026020392,
              '2026-12-10T00:00:00Z',
              'DAL',
              'CHI',
              [1, 5],
            ),
            scheduleGame(2026020406, '2026-12-14T00:00:00Z', 'DAL', 'STL'),
          ],
        },
        odds: playoffOdds({ TBL: 70, DAL: 1 }),
      });
      await openHome(page);

      const strip = secondStrip(page);
      await expect(strip).toContainText('Dallas Stars');
      await expect(strip.getByTestId('strip-color-chip')).toHaveText('Lottery');
      await expect(strip).toContainText('Lottery spot No. 1');
      await expect(strip).not.toContainText('playoff odds');
    },
  );

  signedInTest(
    'TEAMCARD-11 Verify: in the playoffs the strip shows the series score',
    async ({ page, context }) => {
      await routeAccountApi(context, [
        favoriteTeam('TOR', { tier: 'diehard' }),
        favoriteTeam('BOS'),
      ]);
      await routeHockeyApi(page, {
        standingsBody: standings({
          record: [50, 22, 10],
          clinchingIndicator: 'y',
        }),
        schedules: {
          TOR: [
            scheduleGame(
              2025021300,
              '2026-04-16T23:00:00Z',
              'TOR',
              'MTL',
              [3, 1],
            ),
            scheduleGame(
              2025030111,
              '2026-04-19T23:00:00Z',
              'TOR',
              'OTT',
              [4, 2],
            ),
            scheduleGame(2025030112, '2026-04-23T23:00:00Z', 'TOR', 'OTT'),
          ],
          BOS: [
            scheduleGame(
              2025030121,
              '2026-04-18T23:00:00Z',
              'BOS',
              'FLA',
              [3, 2],
            ),
            scheduleGame(
              2025030122,
              '2026-04-20T23:00:00Z',
              'BOS',
              'FLA',
              [1, 4],
            ),
            scheduleGame(
              2025030123,
              '2026-04-21T23:00:00Z',
              'FLA',
              'BOS',
              [2, 5],
            ),
            scheduleGame(2025030124, '2026-04-24T23:00:00Z', 'FLA', 'BOS'),
          ],
        },
        odds: playoffOdds({ TOR: 100, BOS: 100 }),
      });
      await openHome(page, '2026-04-22T17:00:00Z');

      const strip = secondStrip(page);
      await expect(strip).toContainText('Boston Bruins');
      await expect(strip).toContainText('Up 2-1 vs FLA');
      await expect(strip).not.toContainText('playoff odds');
    },
  );

  signedInTest(
    "TEAMCARD-11 Verify: in the primary team's off-season the strip shows on its own",
    async ({ page, context }) => {
      await routeAccountApi(context, [
        favoriteTeam('TOR', { tier: 'diehard' }),
        favoriteTeam('BOS'),
      ]);
      // Toronto is swept by Ottawa in round 1; Boston leads Florida 2-1.
      const torontoLosses = [1, 2, 3, 4].map((gameNumber) =>
        scheduleGame(
          Number(`202503011${gameNumber}`),
          `2026-04-${18 + gameNumber}T23:00:00Z`,
          'OTT',
          'TOR',
          [3, 1],
        ),
      );
      const api = await routeHockeyApi(page, {
        standingsBody: standings({
          record: [50, 22, 10],
          clinchingIndicator: 'y',
        }),
        schedules: {
          TOR: [
            scheduleGame(
              2025021300,
              '2026-04-16T23:00:00Z',
              'TOR',
              'MTL',
              [3, 1],
            ),
            ...torontoLosses,
          ],
          BOS: [
            scheduleGame(
              2025030121,
              '2026-04-18T23:00:00Z',
              'BOS',
              'FLA',
              [3, 2],
            ),
            scheduleGame(
              2025030122,
              '2026-04-20T23:00:00Z',
              'BOS',
              'FLA',
              [1, 4],
            ),
            scheduleGame(
              2025030123,
              '2026-04-21T23:00:00Z',
              'FLA',
              'BOS',
              [2, 5],
            ),
            scheduleGame(2025030124, '2026-04-24T23:00:00Z', 'FLA', 'BOS'),
          ],
        },
        odds: playoffOdds({ TOR: 100, BOS: 100 }),
      });
      await openHome(page, '2026-04-23T17:00:00Z');
      await waitForCardRequests(api, 'TOR');

      const strip = secondStrip(page);
      await expect(strip).toContainText('Boston Bruins');
      await expect(strip).toContainText('Up 2-1 vs FLA');
      await expect(teamCard(page)).toHaveCount(0);

      // TEAMCARD-15: tapping the lone strip opens Boston's card in place.
      await strip.getByRole('button', { name: /Boston Bruins/ }).click();
      await expect(
        strip.getByRole('heading', { name: 'Boston Bruins' }),
      ).toBeVisible();
      await expect(teamCard(page)).toHaveCount(0);
    },
  );

  signedInTest(
    "TEAMCARD-11 Verify: a failing second team's schedule hides only the strip",
    async ({ page, context }) => {
      const api = await routeTwoFavorites(page, context);
      api.failing.add('/team/schedule/MTL');
      await openHome(page);

      await expect(
        teamCard(page).getByRole('heading', { name: 'Toronto Maple Leafs' }),
      ).toBeVisible();
      // apiClient retries a 500 three times before the request fails.
      await expect
        .poll(
          () =>
            api.requested.filter((path) => path === '/team/schedule/MTL')
              .length,
          ERROR_TIMEOUT,
        )
        .toBeGreaterThanOrEqual(4);
      await expect(secondStrip(page)).toHaveCount(0);
      await expect(teamCard(page).getByRole('alert')).toHaveCount(0);
      await expect(page.getByText(/Couldn't load .*schedule/)).toHaveCount(0);
      await expect(teamCard(page)).toContainText('12-8-3 · 27 pts');
    },
  );

  for (const width of [375, 1280]) {
    for (const colorScheme of ['light', 'dark']) {
      test.describe(`${width} ${colorScheme}`, () => {
        test.use({ viewport: { width, height: 900 }, colorScheme });

        signedInTest(
          `TEAMCARD-11 Verify: the strip fits at ${width} ${colorScheme} with no horizontal scroll`,
          async ({ page, context }) => {
            await routeTwoFavorites(page, context);
            await openHome(page);
            const strip = secondStrip(page);
            await expect(strip).toContainText('62% playoff odds');
            await expectNoHorizontalScroll(page);
            const stripBox = await strip.boundingBox();
            const cardBox = await teamCard(page).boundingBox();
            expect(stripBox.x).toBeCloseTo(cardBox.x, 0);
            expect(stripBox.x + stripBox.width).toBeLessThanOrEqual(width);
          },
        );
      });
    }
  }

  // TEAMCARD-17: the accordion takes up to the league's limit of 3 teams,
  // the primary open and the others as slim strips in tier order.
  /** Boston's schedule: a loss, then at Toronto. */
  const BOSTON_GAMES = [
    scheduleGame(2026020392, '2026-12-10T00:00:00Z', 'BOS', 'NYR', [1, 4]),
    scheduleGame(2026020406, '2026-12-14T00:00:00Z', 'TOR', 'BOS'),
  ];

  /**
   * Boston (Curious, earliest), Toronto (Diehard, primary) and Montréal
   * (Fan), plus a fourth NHL favorite past the limit and an AHL one.
   */
  async function routeThreeFavorites(page, context) {
    await routeAccountApi(context, [
      favoriteTeam('BOS', {
        tier: 'curious',
        since: '2026-09-01T00:00:00.000Z',
      }),
      favoriteTeam('TOR', { tier: 'diehard', isPrimary: true }),
      favoriteTeam('MTL'),
      favoriteTeam('TBL', {
        tier: 'curious',
        since: '2026-11-01T00:00:00.000Z',
      }),
      favoriteTeam('TOR', { league: 'ahl', tier: 'diehard' }),
    ]);
    return routeHockeyApi(page, {
      schedules: {
        TOR: MID_SEASON_GAMES,
        MTL: MONTREAL_GAMES,
        BOS: BOSTON_GAMES,
        TBL: BOSTON_GAMES,
      },
      odds: playoffOdds({ TOR: 60, MTL: 61.6, BOS: 18.4 }),
    });
  }

  /** The favorite regions in page order, by name. */
  const readRegionOrder = (page) =>
    page
      .locator('main section[aria-label^="Your "]')
      .evaluateAll((regions) =>
        regions.map((region) => region.getAttribute('aria-label')),
      );

  signedInTest(
    'TEAMCARD-17 Verify: with 3 NHL favorites the primary is open and the other two are slim strips in tier order, with no fourth team',
    async ({ page, context }) => {
      await page.setViewportSize({ width: 1280, height: 900 });
      await routeThreeFavorites(page, context);
      await openHome(page);

      await expect(
        cardHeading(page, 'Your team', 'Toronto Maple Leafs'),
      ).toBeVisible();
      await expect(
        expandButton(page, 'Your second team', 'Montréal Canadiens'),
      ).toHaveAttribute('aria-expanded', 'false');
      await expect(
        expandButton(page, 'Your third team', 'Boston Bruins'),
      ).toHaveAttribute('aria-expanded', 'false');
      expect(await readRegionOrder(page)).toEqual([
        'Your team',
        'Your second team',
        'Your third team',
      ]);
      await expect(
        page
          .locator('main section[aria-label^="Your "]')
          .filter({ hasText: 'Tampa Bay Lightning' }),
      ).toHaveCount(0);
    },
  );

  signedInTest(
    'TEAMCARD-17 Verify: tapping the third strip opens it and collapses the others, and tapping the primary does the reverse',
    async ({ page, context }) => {
      await page.setViewportSize({ width: 1280, height: 900 });
      await routeThreeFavorites(page, context);
      await openHome(page);

      await expandButton(page, 'Your third team', 'Boston Bruins').click();
      await expect(
        cardHeading(page, 'Your third team', 'Boston Bruins'),
      ).toBeVisible();
      await expect(
        expandButton(page, 'Your team', 'Toronto Maple Leafs'),
      ).toBeVisible();
      await expect(
        expandButton(page, 'Your second team', 'Montréal Canadiens'),
      ).toBeVisible();
      await expect(
        page.getByRole('heading', { level: 2 }).filter({
          hasText: /Toronto Maple Leafs|Montréal Canadiens|Boston Bruins/,
        }),
      ).toHaveCount(1);
      expect(await readRegionOrder(page)).toEqual([
        'Your team',
        'Your second team',
        'Your third team',
      ]);

      await expandButton(page, 'Your team', 'Toronto Maple Leafs').click();
      await expect(
        cardHeading(page, 'Your team', 'Toronto Maple Leafs'),
      ).toBeVisible();
      await expect(
        expandButton(page, 'Your third team', 'Boston Bruins'),
      ).toBeVisible();
    },
  );

  for (const width of [375, 1280]) {
    for (const colorScheme of ['light', 'dark']) {
      test.describe(`${width} ${colorScheme}`, () => {
        test.use({ viewport: { width, height: 900 }, colorScheme });

        signedInTest(
          'TEAMCARD-17 Verify: three-team accordion screenshot with no horizontal scroll',
          async ({ page, context }, testInfo) => {
            await routeThreeFavorites(page, context);
            await openHome(page);
            await expect(
              expandButton(page, 'Your third team', 'Boston Bruins'),
            ).toBeVisible();
            await expectNoHorizontalScroll(page);
            const first = await teamCard(page).boundingBox();
            const third = await page
              .getByRole('region', { name: 'Your third team' })
              .boundingBox();
            const scroll = await page.evaluate(() => window.scrollY);
            await testInfo.attach(`accordion-three-${width}-${colorScheme}`, {
              body: await page.screenshot({
                fullPage: true,
                clip: {
                  x: 0,
                  y: first.y + scroll - 8,
                  width,
                  height: third.y + third.height - first.y + 16,
                },
              }),
              contentType: 'image/png',
            });
          },
        );
      });
    }
  }
});

// TEAMCARD-13: once the team's first playoff game starts, the card is a
// series card: round and game, both teams with series wins around the score
// (linking to the matchup page), a seven-game bar and the next game.
test.describe('playoff series', () => {
  test.use({ viewport: { width: 1280, height: 900 } });
  const series = (page) =>
    teamCard(page).getByRole('region', { name: 'Playoff series' });
  const regularSeasonFinal = scheduleGame(
    2025021300,
    '2026-04-16T23:00:00Z',
    'TOR',
    'MTL',
    [3, 1],
  );
  // Toronto leads Ottawa 2-1; Game 4 is at Ottawa on Apr 25.
  const LEADS_TWO_ONE = [
    regularSeasonFinal,
    scheduleGame(2025030111, '2026-04-19T23:00:00Z', 'TOR', 'OTT', [4, 2]),
    scheduleGame(2025030112, '2026-04-21T23:00:00Z', 'TOR', 'OTT', [1, 3]),
    scheduleGame(2025030113, '2026-04-23T23:00:00Z', 'OTT', 'TOR', [2, 5]),
    scheduleGame(2025030114, '2026-04-25T23:00:00Z', 'OTT', 'TOR'),
  ];
  const sweep = [1, 2, 3, 4].map((game) =>
    scheduleGame(
      Number(`202503011${game}`),
      `2026-04-${18 + game * 2}T23:00:00Z`,
      'TOR',
      'OTT',
      [4, 1],
    ),
  );

  async function routeTorontoPlayoffs(page, context, games) {
    await routeAccountApi(context, [favoriteTeam('TOR')]);
    return routeHockeyApi(page, {
      standingsBody: standings({
        record: [50, 22, 10],
        clinchingIndicator: 'x',
      }),
      schedules: { TOR: games },
      odds: playoffOdds({ TOR: 100 }),
    });
  }

  signedInTest(
    'TEAMCARD-13 Verify: mid-series the card shows the round, the score linking to the matchup, each game by its winner and the next game',
    async ({ page, context }) => {
      await routeTorontoPlayoffs(page, context, LEADS_TWO_ONE);
      await openHome(page, '2026-04-24T16:00:00Z');

      await expect(modeChip(page)).toHaveText('Playoffs');
      await expect(series(page)).toContainText('Round 1 · Game 4');
      const status = series(page).getByRole('link', { name: 'TOR leads 2-1' });
      await expect(status).toHaveAttribute(
        'href',
        /#\/matchup\?teamA=TOR&teamB=OTT$/,
      );
      const games = series(page).getByRole('list', {
        name: 'Games in the series',
      });
      await expect(games.getByRole('listitem')).toHaveCount(7);
      await expect(
        games.getByRole('listitem', { name: 'Game 2: OTT won' }),
      ).toHaveCount(1);
      await expect(
        games.getByRole('listitem', { name: 'Game 4: not played' }),
      ).toHaveCount(1);
      const next = series(page).getByRole('link', { name: /^Next: Game 4/ });
      await expect(next).toContainText('at OTT');
      await expect(next).toContainText('Tomorrow');
      // The series replaces the odds row, the badge and the Next game list.
      await expect(
        teamCard(page).getByRole('region', { name: 'Playoff odds' }),
      ).toHaveCount(0);
      await expect(teamCard(page).locator('.ds-aero-glass')).toHaveCount(0);
      await expect(
        teamCard(page).getByRole('heading', { name: 'Next game' }),
      ).toHaveCount(0);
      expect(await findTeamColorLeaks(page)).toEqual([]);
    },
  );

  signedInTest(
    'TEAMCARD-13 Verify: a won series waits for the next round, then shows it',
    async ({ page, context }) => {
      await routeTorontoPlayoffs(page, context, [regularSeasonFinal, ...sweep]);
      await openHome(page, '2026-04-27T16:00:00Z');
      await expect(series(page)).toContainText('Round 1');
      await expect(
        series(page).getByRole('link', { name: 'TOR wins 4-0' }),
      ).toBeVisible();
      await expect(series(page)).toContainText('Next round to be set');
    },
  );

  signedInTest(
    'TEAMCARD-13 Verify: the next round shows its opponent at 0-0 once scheduled',
    async ({ page, context }) => {
      await routeTorontoPlayoffs(page, context, [
        regularSeasonFinal,
        ...sweep,
        scheduleGame(2025030211, '2026-05-02T23:00:00Z', 'FLA', 'TOR'),
      ]);
      await openHome(page, '2026-04-30T16:00:00Z');
      await expect(series(page)).toContainText('Round 2 · Game 1');
      await expect(
        series(page).getByRole('link', { name: 'Series tied 0-0' }),
      ).toHaveAttribute('href', /teamA=TOR&teamB=FLA$/);
      await expect(
        series(page).getByRole('link', { name: /^Next: Game 1/ }),
      ).toContainText('at FLA');
    },
  );

  signedInTest(
    'TEAMCARD-13 Verify: a Game 7 loss hides the card',
    async ({ page, context }) => {
      const results = [
        [4, 2],
        [4, 2],
        [2, 4],
        [2, 4],
        [4, 2],
        [2, 4],
        [2, 3],
      ];
      const api = await routeTorontoPlayoffs(page, context, [
        regularSeasonFinal,
        ...results.map((score, index) =>
          scheduleGame(
            Number(`202503011${index + 1}`),
            `2026-04-${19 + index * 2}T23:00:00Z`,
            'TOR',
            'OTT',
            score,
          ),
        ),
      ]);
      await openHome(page, '2026-05-03T16:00:00Z');
      await waitForCardRequests(api, 'TOR');
      await expect(teamCard(page)).toHaveCount(0);
    },
  );

  for (const width of [375, 1280]) {
    for (const colorScheme of ['light', 'dark']) {
      test.describe(`${width} ${colorScheme}`, () => {
        test.use({ viewport: { width, height: 900 }, colorScheme });

        signedInTest(
          'TEAMCARD-13 Verify: series card screenshot with no horizontal scroll',
          async ({ page, context }, testInfo) => {
            await routeTorontoPlayoffs(page, context, LEADS_TWO_ONE);
            await openHome(page, '2026-04-24T16:00:00Z');
            await expect(series(page)).toContainText('TOR leads 2-1');
            await expectNoHorizontalScroll(page);
            expect(await findTeamColorLeaks(page)).toEqual([]);
            await testInfo.attach(`series-${width}-${colorScheme}`, {
              body: await teamCard(page).screenshot(),
              contentType: 'image/png',
            });
          },
        );
      });
    }
  }
});
