// Helpers for the header league control: the sliding toggle on desktop and
// tablet, the "League" listbox pill on phones.
const { expect } = await import(process.env.SPOTTER_TEST_MODULE);

const leagueToggle = (page) =>
  page.getByRole('group', { name: 'League' }).first();

/** True at the header's phone width (576px or less), where the pill replaces the toggle. */
const isPhone = (page) => page.viewportSize().width <= 576;

/** The phone pill's trigger button, found through its "League" caption. */
const leaguePillTrigger = (page) =>
  page
    .locator('.page-header-select', { hasText: 'League' })
    .getByRole('button');

/** Opens the phone pill and returns its listbox. */
export async function openLeaguePill(page) {
  await leaguePillTrigger(page).click();
  return page.getByRole('listbox', { name: 'Select league' });
}

/** Switches league by label ("NHL", "AHL", "PWHL") with whichever control shows. */
export async function chooseLeague(page, label) {
  if (!isPhone(page)) {
    await leagueToggle(page).getByRole('button', { name: label }).click();
    return;
  }
  const listbox = await openLeaguePill(page);
  await listbox.getByRole('option', { name: label, exact: true }).click();
}

/** Expects the header to show `label` as the current league. */
export async function expectLeague(page, label) {
  if (!isPhone(page)) {
    await expect(
      leagueToggle(page).getByRole('button', { name: label }),
    ).toHaveAttribute('aria-pressed', 'true');
    return;
  }
  await expect(leaguePillTrigger(page)).toHaveText(label);
}
