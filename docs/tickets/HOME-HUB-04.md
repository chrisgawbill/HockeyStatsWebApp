# HOME-HUB-04 — My Hockey becomes home: your favorite cards by league, then your players and games

Delivery rules: [development workflow](../agent-development.md).

**Status:** ACTIVE (split approved in [HOME-HUB-01](HOME-HUB-01.md), item 4;
started by the Product Owner 2026-12-16: "Start My Hockey home").

**How the work is built (Product Owner, 2026-12-16):**

- **Reusable components by design.** One favorite card component for every
  league; league, team and settings are passed in as config or props.
  Nothing league-specific is hard-coded in a shared component.
- **Front end built for reuse** wherever it makes sense; no spaghetti code.
  Follow [code conventions](../code-conventions.md).
- **CSS modules only, no inline styling.** One exception: a `style` prop may
  set a CSS custom property whose value comes from data or a runtime
  measurement (team colors, measured heights), read by the module.
- **Delivery:** its own PR, one squashed commit authored as Chris, with no AI
  or co-author lines; screenshots for the Product Owner before merge.

**Goal:** Opening the site shows My Hockey: the season in the title as a
quiet dropdown, the fan's favorite team cards (NHL first), then their
favorite players, Up next and Last results. Signed out or with no favorites,
home invites them to pick favorites and offers the Leagues page.

**Dependencies:** [HOME-HUB-02](HOME-HUB-02.md) and
[HOME-HUB-03](HOME-HUB-03.md) merged (the Leagues page holds what leaves
home), [TEAMCARD-17](TEAMCARD-17.md) (league-configured card).

**Read:** HOME-HUB-01 Decisions; `app/LandingPage.tsx`,
`features/my-hockey/components/MyHockeyPage.tsx`, `UpNextStrip.tsx`,
`components/PageIntro.tsx`, `components/SeasonSelector.tsx`,
`components/ListboxSelect.tsx`, `lib/appRoutes.ts`.

**Product Owner checkpoint:** before merge, screenshots at 375 and 1280,
light and dark, of: signed in with favorites, signed out, signed in with no
favorites, and the title dropdown open (HOME-HUB-01: he approves the
dropdown's look from screenshots).

**Decisions:**

- 2026-12-16, Product Owner (HOME-HUB-01 decisions 1, 3, 4, 8, 12, 13, 14,
  16): signed out or no favorites, a short message ("Sign in to pick
  favorites, and your favorites will show up here") and a "Go to Leagues"
  button; cards grouped by league loosely, labels not required; the page
  title is "My Hockey" with the current season display, the Home nav icon
  stays; NHL first; one accordion per league; then Your players, Up next and
  Last results, with no Your teams row; the season picker stays on home as a
  faint dropdown flush with the title that opens on click; home and the
  Leagues page share one season.
- 2026-12-16, implementation (for Product Owner review): signed in with no
  favorites, the message reads "Pick favorite teams and players, and they
  will show up here." (the signed-out wording, adapted), with the same "Go
  to Leagues" button.
- 2026-12-16, implementation: with the "Your teams" row gone, a team's fan
  category, Unfavorite and Make primary stay on its team page star (the
  same menu); the unused `FavoriteTeamStar` and `FavoriteTeamsRow` are
  removed.
- 2026-12-16, implementation: home shows the NHL card whatever league the
  Leagues page has selected, so the card now reads its own league's
  standings and league schedule (`LeagueDataScope`, pinned providers); with
  the NHL selected nothing extra is fetched. Before this the card read the
  selected league's data.
- 2026-12-16, implementation: a past season picked in the title hides the
  card (current season only, as before) and the games feed stays the
  current season's.

**Scope:**

- `/` renders the My Hockey page; `/my-hockey` redirects to `/` through
  the HOME-HUB-02 route table and gate; the avatar menu's My Hockey link
  goes to `/`.
- Title: "My Hockey" with the season as a title-flush dropdown, a reusable
  variant of the existing listbox (same keyboard and screen reader
  behavior), styled in CSS modules to read as part of the title.
- Cards: one `FavoriteTeamCard` per league with favorites, from
  TEAMCARD-17's config (NHL only switched on).
- Then Your players, Up next and Last results from today's My Hockey
  sections, reused, not copied.
- Signed out and no-favorites state with the message and "Go to Leagues".
- Stat leaders, the lottery board, standings, the season intro and the home
  Up next strip leave home; `LandingPage` is removed if nothing else uses it.

**Exclusions:** no AHL or PWHL cards (the later AHL-on-home ticket, HOME-HUB-01 split item 6); no limit message or trim
notice (HOME-HUB-05).

**Acceptance:**

- Signed in with NHL favorites: title "My Hockey" and the season, the NHL
  accordion, then Your players, Up next, Last results; no Your teams row; no
  stat leaders, lottery or standings.
- Signed out, and signed in with no favorites: the message and a "Go to
  Leagues" button that opens `/leagues`.
- Picking a season in the title changes the season on the Leagues pages too,
  and the reverse.
- `#/my-hockey` opens `#/` with no extra history entry.

**Verify:** unit tests for the page's state choice (signed out, no
favorites, favorites); `qa/my-hockey-home.spec.mjs` "HOME-HUB-04 Verify:"
tests; existing `favorite-team-card` and `home-loading` specs updated for
the new home (home-loading's leader and lottery checks move to the Leagues
page).

**Evidence:**

- Branch `claude/my-hockey-home` from main a022954.
- Repo checks (`react/`): `pnpm tsc` PASS; `pnpm test` PASS (98 files, 599
  tests, including `homeContent` and the `/my-hockey` redirect);
  `pnpm format:check` PASS; `pnpm build` PASS; coverage 90.8% statements.
- Browser specs in a local Playwright stand-in for Spotter (synthetic routes
  only, no recorded fixtures): `my-hockey-home` 18 of 18 PASS (with
  screenshot attachments at 375 and 1280, light and dark);
  `favorite-team-card` 110 of 111 PASS, the one failure (TEAMCARD-10 Game 1
  countdown) failing the same way on main. The other updated specs
  (`home-loading`, `ahl-favorites`, `league-toggle`, `leagues-page`) and the
  untouched `sign-in`, `share`, `push-settings`, `journeys` fail only where
  they need recorded NHL fixtures (leaders, the lottery board, the NHL team
  page), as on main in the same stand-in.
- Screenshots of home signed in with favorites, signed out, with no
  favorites and with the title dropdown open, at 375 and 1280, light and
  dark, sent to the Product Owner.
- Spotter: NOT RUN (skipped by the Product Owner).
- Product Owner acceptance: pending.

**Release follow-ups:** none yet.
