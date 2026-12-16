# TEAMCARD-12 — Young core: last-10-games toggle

Delivery rules: [development workflow](../agent-development.md).

**Status:** ACTIVE (started by the Product Owner 2026-12-14: "Start
TEAMCARD-07, then TEAMCARD-12"; started once TEAMCARD-07's pull
request #163 was open)

**Goal:** The young core section has a toggle between "vs last season" and
"Last 10 games", where the last-10 view compares each player's last 10 games
with their own season average, so a fan can see who is hot right now.

**Dependencies:** [API-TEAMCARD-08](API-TEAMCARD-08.md) deployed;
[TEAMCARD-05](TEAMCARD-05.md).

**Read:** [design decision 9](../favorite-team-card-design.md#product-owner-decisions)
("Last-10 comparison base"); `react/src/components/SlidingToggle.tsx`.

**Product Owner checkpoint:** none beyond the experiential review of the
toggle in TEAMCARD-05's screenshots.

**Decisions (Product Owner, 2026-12-12):** a toggle to compare over the last
10 games, against the player's own season average.

**Scope:** `SlidingToggle` in the section heading ("Season" / "Last 10"),
default "Season", choice kept for the session only; the last-10 API module;
the pure builder gains the last-10 comparison (last-10 rate against the
player's full-season rate from the existing season summaries) with the same rows, trend
arrow and text label; players with under 10 games show their real count
("Last 6 games"); the toggle is hidden when the last-10 fetch fails.

**Exclusions:** no saved preference across visits.

**Acceptance:** switching changes values and trends without a reload; the
keyboard reaches and switches the toggle; failure leaves the season view.

**Verify:** unit tests for the last-10 comparison and short samples;
Playwright for switching, keyboard and a failing fetch.

**Dependency check (2026-12-14):** API-TEAMCARD-08 is live: the API runs
main 697c69a (Jenkins #33); `GET /team/young-core-recent/PHI` returns 200
with last-10 totals (checked on the API host and reported by the Product
Owner). TEAMCARD-05 is merged.

**Implementation choices (PM):**

- `SlidingToggle` ("Season" / "Last 10", group label "Young core
  comparison"), compact on the heading's line; the caption under the
  heading reads "vs last season" or "Last 10 games vs season average".
- The toggle shows once the last-10 totals load (fetched with the
  section, once); while loading or after a failure the section keeps the
  season view with no toggle.
- "For the session only": the choice is kept in `sessionStorage`, so it
  survives a reload or a visit to another page in the same tab and resets
  on a new visit.
- Same rows, same players and order as the season view (four, then "+N
  more"); each shows the last-10 rate (points per game, or saves over
  shots for goalies) and the trend against the player's own full-season
  rate, at the card's precision: "Up 0.50", "Down .012", "Same as season
  average".
- A short sample shows its real count: "0.50 pts/game · Last 6 games".
  No games (or no shots) reads "No recent games"; a player whose game log
  the API could not read (`last10: null`) reads "Last 10 not available";
  neither has a trend.

**Evidence:**

- Repo checks (`react/`), branch `feature/young-core-last-10`: `pnpm tsc`
  PASS; `pnpm test` PASS (90 files, 531 tests; new last-10 tests in
  `utils/youngCore.test.ts`: up/down/same with order kept, short samples
  of 6 and 1, a goalie by saves over shots, no games, no shots and an
  unreadable log); `pnpm format:check` PASS; `pnpm build` PASS.
- `qa/favorite-team-card.spec.mjs`, local Playwright 1.63 run against a
  production build with a minimal stand-in for Spotter's test module (not a
  Spotter run): 76 of 77 PASS, including every TEAMCARD-12 test (switching
  values and trends without a reload with one request, keyboard Tab/Enter
  and Shift+Tab/Space, the choice kept across a reload and reset in a new
  tab, a failing fetch leaving the season view with no toggle and no card
  error, 375/1280 light/dark screenshots with no horizontal scroll). The
  one failure, TEAMCARD-10's Game 1 countdown request check, fails the same
  way on main d153ed5 in this stand-in.
- Rebased on main after TEAMCARD-07 (#163, 2f0d21c4) and re-run: `pnpm
  tsc`, `pnpm test` (91 files, 547 tests), `pnpm format:check` and `pnpm
  build` PASS; the local card spec 84 of 85 PASS, the one failure the same
  TEAMCARD-10 stand-in gap as on main.
- Spotter run: NOT RUN (Product Owner's call to skip Spotter on this
  ticket).

**Acceptance (Product Owner, 2026-12-14):** "Merge both": pull request
#164 approved and merged. The ticket stays ACTIVE until Spotter runs
(skipped at the Product Owner's call).

**Release follow-ups:** Spotter run on the pushed branch (skipped at the
Product Owner's call, 2026-12-14).
