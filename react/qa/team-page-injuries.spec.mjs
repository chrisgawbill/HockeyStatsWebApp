const { test, expect } = await import(process.env.SPOTTER_TEST_MODULE);

// TEAMCARD-09: the team page's Injuries section, under the roster. The team
// page's own data and the injuries are synthetic; every other call falls
// through to Spotter's recorded fixtures. The clock is pinned so the current
// season (2026-27) and "back in ~N days" are known.
test.use({ spotterSession: 'anonymous', timezoneId: 'America/Toronto' });

const API = 'http://api.spotter.test';
const NOW = '2026-12-12T17:00:00Z';

// apiClient retries a failed request three times (1s, 2s, 4s) before the
// section shows its error.
const ERROR_TIMEOUT = { timeout: 15_000 };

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

/** The favorite team card's TEAMCARD-08 injuries, in ESPN's order. */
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

/**
 * Synthetic team page data (a team summary and empty tables) and injuries.
 * Returns the state the routes read: set `injuries` to null to answer 503,
 * as the API does when no source answers; `requested` lists the paths.
 */
async function routeTeamPage(page, injuries = TORONTO_INJURIES) {
  const api = { injuries, requested: [] };
  await page.route(`${API}/**`, (route) => {
    const path = new URL(route.request().url()).pathname;
    api.requested.push(path);
    if (path === '/team/injuries/TOR') {
      return api.injuries
        ? route.fulfill({ json: api.injuries })
        : route.fulfill({
            status: 503,
            json: { error: 'Injury data is unavailable right now.' },
          });
    }
    if (/^\/team\/\d+$/.test(path)) {
      return route.fulfill({
        json: {
          data: [{ teamFullName: 'Toronto Maple Leafs', wins: 12, losses: 8 }],
        },
      });
    }
    if (path.startsWith('/team/roster/')) {
      return route.fulfill({ json: { players: [] } });
    }
    if (path.startsWith('/team/schedule/')) {
      return route.fulfill({ json: { games: [] } });
    }
    if (path.startsWith('/player/')) {
      return route.fulfill({
        json: path.endsWith('/summary') ? [] : { data: [] },
      });
    }
    return route.fallback();
  });
  return api;
}

async function openTeamPage(page, query = '') {
  await page.clock.setFixedTime(new Date(NOW));
  await page.goto(`./#/team/TOR${query}`);
  await expect(page.getByRole('heading', { name: 'Roster' })).toBeVisible();
}

const injuriesSection = (page) =>
  page.getByRole('region', { name: 'Injuries', exact: true });

