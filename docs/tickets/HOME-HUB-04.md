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

**Goal:** Opening the site shows My Hockey: the fan's favorite team cards
(NHL first) at the top for the current season, then their favorite players,
Up next and Last results. Signed out or with no favorites,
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
favorites; the top bar before and after the icon resize, and the game page
Shot map before and after its spacing fix (2026-12-17).

**Decisions:**

- 2026-12-16, Product Owner (HOME-HUB-01 decisions 1, 3, 4, 8, 12, 13, 14,
  16): signed out or no favorites, a short message ("Sign in to pick
  favorites, and your favorites will show up here") and a "Go to Leagues"
  button; cards grouped by league loosely, labels not required; the page
  title is "My Hockey" with the current season display, the Home nav icon
  stays; NHL first; one accordion per league; then Your players, Up next and
  Last results, with no Your teams row; the season picker stays on home as a
  faint dropdown flush with the title that opens on click; home and the
  Leagues page share one season. (Title and picker replaced on 2026-12-17,
  below.)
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
- 2026-12-17, Product Owner ("Also let's get rid of the header and year
  select on the page"): home has no visible "My Hockey" title and no season
  dropdown; it starts with the cards. This replaces "the season picker stays
  on home" above: home always shows the current season, and a past season
  picked on the Leagues page stays on the Leagues pages. The h1 stays for
  screen readers, visually hidden.
- 2026-12-17, Product Owner ("resize top nav bar icons to be consistently
  sized and appropriately sized"): the share button, bell and avatar (or
  sign-in button) are one size, set once in the header's CSS module: 36px
  on desktop, matching the nav pills, and 40px touch targets on phones,
  grouped at the right of the top row. The back arrow on team and game
  pages joins them (2026-12-17, from his game page screenshot): the same
  glass circle and size, on the left.
- 2026-12-17, Product Owner ("Also fix drop-down spacing for shots", "On
  game page"): the game page Shot map's Strength and Player dropdowns get
  even spacing from the period toggle above and the team totals below, on
  the card's spacing tokens.
- 2026-12-17, implementation: with no picker, a past season chosen on the
  Leagues page no longer reaches home; the card reads current-season
  standings and schedule through `CurrentSeasonScope` and `LeagueDataScope`.

**Scope:**

- `/` renders the My Hockey page; `/my-hockey` redirects to `/` through
  the HOME-HUB-02 route table and gate; the avatar menu's My Hockey link
  goes to `/`.
- No visible title or season picker (2026-12-17); home shows the current
  season.
- Top bar: share, bell, avatar and back arrow one consistent size
  (2026-12-17).
- Game page Shot map: even spacing around the Strength and Player dropdowns
  (2026-12-17).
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

- Signed in with NHL favorites: no visible title or season picker; the NHL
  accordion, then Your players, Up next, Last results; no Your teams row; no
  stat leaders, lottery or standings.
- Signed out, and signed in with no favorites: the message and a "Go to
  Leagues" button that opens `/leagues`.
- Home shows the current season even after a past season is picked on the
  Leagues page, which keeps it.
- Share, bell and avatar (and the back arrow on phones) are the same size in
  the top bar at 375 and 1280.
- The Shot map's dropdown row is evenly spaced from the period toggle and
  the totals.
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
  only, no recorded fixtures), after the 2026-12-17 changes: `my-hockey-home`,
  `favorite-team-card` and `league-toggle` 131 of 133 PASS. The two failures
  are the TEAMCARD-10 Game 1 countdown (fails the same way on main) and
  `league-toggle` AHL-01 standings, which needs recorded NHL standings. The
  TEAMCARD-16 "Show fewer" check now reads the button's position as it is
  pressed: with no title above the card, a late layout shift sometimes moved
  the page between reading and clicking (30 of 30 PASS after the change).
  The other updated specs (`home-loading`, `ahl-favorites`, `leagues-page`)
  and the untouched `sign-in`, `share`, `push-settings`, `journeys` fail only
  where they need recorded NHL fixtures, as on main in the same stand-in.
- Screenshots of home signed in with favorites, signed out and with no
  favorites at 375 and 1280, light and dark, and the top bar before and
  after the icon resize at 375 and 1280, and the game page top bar and Shot
  map before and after, light and dark, sent to the Product Owner.
  `game-shots`, `share` and `team-page-injuries` specs PASS in the stand-in.
- Spotter: NOT RUN (skipped by the Product Owner).
- Product Owner acceptance: pending.

**Release follow-ups:** none yet.
