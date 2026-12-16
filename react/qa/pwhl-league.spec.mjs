const { test, expect } = await import(process.env.SPOTTER_TEST_MODULE);
import { routeAhlApi } from '../src/test/fixtures/ahlLeague.mjs';
import {
  expectLeague,
  leaguePillTrigger,
  openLeaguePill,
  openLeaguesPage,
  switchLeagueAndReturn,
} from '../src/test/fixtures/leaguePicker.mjs';

// The NHL/AHL/PWHL toggle, on the Leagues page since HOME-HUB-03. The app is served with VITE_PWHL_MOCK=true, so
// every `league=pwhl` call is answered by src/lib/pwhlMock.ts. NHL calls fall
// through to Spotter's recorded fixtures; `league=ahl` calls use routeAhlApi.
test.use({ spotterSession: 'anonymous' });

const VIEWPORTS = [
  { name: 'desktop', size: { width: 1280, height: 900 } },
  { name: 'phone', size: { width: 360, height: 800 } },
];
const POINTS_NOTE = '3 pts regulation win · 2 OT/SO win · 1 OT/SO loss';

/** Marks the document so a full reload is detectable. */
async function markDocument(page) {
  await page.evaluate(() => {
    window.__pwhl01Marker = true;
  });
}

const hasMarker = (page) => page.evaluate(() => window.__pwhl01Marker);

/** Picks a league on the Leagues page, comes back, and waits for the URL to say where it went. */
async function switchLeague(page, label, urlPattern) {
  await switchLeagueAndReturn(page, label);
  await expect(page).toHaveURL(urlPattern);
}

/** A standings row's team logo; phones show no team names, only logo alt text. */
const standingsTeamLogo = (page, teamName) =>
  page.getByAltText(`${teamName} logo`).first();

for (const { name, size } of VIEWPORTS) {
  test.describe(`PWHL toggle, ${name}`, () => {
    test.use({ viewport: size });

    test(`PWHL-01 Verify: standings switch NHL, AHL, PWHL and back without a reload (${name})`, async ({
      page,
    }) => {
      await routeAhlApi(page);
      await page.goto('./#/standings');
      await expect(standingsTeamLogo(page, 'Maple Leafs')).toBeVisible();
      await markDocument(page);

      await switchLeague(page, 'AHL', /league=ahl/);
      await expect(standingsTeamLogo(page, 'Marlies')).toBeVisible();
      await expect(page.getByText(POINTS_NOTE)).toHaveCount(0);
      await expect(
        page.getByRole('button', { name: 'Division', exact: true }),
      ).toBeVisible();

      await switchLeague(page, 'PWHL', /league=pwhl/);
      await expect(standingsTeamLogo(page, 'Sceptres')).toBeVisible();
      await expect(page.getByText(POINTS_NOTE)).toBeVisible();
      await expect(page.getByText('Maple Leafs')).toHaveCount(0);
      await expect(page.getByText('Marlies')).toHaveCount(0);
      await expect(
        page.getByRole('button', { name: 'Division', exact: true }),
      ).toHaveCount(0);

      await switchLeague(page, 'NHL', /^(?!.*league=)/);
      await expect(standingsTeamLogo(page, 'Maple Leafs')).toBeVisible();
      await expect(page.getByText(POINTS_NOTE)).toHaveCount(0);
      expect(await hasMarker(page)).toBe(true);
    });

    test(`PWHL-01 Verify: the schedule shows a PWHL mock final after the switch (${name})`, async ({
      page,
    }) => {
      await routeAhlApi(page);
      await page.goto('./#/schedule?view=month&date=2026-11-21');
      await markDocument(page);

      await switchLeague(page, 'AHL', /league=ahl/);
      await switchLeague(page, 'PWHL', /league=pwhl/);
      await expect(page.getByLabel(/BOS (@|at) TOR/).first()).toBeVisible();

      await switchLeague(page, 'NHL', /^(?!.*league=)/);
      expect(await hasMarker(page)).toBe(true);
    });

    test(`PWHL-01 Verify: the TOR team page shows the Sceptres in the PWHL (${name})`, async ({
      page,
    }) => {
      await routeAhlApi(page);
      await page.goto('./#/team/TOR');
      await markDocument(page);

      await switchLeague(page, 'AHL', /league=ahl/);
      await expect(
        page.getByRole('heading', { name: 'Toronto Marlies', level: 1 }),
      ).toBeVisible();

      await switchLeague(page, 'PWHL', /league=pwhl/);
      await expect(
        page.getByRole('heading', { name: 'Toronto Sceptres', level: 1 }),
      ).toBeVisible();
      await expect(page.getByText('Maple Leafs')).toHaveCount(0);
      await expect(page.getByText('Marlies')).toHaveCount(0);

      await switchLeague(page, 'NHL', /^(?!.*league=)/);
      await expect(
        page.getByRole('heading', { name: 'Toronto Maple Leafs', level: 1 }),
      ).toBeVisible();
      expect(await hasMarker(page)).toBe(true);
    });
  });
}