test.describe('team page injuries', () => {
  test.use({ viewport: { width: 1280, height: 900 } });

  test('TEAMCARD-09 Verify: the team page lists every injured player under the roster, in the card order and wording', async ({
    page,
  }) => {
    await routeTeamPage(page);
    await openTeamPage(page);

    const section = injuriesSection(page);
    const rows = section.getByRole('listitem');
    await expect(rows).toHaveCount(4);
    await expect(rows.nth(0)).toHaveText(
      /Porter Martone\s*RW · Illness\s*Day-to-day · back in ~2 days/,
    );
    await expect(rows.nth(1)).toHaveText(
      /Dan Vladar\s*G · Lower Body\s*Injured reserve · back in ~22 days/,
    );
    await expect(rows.nth(2)).toHaveText(/Dee Tee\s*LW\s*Day-to-day/);
    await expect(rows.nth(3)).toHaveText(/Max Out\s*D\s*Out, no timeline/);
    await expect(section).not.toContainText('more injured');
    await expect(section).toContainText('Updated Dec 12');
    await expect(
      rows.nth(0).locator('svg[data-icon="illness"]'),
    ).toHaveAttribute('aria-hidden', 'true');

    // The same tints as the card: injured reserve red, day-to-day amber.
    const statusColor = (row, words) =>
      row
        .getByText(words, { exact: true })
        .evaluate((element) => getComputedStyle(element).color);
    const themeColor = (token) =>
      page.evaluate((name) => {
        const probe = document.createElement('span');
        probe.style.color = `var(${name})`;
        document.body.append(probe);
        const color = getComputedStyle(probe).color;
        probe.remove();
        return color;
      }, token);
    expect(await statusColor(rows.nth(1), 'Injured reserve')).toBe(
      await themeColor('--color-danger'),
    );
    expect(await statusColor(rows.nth(0), 'Day-to-day')).toBe(
      await themeColor('--ds-color-warning'),
    );

    // Directly under the roster, before the schedule, with its own anchor.
    const rosterBox = await page
      .getByRole('heading', { name: 'Roster' })
      .boundingBox();
    const sectionBox = await section.boundingBox();
    const scheduleBox = await page.locator('#schedule').boundingBox();
    expect(sectionBox.y).toBeGreaterThan(rosterBox.y);
    expect(sectionBox.y).toBeLessThan(scheduleBox.y);
    const navLink = page
      .getByRole('navigation', { name: 'Team sections' })
      .getByRole('link', { name: 'Injuries' });
    await expect(navLink).toHaveAttribute(
      'href',
      /#\/team\/TOR\?.*#injuries$/,
    );
    await navLink.click();
    await expect(navLink).toHaveAttribute('aria-current', 'true');
  });

  test('TEAMCARD-09 Verify: a healthy team shows No injuries', async ({
    page,
  }) => {
    await routeTeamPage(page, { ...TORONTO_INJURIES, players: [] });
    await openTeamPage(page);
    await expect(injuriesSection(page)).toContainText('No injuries');
    await expect(injuriesSection(page).getByRole('listitem')).toHaveCount(0);
  });

  test('TEAMCARD-09 Verify: a failing injuries call errors only its section, and Try again recovers it', async ({
    page,
  }) => {
    const api = await routeTeamPage(page, null);
    await openTeamPage(page);

    const section = injuriesSection(page);
    await expect(section.getByRole('alert')).toContainText(
      "Couldn't load injuries.",
      ERROR_TIMEOUT,
    );
    await expect(page.getByRole('heading', { name: 'Roster' })).toBeVisible();
    await expect(
      page.getByRole('heading', { name: "Couldn't load team" }),
    ).toHaveCount(0);

    api.injuries = TORONTO_INJURIES;
    await section.getByRole('button', { name: 'Try again' }).click();
    await expect(section.getByRole('listitem')).toHaveCount(4);
  });

  test('TEAMCARD-09 Verify: a past season and the AHL view have no injuries section', async ({
    page,
  }) => {
    const api = await routeTeamPage(page);
    await openTeamPage(page, '?season=20252026');
    await expect(injuriesSection(page)).toHaveCount(0);
    await expect(
      page
        .getByRole('navigation', { name: 'Team sections' })
        .getByRole('link', { name: 'Injuries' }),
    ).toHaveCount(0);

    await page.goto('./#/team/TOR?league=ahl');
    await expect(page.getByRole('heading', { name: 'Roster' })).toBeVisible();
    await expect(injuriesSection(page)).toHaveCount(0);
    expect(api.requested).not.toContain('/team/injuries/TOR');
  });
});

for (const width of [375, 1280]) {
  for (const colorScheme of ['light', 'dark']) {
    test.describe(`team page injuries ${width} ${colorScheme}`, () => {
      test.use({ viewport: { width, height: 900 }, colorScheme });

      test(`TEAMCARD-09 Verify: the section fits at ${width} ${colorScheme} with no horizontal scroll`, async ({
        page,
      }) => {
        await page.addInitScript((scheme) => {
          localStorage.setItem('theme', scheme);
        }, colorScheme);
        await routeTeamPage(page);
        await openTeamPage(page);
        await expect(injuriesSection(page).getByRole('listitem')).toHaveCount(
          4,
        );
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth - window.innerWidth,
        );
        expect(overflow).toBeLessThanOrEqual(0);
      });
    });
  }
}
