# TEAMCARD-16 — Expanding keeps the view on what was tapped

Delivery rules: [development workflow](../agent-development.md).

**Status:** DONE (Product Owner closure 2026-12-16 after merge as e318fa5, #167; Spotter NOT RUN)

**Goal:** On home, expanding or collapsing part of the favorite team card
keeps the screen on what the fan tapped, with quick, smooth motion; the page
never lands somewhere else, such as the draft lottery board.

**Dependencies:** TEAMCARD-15 (accordion). No API change.

**Read:** `react/src/features/my-hockey/components/FavoriteTeamCard.tsx`,
`CardCollapse.tsx`, `CardMoreRows.tsx`, `TankingModeBody.tsx`,
`FavoriteTeamCard.module.css`; `react/src/features/draft-lottery/components/DraftLotteryOddsRow.tsx`.

**Product Owner checkpoint:** none open. Chris asked (2026-12-15) for the
expand/scroll focus problems to be investigated and fixed everywhere, with
quicker animation and reduced motion respected.

**Root cause (2026-12-15):** tapping the second team's strip collapses the
primary card, which sits above it in the page. The page loses the primary's
height above the opened card while the scroll position stays the same, so the
opened card slides up off screen and what was below it (Up next, then the
draft lottery board) moves into view. Focus already uses `preventScroll`, so
it is not the cause; nothing compensated for the height lost above. Measured
at 390×600 with the strip 120px from the top: the opened card's top ended at
−185px with `scrollY` unchanged.

**Same problem elsewhere (card audit, 2026-12-15):**

- "Show fewer" under a card section's "+N more" removes the rows above the
  button at once, so the button and the fan's place jump up.
- "Lottery board ↓" scrolls the board's top under the sticky app bar and
  leaves keyboard focus behind on the card.

**Team page audit (added 2026-12-15 at Chris's request):**

- The section nav and `?tab=` deep links land on the section, but the
  injuries list loads separately and arrives later, pushing every section
  below it down. Measured at 390×700 with injuries 1.5s late: Schedule moved
  from 453px to 634px after the scroll, leaving Injuries in view.
- After a section nav click, focus stays on the nav link, so keyboard users
  must tab back through the page to reach the section.
- The roster line spots animate in over 480ms plus up to 140ms of stagger,
  slower than the app's long motion token (360ms).
- A section nav click writes `#schedule` over the `#/team/TOR` route
  (`history.pushState`), so copying or reloading that address leaves the
  team page. A `#/team/TOR#schedule` link loses its section because adding
  the remembered `?season=` (`useCarrySeasonInUrl`, `setSearchParams`)
  drops the inner hash, so the page never scrolls to it.
- No problem found: roster group tabs (Forwards/Defense/Goalies) keep the
  tab row in place; the player dialog restores focus without scrolling;
  section anchors already offset the sticky header and nav.

Popovers, menus and dialogs overlay the page and do not shift it.

**Decisions:**

- 2026-12-15, PM: the tapped team's region stays where it was on screen while
  the accordion animates (never above the sticky app bar); the card opens
  downward from there.
- 2026-12-15, Product Owner (relayed from his chat): fix the team page
  address problem in this PR too.
- 2026-12-15, Product Owner (relayed from his chat): in this PR, also go
  through the injury components and the home favorite team card and build
  them from reusable components where it makes sense, to keep the code from
  turning into spaghetti.
- 2026-12-15, Product Owner (relayed): styles stay in CSS modules, no
  inline styling. Moved styles go into the owning component's own
  `.module.css`. The scroll hold turns anchoring off with a data attribute
  on `<html>` and a stylesheet rule, not a style write. The team color
  `style` props (CSS custom properties from each team's data, read by the
  modules) stay: Product Owner decision 2026-12-15, "Keep them"; the
  values come from each team's data.
- 2026-12-15, Product Owner: the card's Injuries "+N more" opens the
  remaining rows in place, matching Top prospects and Young core.
- 2026-12-15, Product Owner: before merging, clean up the rest of the team
  page's inline styles. Applied rule: no style declarations in JSX; static
  styles go in CSS modules; a `style` prop may only set a CSS custom
  property whose value comes from data or a runtime measurement (team
  colors, measured sticky heights), read by the module.
- 2026-12-15, Product Owner: merge #167 once Spotter passes, if Spotter can
  be run from the command line.
- 2026-12-15, PM: the accordion animates on the medium motion duration (250ms)
  instead of the long one (360ms); none under reduced motion.

**Scope:**

- One shared helper holds an element's place in the viewport while the layout
  around it changes, with browser scroll anchoring off for that time.
- The accordion holds the tapped region; "Show fewer" holds its button.
- The lottery board link lands with the board's heading below the app bar
  (smooth, instant under reduced motion) and moves focus to the board without
  a second scroll.
- Team page: after a section nav click or deep link, the section stays where
  it landed while content above it finishes loading, until the fan scrolls,
  taps or presses a key; a nav click moves focus to the section without a
  second scroll.
- Team page addresses: a section nav click goes through the router so the
  address becomes `#/team/TOR?season=…#schedule` (one history entry per
  click, as now); adding `?season=` keeps the section.
- Cleanup, no visible or behavior change:
  - One card section header (title, optional "Updated …" label, optional
    action such as the young core toggle) used by Injuries, Top prospects,
    Young core and Next game; the team page Injuries uses the same pattern
    at page level.
  - The card's injury rows come from one hook shared by the card and the
    team page (load, rows, updated label, retry).
  - `FavoriteTeamCard.tsx` split so the accordion slot, the card panel and
    the card-teams hook live in their own files.
  - Styles move out of the 733-line `FavoriteTeamCard.module.css` into the
    modules of the components that own them, where a component is the only
    user.
- Team page: roster spots animate on the motion tokens (medium duration,
  shorter stagger); none under reduced motion.

**Exclusions:** No change to card content or order, the accordion rules from
TEAMCARD-15, or overlays.

**Acceptance:**

- Scrolled so the second team's strip is near the top on a phone, tapping it
  opens its card with the card's top still in view below the app bar; the
  draft lottery board does not come into view. Same for tapping the primary.
- The accordion animation is 250ms; with reduced motion it switches at once
  and the view still stays on the tapped team.
- "Show fewer" leaves its button where it was on screen.
- "Lottery board ↓" shows the board's heading below the app bar and focus
  is on the board.
- Team page: with injuries arriving late, a Schedule nav click or
  `?tab=schedule` link still shows Schedule where it landed; scrolling by the
  fan is never fought. Focus is on the section after a nav click.
- Team page: after a Schedule nav click, the address still opens the team
  page at Schedule when reloaded; `#/team/TOR#schedule` opens at Schedule.
- Cleanup: the card and team page Injuries look the same as before at 375
  and 1280, light and dark (screenshot comparison before and after), and
  every existing test passes unchanged except for imports.
- Team page: a line's spots finish animating within about 400ms.

**Verify:** `qa/favorite-team-card.spec.mjs` and `qa/team-page-sections.spec.mjs`
"TEAMCARD-16 Verify:" tests;
unit tests for the helper.

**Evidence:**

- Branch `feature/card-expand-keeps-view` from main 508b042.
- Repo checks (`react/`), re-run by PM on the final tree: `pnpm tsc` PASS;
  `pnpm test` PASS (95 files, 581 tests); `pnpm format:check` PASS;
  `pnpm build` PASS; `pnpm test:coverage` PASS (statements 90.77%).
- Browser specs in a local Playwright stand-in for Spotter (mock API, team
  logos blocked by the network): `favorite-team-card`, `team-page-sections`
  and `team-page-injuries` 121 of 121 PASS (PM re-run).
- The new TEAMCARD-16 tests fail against the code before the fix: opened
  card top at −185px, "Show fewer" button moved 108px, lottery board under
  the app bar, Schedule pushed 181px by late injuries, `#section` lost.
- Card cleanup: 12 before/after screenshot pairs (home cards, team page
  Injuries; 375/1280, light/dark), pixel diff 0. `FavoriteTeamCard.tsx`
  457 → 41 lines; `FavoriteTeamCard.module.css` 733 → 24 lines. The card's
  Injuries "+N more" change then adds 3px as intended.
- Team page inline styles: 22 before/after pairs (hero, roster lines incl.
  Defense, schedule strip, player dialog, error state), pixel diff 0, again
  0 after the shared PageHeader change. Team DNA fills and average markers
  and the split bars were rendered in a browser: computed widths and
  positions match the data values.
- Remaining `style` props on the team page set only CSS custom properties
  from data or measurement (team colors, sticky heights, the design
  system's `--ds-stagger-index`, Team DNA and split bar values).
- Spotter: NOT RUN. No Spotter command or service is reachable from the
  delivery environment.
- Product Owner acceptance: accepted 2026-12-15 ("Accepted, merge"), merged
  without a Spotter run.
- Product Owner closure: 2026-12-16, DONE without Spotter; a separate
  Spotter ticket will run the browser specs later.

**Follow-ups:** inline style declarations remain outside the team page
(board game shot meter, game flow chart, diagnostics bars); not in this
ticket's scope.

**Release follow-ups:** Run `favorite-team-card`, `team-page-sections` and
`team-page-injuries` in Spotter before release, in a separate Spotter
ticket (owner: Product Owner).
