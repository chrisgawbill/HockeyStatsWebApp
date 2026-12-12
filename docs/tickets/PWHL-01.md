# PWHL-01 — PWHL in the league toggle

Delivery rules: [development workflow](../agent-development.md).

**Status:** ACTIVE — Requested 2026-11-15 ("can we plug PWHL data in like we do
with AHL"). Started 2026-12-01 by the Product Owner. Frontend.

**Goal:** A visitor can switch the site's main league view to the PWHL and
see PWHL standings, schedule, games, teams, rosters, players and stat leaders,
the same way the AHL works today.

**Dependencies:** API-PWHL-01 (DONE, HockeyStatsAPI main `0ab9cf1`; not yet
deployed with a PWHL key). Builds on AHL-01.

**Read:** [AHL-01](AHL-01.md) decisions; `react/src/lib/league.ts`,
`react/src/lib/LeagueContext.tsx`, `react/src/components/LeagueToggle.tsx`,
`react/src/lib/teamListData.ts` and `ahlTeamListData`, `teamLogo.ts`,
`teamColor.ts`; then the `league === 'ahl'` / `league === 'nhl'` checks (30
files).

**Product Owner checkpoint:**

- **Toggle with three leagues** (PM recommendation: keep the sliding toggle
  with NHL / AHL / PWHL if it fits the phone top bar at 360px, otherwise a
  compact select there and the toggle on desktop). Experiential review on
  desktop and phone.
- **Standings points note** (PM recommendation: a one-line legend under PWHL
  standings, "3 pts regulation win · 2 OT/SO win · 1 OT/SO loss"). The columns
  stay the same as the NHL's.

**Decisions:**

- 2026-11-15 (planning): as for the AHL, PWHL URLs carry `?league=pwhl`, are
  remembered on the device, and NHL stays the default with no `league` in its
  URLs. Everything AHL-01 hides in the AHL view is also hidden in the PWHL
  view, since the API answers the same for both HockeyTech leagues.
- 2026-11-15 (spike): the feed's 2026-27 team list is 12 teams: BOS 1, DET 10,
  HAM 11, MIN 2, MTL 3, NY 4, OTT 5, SJ 13, SEA 8, TOR 6, VAN 9, VGS 12
  (HockeyTech id). Logos are at `assets.leaguestat.com/pwhl/logos/<id>.png`
  (Minnesota's is `.jpg`). Teams are in Eastern and Western conferences. The
  feed has no team colors.
- 2026-12-01 (Product Owner, start): frontend only, no API changes. Build and
  test the PWHL view first against a small mock (phase 1), because the
  deployed API has no PWHL key yet; switch to the live API (phase 2) once the
  Product Owner sets `PWHL_FEED_KEY` on the dev server. The mock answers
  `league=pwhl` requests in the AHL response shapes, is on only when
  `VITE_PWHL_MOCK=true` in a non-production build, never in a production
  build, and adds no dependency. Keeping or removing the flag after phase 2
  is a Product Owner choice.
- 2026-12-01 (Product Owner, start): toggle with three leagues and the
  standings points note are still open. The PM recommendation is
  implemented for review (sliding toggle NHL / AHL / PWHL; one-line legend
  under PWHL standings) and needs explicit confirmation from the 360px and
  desktop screenshots.

- 2026-12-01 (PM implementation, open to Product Owner change): the PWHL's
  divisions are its conferences, so the PWHL view has no standings Division
  view, no team-list Division dropdown and no division badge on team pages;
  the Conference filter offers All / Eastern / Western. A null point
  percentage (before a team's first game) shows as 0, as it already did for
  the AHL. PWHL favorite controls render nothing until PWHL-02.
- 2026-12-01 (PM finding): at 360px the three-way toggle fits the list
  pages, but on team and game pages (back arrow shown) the season selector
  shrinks to "2026…" in every league's view. Options shown to the Product
  Owner as 360px mockups: (A) keep the sliding toggle; (B) a compact league
  pill on phones and the toggle on desktop; (C) keep the toggle and shorten
  the phone season label to "26–27".
- 2026-12-01 (Product Owner): option B. On phones (the header's phone
  layout, up to 576px) the league is a compact pill like the season pill
  ("PWHL ▾") that opens a list of NHL / AHL / PWHL; desktop and tablet keep
  the sliding toggle. Switching on a phone takes two taps.
- 2026-12-01 (PM finding, needs Product Owner choice): the roster tab knows
  only C/L/R/D/G, so a roster player sent as `F` is left out. The API ticket
  saw `F` in the stat tables; whether the PWHL roster sends it is checked in
  phase 2. If it does, options: list `F` players with the centres, or add a
  plain Forwards group (lines are projected from L/C/R).

**Scope:**

- `League` becomes `'nhl' | 'ahl' | 'pwhl'`. `parseLeague`,
  `getLeagueQueryValue` and `withLeagueQuery` handle `pwhl`.
- Checks that mean "not the NHL" (`league === 'ahl'` for NHL-only features,
  favorites, playoff race, draft lottery and similar) become `league !==
  'nhl'`. Checks that mean "the AHL" stay as they are.
- A fixed 2026-27 PWHL team list (the ids, codes and logos above) beside
  `ahlTeamList`, with the default accent color. Tri-codes shared with the NHL
  (`BOS`, `DET`, `MIN`, `MTL`, `OTT`, `SEA`, `TOR`, `VAN`) or the AHL (`HAM`,
  `SJ`, `TOR`) always resolve within the chosen league.
- The team list's conference and division dropdown shows the PWHL's groups,
  not the AHL's or NHL's names.
- The standings points note per the checkpoint.

**Exclusions:** PWHL favorites and the weekly report (a later PWHL-02 after
API-PWHL-02); ice time, faceoffs and other stats the API leaves `null`.

**Acceptance:**

- Switching to the PWHL updates the page without a full reload and keeps the
  visitor on the same kind of page where it exists, following the AHL-01
  rules.
- PWHL `TOR` opens the Toronto Sceptres, never the Maple Leafs or Marlies.
- The NHL and AHL views look and work exactly as before.

**Verify:** unit tests for league parsing and storage, the `league=pwhl` API
parameter, PWHL logos for a shared tri-code, and switch targets with three
leagues. Browser spec switching NHL → AHL → PWHL on standings, schedule and a
team page at desktop and phone widths. Spotter run.

**Evidence:** 2026-12-01, HockeyStatsWebApp commit `c501596` (branch
`ccr-50ba0d77-wyvfm0`; part 1 `ebdfaa9`, part 2 `d59bbb1`, phone league
pill `c501596`). On 2026-12-11 these commits were rebased unchanged onto
main `9d090df` after PR #145 merged; the file contents are identical to the
earlier heads (`bc1d880`, `d3d4180`, `c5bc53c`), and the checks below hold
for the new hashes.

| Check | Result | Evidence |
| --- | --- | --- |
| `pnpm tsc`, `pnpm format:check`, `pnpm build` | PASS | Clean on `c501596`. |
| `pnpm test` | PASS | 73 files, 359 tests. New: league parsing and storage for `pwhl`, `league=pwhl` API parameter, switch targets with three leagues (PWHL `TOR` stays, `BUF` goes to the team list), PWHL `TOR` logo is `pwhl/logos/6.png` and differs from the Leafs' and Marlies', MIN `.jpg`, default accent for PWHL `TOR`, mock answers, null point percentage. No existing assertion changed or edited. |
| Mock gate | PASS | `pnpm build` and `VITE_PWHL_MOCK=true pnpm build`: no mock code in `dist`; `VITE_PWHL_MOCK=true pnpm build --mode pwhl-mock`: mock chunk present. `src/lib/pwhlMock.ts` is 239 lines after `pnpm format`. |
| Browser spec `react/qa/pwhl-league.spec.mjs` | NOT RUN | Written (8 tests, `node --check` passes); browser runs are Spotter's. Specs pick the league through `src/test/fixtures/leaguePicker.mjs` (toggle above 576px, pill at or below). |
| AHL-01 spec wiring (`react/qa/league-toggle.spec.mjs`) | Edited, NOT RUN | Only the toggle wiring changed, assertions keep their meaning: import of `chooseLeague`/`expectLeague` added; the `leagueToggle` locator removed; its three clicks (AHL, NHL, NHL) became `chooseLeague(page, ...)`; the AHL `aria-pressed` check became `expectLeague(page, 'AHL')`. |
| PM local look (dev server with the mock, not Spotter) | PASS | On `c501596` at 360px: the league pill and "2026–27" show in full on NHL, AHL and PWHL team pages and PWHL standings, signed out and signed in (bell shown), with no sideways scroll; picking AHL in the pill switches to `league=ahl`. At 1280px the sliding toggle is unchanged. PWHL standings, team list and Toronto Sceptres page render from the mock. |
| Spotter on the pushed branch | NOT RUN | Pending hand-off of `c501596`. |
| NHL and AHL unchanged, mock on and off | NOT RUN (browser) | Unit tests pass; NHL requests carry no `league`; the mock answers only `league=pwhl`. Spotter checks it with `league-toggle.spec.mjs` and the other specs. |
| Live API (phase 2) | NOT RUN | Waits for `PWHL_FEED_KEY` on the dev server. |

**Fix 2026-12-12 (Product Owner report: PWHL standings should show
conferences only):** the standings page already hid its Division view for
the PWHL, but the home standings card still offered Conference/Division.
Both now use one rule, `hasDivisionView(league)` in
`standingsViewHelper.ts` (unit tested); the home card passes it to its
toggles as a prop and shows the conference table. Checks: `pnpm tsc`,
`pnpm test` (82 files, 465 tests), `pnpm format:check`, `pnpm build` PASS.
New spec "the home standings card shows conferences only in the PWHL"
passes in a local Playwright run with the PWHL mock build and fails without
the fix (not Spotter). The file's other five tests that start from NHL pages
need Spotter's recorded NHL fixtures and fail locally on main too. Spotter:
NOT RUN.

**Release follow-ups:** deploy API-PWHL-01 before this ships (Product Owner).
Check 2026-27 standings and game pages once PWHL games start on 2026-12-04.
