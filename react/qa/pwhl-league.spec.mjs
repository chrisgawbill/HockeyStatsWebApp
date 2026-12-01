const { test, expect } = await import(process.env.SPOTTER_TEST_MODULE);
import { routeAhlApi } from '../src/test/fixtures/ahlLeague.mjs';

// The NHL/AHL/PWHL toggle. The app is served with VITE_PWHL_MOCK=true, so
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

const leagueToggle = (page) =>
  page.getByRole('group', { name: 'League' }).first();

/** Clicks a league button and waits for the URL to say where it went. */
async function switchLeague(page, label, urlPattern) {
  await leagueToggle(page).getByRole('button', { name: label }).click();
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

test.describe('PWHL toggle, phone layout', () => {
  test.use({ viewport: { width: 360, height: 800 } });

  test('PWHL-01 Verify: the three league buttons fit the phone screen without sideways scroll', async ({
    page,
  }) => {
    await page.goto('./#/standings?league=pwhl');
    for (const label of ['NHL', 'AHL', 'PWHL']) {
      const button = leagueToggle(page).getByRole('button', { name: label });
      await expect(button).toBeVisible();
      const box = await button.boundingBox();
      expect(box.x).toBeGreaterThanOrEqual(0);
      expect(box.x + box.width).toBeLessThanOrEqual(360);
    }
    await expect(standingsTeamLogo(page, 'Sceptres')).toBeVisible();
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    );
    expect(overflow).toBeLessThanOrEqual(0);
  });
});

test('PWHL-01 Verify: a PWHL link opens the PWHL and the device remembers it', async ({
  page,
}) => {
  await page.goto('./#/standings?league=pwhl');
  await expect(
    leagueToggle(page).getByRole('button', { name: 'PWHL' }),
  ).toHaveAttribute('aria-pressed', 'true');

  await page.goto('./#/standings');
  await expect(page).toHaveURL(/league=pwhl/);
  await expect(standingsTeamLogo(page, 'Sceptres')).toBeVisible();
});
