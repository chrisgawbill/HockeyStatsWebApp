# HOME-HUB-06 — Leagues page tidy: the pickers are the title, and every sub-page leads back

Delivery rules: [development workflow](../agent-development.md).

**Status:** DONE (requested by the Product Owner 2026-12-16, after
[HOME-HUB-03](HOME-HUB-03.md)).

**How the work is built (Product Owner, 2026-12-16):** reusable components,
configuration passed in, nothing hard-coded; CSS modules only, no inline
styles (a `style` prop may only set a CSS custom property from data or
measurement); no spaghetti code ([code conventions](../code-conventions.md)).
Its own PR, one squashed commit authored as Chris with no AI or co-author
lines, screenshots at 375 and 1280, light and dark, before merge.

**Goal:** The Leagues page reads cleanly, and a fan on Schedule, Standings
or Team list can get back to the Leagues page without the nav tab.

**Read:** [architecture](../architecture.md) "Leagues page and app routes
(HOME-HUB-02)"; `app/LeaguesPage.tsx`, `components/LeaguePagesNav.tsx`,
`components/PillNav.tsx`, `lib/appRoutes.ts`; the three sub-pages' top.

**Decisions:**

- 2026-12-16, Product Owner: fold the league and season dropdowns into the
  title, or drop the title text and keep only the dropdowns, whichever is
  cleaner (both shown if unsure).
- 2026-12-16, PM: drop the title text. "2026–27 around the league" repeated
  the season picker under it; the two pickers already say which league and
  season the page shows. The page keeps a visually hidden h1 "Leagues", as
  Schedule and Standings already do. Folding the pickers into a sentence
  ("NHL ▾ 2026–27 ▾ around the league") was not chosen: the pickers change
  width with their value and wrap awkwardly at 375.
- 2026-12-16, PM: the way back is an **Overview** pill first in the
  existing pill row, linking to `/leagues`, rather than a separate back
  link. One row, the same on all four pages, with the current page marked;
  Overview is marked on the Leagues page itself.

**Scope:**

- `LEAGUE_PAGE_LINKS` gains Overview (`/leagues`) first; `PillNav`
  unchanged except tighter pill padding and gap on phones, so four pills
  fit at 375 without scrolling.
- `LeaguePagesNav` owns its spacing (its own CSS module) and is rendered
  first in the page on all four pages; the per-page pill classes go.
- The Schedule and Standings pages lose their extra phone-only top padding,
  which the Leagues page and Team list never had, so the row sits in the
  same place on all four pages. On the Leagues page the row is outside the
  entrance animation, so it never moves when switching pages.
- The Leagues page drops `PageIntro` (kicker and title); the pickers follow
  the pill row.

**Exclusions:** no change to the nav bar, routes, redirects, the pickers
themselves, or the sub-pages' own content.

**Acceptance:**

- The Leagues page shows no title text, only the league and season pickers
  above its sections.
- From Schedule, Standings and Team list, Overview opens `/leagues`; the
  pill row shows Overview, Schedule, Standings, Team list with the current
  page marked.
- The pill row sits at the same place on all four pages and fits at 375 and
  1280 without sideways scrolling.

**Verify:** `appRoutes` unit test for the pill list; `leagues-page` spec
updated for Overview and the hidden h1, plus "HOME-HUB-06 Verify:" tests;
screenshots at 375 and 1280, light and dark, of all four pages.

**Evidence:**

- Branch `claude/leagues-page-tidy` from main 9678fa6.
- Repo checks (`react/`): `pnpm tsc` PASS; `pnpm test` PASS (96 files,
  586 tests); `pnpm format:check` PASS; `pnpm build` PASS.
- `leagues-page` spec in a local Playwright stand-in for Spotter (minimal
  mock API, no recorded fixtures): 9 of 10 PASS, including the new
  "HOME-HUB-06 Verify:" tests. The one failure, the HOME-HUB-02 check that
  the draft lottery board is attached, fails the same way on main in the
  stand-in (the board needs recorded standings).
- The two HOME-HUB-02 checks that expected the old title and three pills
  now expect the hidden h1 "Leagues", Overview first and Overview current
  on the Leagues page.
- Screenshots of all four pages at 375 and 1280, light and dark, sent to
  the Product Owner.
- Spotter: NOT RUN (skipped by the Product Owner).
- Product Owner acceptance: accepted 2026-12-16 (screenshots approved,
  squash merge of #175 approved); merged without a Spotter run.
