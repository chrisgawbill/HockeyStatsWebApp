const { test, expect } = await import(process.env.SPOTTER_TEST_MODULE);
import { SEASON, routeAhlApi } from '../src/test/fixtures/ahlLeague.mjs';

// HOME-HUB-02: the Leagues page, its Schedule / Standings / Team list pills,
// and the old page addresses redirecting under /leagues. NHL calls fall
// through to Spotter's recorded fixtures; every `league=ahl` call is
// answered from the synthetic AHL league.
test.use({ spotterSession: 'anonymous' });

/** The pill row shared by the Leagues page and its sub-pages. */
const leaguePills = (page) =>
  page.getByRole('navigation', { name: 'League pages' });

/** The hash route of the current page, without the query. */
function currentRoute(page) {
  return new URL(page.url()).hash.split('?')[0];
}

test('HOME-HUB-02 Verify: the Leagues page shows its controls, pills and league-wide sections', async ({
  page,
}) => {
  await page.goto('./#/leagues');
  await expect(
    page.getByRole('heading', { level: 1, name: 'Leagues' }),
  ).toBeAttached();
  const pills = leaguePills(page);
  await expect(pills.getByRole('link')).toHaveText([
    'Overview',
    'Schedule',
    'Standings',
    'Team list',
  ]);
  await expect(pills.locator('[aria-current="page"]')).toHaveText('Overview');
  await expect(
    page.getByRole('heading', { name: /Stat leaders|Skater leaders/ }).first(),
  ).toBeVisible();
  await expect(page.locator('#draft-lottery')).toBeAttached();
});

test('HOME-HUB-02 Verify: each pill opens its page under /leagues, marked current', async ({
  page,
}) => {
  await page.goto('./#/leagues');
  for (const [label, route] of [
    ['Schedule', '#/leagues/schedule'],
    ['Standings', '#/leagues/standings'],
    ['Team list', '#/leagues/teams'],
  ]) {
    await leaguePills(page).getByRole('link', { name: label }).click();
    await expect.poll(() => currentRoute(page)).toBe(route);
    await expect(
      leaguePills(page).getByRole('link', { name: label }),
    ).toHaveAttribute('aria-current', 'page');
  }
});

test('HOME-HUB-02 Verify: the pages follow the league and season picked on the Leagues page', async ({
  page,
}) => {
  await routeAhlApi(page);
  await page.goto(`./#/leagues?league=ahl&season=${SEASON}`);
  await leaguePills(page).getByRole('link', { name: 'Standings' }).click();
  await expect.poll(() => currentRoute(page)).toBe('#/leagues/standings');
  await expect(page).toHaveURL(/league=ahl/);
  await expect(page).toHaveURL(new RegExp(`season=${SEASON}`));
  await expect(page.getByAltText('Marlies logo').first()).toBeVisible();
});

test('HOME-HUB-02 Verify: old addresses redirect under /leagues, keep the query, and leave no history entry', async ({
  page,
}) => {
  for (const [oldRoute, newRoute] of [
    ['#/schedule', '#/leagues/schedule'],
    ['#/standings', '#/leagues/standings'],
    ['#/teamList', '#/leagues/teams'],
  ]) {
    await page.goto('./#/leagues');
    // The app adds the remembered season to the address; let it settle first.
    await expect(page).toHaveURL(/#\/leagues\?.*season=/);
    await page.goto(`./${oldRoute}?league=ahl&season=${SEASON}`);
    await expect.poll(() => currentRoute(page)).toBe(newRoute);
    expect(page.url()).toContain(`league=ahl&season=${SEASON}`);
    await page.goBack();
    await expect.poll(() => currentRoute(page)).toBe('#/leagues');
    await expect(page).toHaveURL(/#\/leagues\?/);
  }
  await page.goto('./#/leagues/nothing-here');
  await expect.poll(() => currentRoute(page)).toBe('#/leagues');
});

/** The visible nav destination links (the desktop header or the phone bottom bar). */
const navLinks = (page) =>
  page
    .getByRole('navigation', { name: /^(Site|Primary)$/ })
    .getByRole('link')
    .filter({ visible: true });

test('HOME-HUB-03 Verify: the nav is Home, Leagues, Rink Quest and the header has no league or season control', async ({
  page,
}) => {
  await page.goto('./#/');
  await expect(navLinks(page)).toHaveText([/Home/, /Leagues/, /Rink Quest/]);
  const siteNav = page.getByRole('navigation', { name: 'Site' });
  await expect(siteNav.getByRole('group', { name: 'League' })).toHaveCount(0);
  await expect(siteNav.getByText('League', { exact: true })).toHaveCount(0);
  await expect(siteNav.getByText('Season', { exact: true })).toHaveCount(0);
  // Desktop keeps search in the header; phones open it from the search button.
  const viewport = page.viewportSize();
  if (viewport && viewport.width > 1000) {
    await expect(
      page.getByRole('textbox', { name: 'Search teams or games' }),
    ).toBeVisible();
  }
});

test('HOME-HUB-03 Verify: the Leagues tab is current on the Leagues page and its sub-pages', async ({
  page,
}) => {
  await page.goto('./#/');
  await navLinks(page).filter({ hasText: 'Leagues' }).click();
  await expect.poll(() => currentRoute(page)).toBe('#/leagues');
  for (const label of [null, 'Standings', 'Schedule', 'Team list']) {
    if (label) {
      await leaguePills(page).getByRole('link', { name: label }).click();
    }
    await expect(navLinks(page).filter({ hasText: 'Leagues' })).toHaveAttribute(
      'aria-current',
      'page',
    );
    await expect(
      navLinks(page).filter({ hasText: 'Home' }),
    ).not.toHaveAttribute('aria-current', 'page');
  }
});

// HOME-HUB-06: the pickers stand in for the Leagues title, and every
// sub-page leads back to the Leagues page from the same pill row.
test('HOME-HUB-06 Verify: the Leagues page has no visible title text, only the league and season pickers above its sections', async ({
  page,
}) => {
  await page.goto('./#/leagues');
  await expect(page.getByText(/around the league/)).toHaveCount(0);
  await expect(
    page.getByRole('heading', { level: 1, name: 'Leagues' }),
  ).toBeHidden();
  await expect(
    page.getByRole('button', { name: /^\d{4}–\d{2}$/ }),
  ).toBeVisible();
});

test('HOME-HUB-06 Verify: Overview leads back to the Leagues page from each sub-page, without the nav tab', async ({
  page,
}) => {
  for (const route of ['schedule', 'standings', 'teams']) {
    await page.goto(`./#/leagues/${route}`);
    await leaguePills(page).getByRole('link', { name: 'Overview' }).click();
    await expect.poll(() => currentRoute(page)).toBe('#/leagues');
    await expect(
      leaguePills(page).getByRole('link', { name: 'Overview' }),
    ).toHaveAttribute('aria-current', 'page');
  }
});

for (const width of [375, 1280]) {
  test(`HOME-HUB-06 Verify: the pill row sits in the same place on every Leagues page and fits at ${width} without scrolling`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    const tops = [];
    for (const route of ['', '/schedule', '/standings', '/teams']) {
      await page.goto(`./#/leagues${route}`);
      const list = leaguePills(page).locator('ul');
      await expect(list).toBeVisible();
      tops.push(Math.round((await list.boundingBox()).y));
      expect(
        await list.evaluate((row) => row.scrollWidth <= row.clientWidth),
      ).toBe(true);
    }
    expect(new Set(tops).size).toBe(1);
  });
}
