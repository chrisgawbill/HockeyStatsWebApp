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
    page.getByRole('heading', { level: 1, name: /around the league/ }),
  ).toBeVisible();
  const pills = leaguePills(page);
  await expect(pills.getByRole('link')).toHaveText([
    'Schedule',
    'Standings',
    'Team list',
  ]);
  await expect(pills.locator('[aria-current="page"]')).toHaveCount(0);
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

test('HOME-HUB-02 Verify: the header nav items open the pages under /leagues and stay highlighted', async ({
  page,
}) => {
  await page.goto('./#/');
  const nav = page.getByRole('navigation', { name: /Site|Primary/ });
  await nav
    .getByRole('link', { name: 'Standings' })
    .filter({ visible: true })
    .first()
    .click();
  await expect.poll(() => currentRoute(page)).toBe('#/leagues/standings');
  await expect(
    nav
      .getByRole('link', { name: 'Standings' })
      .filter({ visible: true })
      .first(),
  ).toHaveAttribute('aria-current', 'page');
});
