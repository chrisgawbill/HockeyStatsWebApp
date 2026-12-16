const { test, expect } = await import(process.env.SPOTTER_TEST_MODULE);

// TEAMCARD-16: the team page's section nav and section links land on the
// section and keep it there while the injuries list (loaded on its own, above
// Schedule) arrives late; the address keeps the route and the section. The
// team page's own data and the injuries are synthetic; every other call falls
// through to Spotter's recorded fixtures. The clock is pinned to the 2026-27
// season.
test.use({ spotterSession: 'anonymous', timezoneId: 'America/Toronto' });

const API = 'http://api.spotter.test';
const NOW = '2026-12-12T17:00:00Z';
/** Late enough that the section has landed before the injuries arrive. */
const INJURIES_DELAY_MS = 2000;

/** A full roster: five of each forward position, eight defense, three goalies. */
function buildRoster() {
  const players = [];
  let playerId = 8470000;
  for (const [position, count] of [
    ['C', 5],
    ['L', 5],
    ['R', 5],
    ['D', 8],
    ['G', 3],
  ]) {
    for (let index = 0; index < count; index++) {
      playerId += 1;
      players.push({
        id: playerId,
        name: `${position}${index} Player`,
        position,
        number: index + 10,
      });
    }
  }
  return players;
}

const INJURIES = {
  updatedAt: '2026-12-12T12:00:00.000Z',
  source: 'espn',
  players: Array.from({ length: 6 }, (_, index) => ({
    playerId: 8480000 + index,
    name: `Hurt ${index}`,
    position: 'C',
    status: 'out',
    detail: 'Upper Body',
    expectedReturn: null,
    lastUpdated: '2026-12-12T12:00:00.000Z',
    source: 'espn',
  })),
};

