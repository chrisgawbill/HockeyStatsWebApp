# TEAMCARD-01 — Favorite team card shell on the home page

Delivery rules: [development workflow](../agent-development.md).

**Status:** IDEA

**Goal:** A signed-in user with an NHL favorite team sees a card for their
primary team at the top of the home page, above Up next: team badge, name,
record, league rank and next game, in the team's colors on a thin stripe,
badge and accents only. The card picks tanking or playoff mode; the mode
bodies come in later tickets.

**Dependencies:** None to start. Uses the primary flag from
[API-TEAMCARD-01](API-TEAMCARD-01.md) when present and falls back without it.
Every other TEAMCARD ticket builds on this one.

**Read:** [design](../favorite-team-card-design.md) (Experience, Styling,
Already in the app, Code placement); [architecture](../architecture.md)
headings "My Hockey (FEED-01)", "Home sections load on their own
(HOME-LOAD-01)", "Game previews on /matchup (PREVIEW-01)"; sources
`react/src/app/LandingPage.tsx`, `features/my-hockey/components/UpNextStrip.tsx`,
`features/my-hockey/utils/feedSelection.ts`, `lib/teamColor.ts`,
`features/standings/hooks/StandingsContext.tsx`,
`features/standings/utils/playoffRaceHelper.ts`.

**Product Owner checkpoint:** before implementation, design decisions 2 (mode
rule), 3 (off-season), 4 (light mode) and 5 (dynamic color implementation).
Experiential review: 375 and 1280 screenshots, light and dark, for a tanking
team and a playoff team, before closing.

**Decisions:** 2026-12-12 (Product Owner request): card on top of home above
Up next; follows the primary favorite team; MD3 dynamic color from the team
palette on a thin top stripe, the badge and small accents only, the rest the
existing dark gray; two modes, tanking and playoff.

**Scope:**

- New card component files in `features/my-hockey/components/` rendered by
  `LandingPage` between the intro and `UpNextStrip`, NHL view only.
- Primary team resolution (pure, unit tested): the favorite with
  `isPrimary`, else the first Diehard, else the earliest favorite; NHL
  favorites only. `FavoriteTeam` gains optional `isPrimary` (missing reads
  as false).
- Team scheme helper in `lib/` per decision 5, returning stripe, badge,
  accent and on-accent colors for the current theme; AA contrast for
  accent text on the card surface (unit tested on several teams, including
  dark-colored ones).
- Header: `TeamLogo` badge, name, W-L-OTL and points, league rank (from the
  standings context), linking to `/team/<triCode>`.
- Next game: reuse the my-hockey team games fetch and `selectNextGame`; link
  through `lib/gamePath.ts`; "No games scheduled" when none.
- Mode rule as a pure function per decision 2 in `lib/` (it reads the
  playoff-race status, so move the shared race math from
  `standings/utils/playoffRaceHelper.ts` to `lib/` with structural types,
  `StandingsPage` importing it from there). Unit tested at the thresholds.
- Mode body slots that render nothing until TEAMCARD-03 / -06 fill them.
- Loading and error via `SectionLoadState` with Try again; the card holds its
  space while loading; a failed card never hides Up next.
- Hidden when signed out, while auth is restoring, with no NHL favorite, and
  in the AHL view.
- Record the new cross-feature read (`my-hockey` reads `standings`
  `useStandingsData`) and the card in `architecture.md`.

**Exclusions:** mode content, the primary-team menu item (TEAMCARD-02), the
second card (TEAMCARD-11).

**Acceptance:** card above Up next for a signed-in user; follows the primary
or fallback team; team color only on stripe, badge and accents; next game
link opens the preview or game page; no horizontal scroll at 375; one failed
fetch shows the card's own error only.

**Verify:** unit tests for primary resolution, mode rule, scheme/contrast;
Playwright `react/qa/favorite-team-card.spec.mjs` against a mocked API
("TEAMCARD-01 Verify: …" titles): placement, hidden states, colors limited to
stripe/badge, error and retry, 375/1280 light/dark.

**Evidence:** none yet.

**Release follow-ups:** none.