test.describe('PWHL league pill, phone layout', () => {
  test.use({ viewport: { width: 360, height: 800 } });

  /** Expects the element's box to sit fully inside the 360px viewport. */
  async function expectFullyOnScreen(locator) {
    await expect(locator).toBeVisible();
    const box = await locator.boundingBox();
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(360);
  }

  /** Expects the pill's text to be shown in full, not cut by an ellipsis. */
  async function expectNotTruncated(locator) {
    const isCut = await locator.evaluate(
      (element) => element.scrollWidth > element.clientWidth,
    );
    expect(isCut).toBe(false);
  }

  test('PWHL-01 Verify: the league pill and the season pill fit the phone screen on the Leagues page', async ({
    page,
  }) => {
    await page.goto('./#/leagues?league=pwhl');
    const main = page.getByRole('main');
    const leaguePill = leaguePillTrigger(page);
    const seasonPill = main
      .getByText('Season', { exact: true })
      .locator('..')
      .getByRole('button');
    await expect(leaguePill).toHaveText('PWHL');
    await expect(seasonPill).toHaveText('2026–27');
    await expectFullyOnScreen(leaguePill);
    await expectFullyOnScreen(seasonPill);
    await expectNotTruncated(leaguePill);
    await expectNotTruncated(seasonPill);
    await expect(page.getByRole('group', { name: 'League' })).toHaveCount(0);

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    );
    expect(overflow).toBeLessThanOrEqual(0);
  });

  test('PWHL-01 Verify: the league pill lists NHL, AHL and PWHL and switches without a reload', async ({
    page,
  }) => {
    await routeAhlApi(page);
    await page.goto('./#/standings');
    await expect(standingsTeamLogo(page, 'Maple Leafs')).toBeVisible();
    await markDocument(page);

    await openLeaguesPage(page);
    const listbox = await openLeaguePill(page);
    await expect(listbox.getByRole('option')).toHaveText([
      'NHL',
      'AHL',
      'PWHL',
    ]);
    await listbox.getByRole('option', { name: 'AHL', exact: true }).click();

    await expect(page).toHaveURL(/league=ahl/);
    await expectLeague(page, 'AHL');
    await page
      .getByRole('navigation', { name: 'League pages' })
      .getByRole('link', { name: 'Standings' })
      .click();
    await expect(standingsTeamLogo(page, 'Marlies')).toBeVisible();
    expect(await hasMarker(page)).toBe(true);
  });
});

test('PWHL-01 Verify: a PWHL link opens the PWHL and the device remembers it', async ({
  page,
}) => {
  await page.goto('./#/standings?league=pwhl');
  await openLeaguesPage(page);
  await expectLeague(page, 'PWHL');

  await page.goto('./#/standings');
  await expect(page).toHaveURL(/league=pwhl/);
  await expect(standingsTeamLogo(page, 'Sceptres')).toBeVisible();
});

test('PWHL-01 Verify: the home standings card shows conferences only in the PWHL', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await routeAhlApi(page);
  await page.goto('./#/?league=ahl');
  const divisionButton = page.getByRole('button', {
    name: 'Division',
    exact: true,
  });
  await expect(standingsTeamLogo(page, 'Marlies')).toBeVisible();
  await expect(divisionButton).toBeVisible();

  await switchLeague(page, 'PWHL', /league=pwhl/);
  await expect(standingsTeamLogo(page, 'Sceptres')).toBeVisible();
  await expect(
    page.getByRole('button', { name: 'Eastern', exact: true }),
  ).toBeVisible();
  await expect(divisionButton).toHaveCount(0);

  await switchLeague(page, 'AHL', /league=ahl/);
  await expect(divisionButton).toBeVisible();
});