/** Synthetic Toronto team page data, with the injuries answered after `injuriesDelayMs`. */
async function routeTeamPage(page, injuriesDelayMs = 0) {
  const roster = buildRoster();
  await page.route(`${API}/**`, async (route) => {
    const path = new URL(route.request().url()).pathname;
    if (path === '/team/injuries/TOR') {
      await new Promise((resolve) => setTimeout(resolve, injuriesDelayMs));
      return route.fulfill({ json: INJURIES });
    }
    if (/^\/team\/\d+$/.test(path)) {
      return route.fulfill({
        json: {
          data: [{ teamFullName: 'Toronto Maple Leafs', wins: 12, losses: 8 }],
        },
      });
    }
    if (path.startsWith('/team/roster/')) {
      return route.fulfill({ json: { players: roster } });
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
}

async function openTeamPage(page, address, injuriesDelayMs = 0) {
  await page.setViewportSize({ width: 390, height: 700 });
  await routeTeamPage(page, injuriesDelayMs);
  await page.clock.setFixedTime(new Date(NOW));
  await page.goto(address);
  await page.getByRole('heading', { name: 'Roster' }).waitFor();
}

const injuriesListed = (page) => page.getByText('Hurt 0');

/** #schedule's viewport top, its scroll margin, and whether the page is at its bottom. */
function readSchedulePlace(page) {
  return page.evaluate(() => {
    const schedule = document.getElementById('schedule');
    const root = document.documentElement;
    return {
      top: schedule.getBoundingClientRect().top,
      scrollMargin: parseFloat(getComputedStyle(schedule).scrollMarginTop),
      isAtPageBottom:
        window.scrollY + window.innerHeight >= root.scrollHeight - 2,
      scrollY: window.scrollY,
    };
  });
}

/** Waits until the page stops scrolling, then returns where #schedule is. */
async function waitForLanding(page) {
  let lastScrollY = Number.NaN;
  await expect
    .poll(
      async () => {
        const { scrollY } = await readSchedulePlace(page);
        const isStill = Math.abs(scrollY - lastScrollY) < 1;
        lastScrollY = scrollY;
        return isStill;
      },
      { intervals: [150] },
    )
    .toBe(true);
  return readSchedulePlace(page);
}

/** #schedule sits at its scroll-margin position, or the page cannot scroll further. */
function expectLandedOnSchedule(place) {
  if (!place.isAtPageBottom) {
    expect(Math.abs(place.top - place.scrollMargin)).toBeLessThanOrEqual(4);
  }
  expect(place.top).toBeLessThan(700);
}

/** The page's scroll anchoring: "none" while a section is held. */
const readOverflowAnchor = (page) =>
  page.evaluate(
    () => getComputedStyle(document.documentElement).overflowAnchor,
  );

const scheduleNavLink = (page) =>
  page
    .getByRole('navigation', { name: 'Team sections' })
    .getByRole('link', { name: 'Schedule' });

test('TEAMCARD-16 Verify: a Schedule nav click keeps Schedule where it landed while injuries arrive, focuses it, and the address reopens there', async ({
  page,
}, testInfo) => {
  await openTeamPage(page, './#/team/TOR', INJURIES_DELAY_MS);
  await scheduleNavLink(page).click();
  const landed = await waitForLanding(page);
  await expect(injuriesListed(page)).toHaveCount(0);
  expectLandedOnSchedule(landed);

  await expect(injuriesListed(page)).toHaveCount(1);
  await page.waitForTimeout(500);
  await testInfo.attach('schedule-after-late-injuries-390', {
    body: await page.screenshot(),
    contentType: 'image/png',
  });
  const afterInjuries = await readSchedulePlace(page);
  expect(Math.abs(afterInjuries.top - landed.top)).toBeLessThanOrEqual(4);

  expect(
    await page.evaluate(() =>
      Boolean(document.activeElement?.closest('#schedule')),
    ),
  ).toBe(true);
  await expect(page).toHaveURL(/#\/team\/TOR\?.*#schedule$/);

  await page.reload();
  await page.getByRole('heading', { name: 'Roster' }).waitFor();
  await expect(injuriesListed(page)).toHaveCount(1, { timeout: 10_000 });
  expectLandedOnSchedule(await waitForLanding(page));
  await expect(page).toHaveURL(/#\/team\/TOR\?.*#schedule$/);
});

test('TEAMCARD-16 Verify: a #/team/TOR#schedule link opens at Schedule and keeps the section in the address', async ({
  page,
}) => {
  await openTeamPage(page, './#/team/TOR#schedule', INJURIES_DELAY_MS);
  await expect(page).toHaveURL(/#\/team\/TOR\?season=\d+#schedule$/);
  await expect(injuriesListed(page)).toHaveCount(1, { timeout: 10_000 });
  await page.waitForTimeout(500);
  expectLandedOnSchedule(await waitForLanding(page));
});

test('TEAMCARD-16 Verify: a legacy ?tab=schedule link still lands on Schedule and keeps the team route', async ({
  page,
}) => {
  await openTeamPage(page, './#/team/TOR?tab=schedule', INJURIES_DELAY_MS);
  await expect(page).toHaveURL(/#\/team\/TOR\?season=\d+#schedule$/);
  await expect(injuriesListed(page)).toHaveCount(1, { timeout: 10_000 });
  await page.waitForTimeout(500);
  expectLandedOnSchedule(await waitForLanding(page));
  await expect(
    page.getByRole('heading', { name: 'Toronto Maple Leafs' }).first(),
  ).toBeVisible();
});

test('TEAMCARD-16 Verify: the fan scrolling after landing is never fought', async ({
  page,
}) => {
  await openTeamPage(page, './#/team/TOR');
  await expect(injuriesListed(page)).toHaveCount(1);
  await scheduleNavLink(page).click();
  const landed = await waitForLanding(page);
  // The page is held right after landing, with scroll anchoring off.
  expect(await readOverflowAnchor(page)).toBe('none');

  await page.mouse.move(200, 400);
  await page.mouse.wheel(0, -300);
  const scrolled = await waitForLanding(page);
  expect(scrolled.scrollY).toBeLessThan(landed.scrollY - 100);
  expect(await readOverflowAnchor(page)).toBe('auto');
  await page.waitForTimeout(1000);
  expect((await readSchedulePlace(page)).scrollY).toBeCloseTo(
    scrolled.scrollY,
    0,
  );
});

const navLink = (page, name) =>
  page
    .getByRole('navigation', { name: 'Team sections' })
    .getByRole('link', { name });

test('TEAMCARD-16 Verify: the nav keeps a clicked section highlighted while it is held and the last one at the page bottom, and the section is focusable only while focused', async ({
  page,
}) => {
  await openTeamPage(page, './#/team/TOR', INJURIES_DELAY_MS);
  await scheduleNavLink(page).click();
  await waitForLanding(page);
  await expect(scheduleNavLink(page)).toHaveAttribute('aria-current', 'true');
  await expect(injuriesListed(page)).toHaveCount(1);
  await page.waitForTimeout(500);
  await expect(scheduleNavLink(page)).toHaveAttribute('aria-current', 'true');
  // Once the hold has ended, Schedule (too short to reach the scroll-spy
  // band) stays highlighted because the page is at its bottom.
  await page.waitForTimeout(4000);
  expect((await readSchedulePlace(page)).isAtPageBottom).toBe(true);
  await expect(scheduleNavLink(page)).toHaveAttribute('aria-current', 'true');

  const schedule = page.locator('#schedule');
  await expect(schedule).toHaveAttribute('tabindex', '-1');
  await navLink(page, 'Roster').click();
  await expect(navLink(page, 'Roster')).toHaveAttribute('aria-current', 'true');
  await expect(schedule).not.toHaveAttribute('tabindex', /.*/);
  await expect(page.locator('#roster')).toHaveAttribute('tabindex', '-1');
});

/** Each roster spot's transition: the longest duration plus its delay, in ms. */
function readSpotTimings(page) {
  return page.locator('[class*="spot--"]').evaluateAll((spots) => {
    const toMs = (value) =>
      Math.max(
        ...value
          .split(',')
          .map((part) =>
            part.trim().endsWith('ms')
              ? parseFloat(part)
              : parseFloat(part) * 1000,
          ),
      );
    return spots.map((spot) => {
      const style = getComputedStyle(spot);
      return {
        duration: toMs(style.transitionDuration),
        delay: toMs(style.transitionDelay),
      };
    });
  });
}

test('TEAMCARD-16 Verify: a line’s spots finish animating within 400ms', async ({
  page,
}) => {
  await openTeamPage(page, './#/team/TOR');
  await expect(page.locator('[class*="spot--"]').first()).toBeAttached();
  const timings = await readSpotTimings(page);
  expect(timings.length).toBeGreaterThan(0);
  for (const { duration, delay } of timings) {
    expect(duration).toBeGreaterThan(0);
    expect(duration + delay).toBeLessThanOrEqual(400);
  }
});

test('TEAMCARD-16 Verify: with reduced motion the roster spots do not animate', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openTeamPage(page, './#/team/TOR');
  await expect(page.locator('[class*="spot--"]').first()).toBeAttached();
  const timings = await readSpotTimings(page);
  expect(timings.length).toBeGreaterThan(0);
  for (const { duration } of timings) expect(duration).toBe(0);
});
