// Helpers for the league picker on the Leagues page (HOME-HUB-03): the sliding
// toggle on desktop and tablet, the "League" listbox pill on phones.
const { expect } = await import(process.env.SPOTTER_TEST_MODULE);

const leagueToggle = (page) =>
  page.getByRole('main').getByRole('group', { name: 'League' }).first();

/** True at the phone width (576px or less), where the pill replaces the toggle. */
const isPhone = (page) => page.viewportSize().width <= 576;

/** The phone pill's trigger button, found through its "League" caption. */
export const leaguePillTrigger = (page) =>
  page
    .getByRole('main')
    .getByText('League', { exact: true })
    .locator('..')
    .getByRole('button');

/** Opens the phone pill and returns its listbox. */
export async function openLeaguePill(page) {
  await leaguePillTrigger(page).click();
  return page.getByRole('listbox', { name: 'Select league' });
}

/** Opens the Leagues page through the visible nav tab, without a reload. */
export async function openLeaguesPage(page) {
  await page
    .getByRole('link', { name: 'Leagues', exact: true })
    .filter({ visible: true })
    .first()
    .click();
  await expect(page).toHaveURL(/#\/leagues(\?|$)/);
}

/** Switches league by label ("NHL", "AHL", "PWHL") on the Leagues page. */
export async function chooseLeague(page, label) {
  if (!isPhone(page)) {
    await leagueToggle(page).getByRole('button', { name: label }).click();
    return;
  }
  const listbox = await openLeaguePill(page);
  await listbox.getByRole('option', { name: label, exact: true }).click();
}

/**
 * Picks a league on the Leagues page and comes back to the page the test was
 * on, without a reload. The page's address loses its old `league=`, so it
 * follows the league just picked, as a fan's next visit would.
 */
export async function switchLeagueAndReturn(page, label) {
  const returnUrl = new URL(page.url());
  const [route, query = ''] = returnUrl.hash.slice(1).split('?');
  const params = new URLSearchParams(query);
  params.delete('league');
  const search = params.toString();
  await openLeaguesPage(page);
  await chooseLeague(page, label);
  await page.goto(`./#${route}${search ? `?${search}` : ''}`);
}

/** Expects the Leagues page to show `label` as the current league. */
export async function expectLeague(page, label) {
  if (!isPhone(page)) {
    await expect(
      leagueToggle(page).getByRole('button', { name: label }),
    ).toHaveAttribute('aria-pressed', 'true');
    return;
  }
  await expect(leaguePillTrigger(page)).toHaveText(label);
}
