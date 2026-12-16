# HOME-HUB-01 — Home becomes your teams across leagues; a Leagues page holds league-wide content

Delivery rules: [development workflow](../agent-development.md).

**Status:** DONE (planning). The Product Owner raised it on 2026-12-12,
decided the layout that day, answered the checkpoint questions and
follow-ups on 2026-12-16 (see Decisions), and approved the split below on
2026-12-16. The child tickets carry the work; this ticket has no code.

**How the work is built (Product Owner, 2026-12-16; applies to this ticket
and every child ticket, and goes at the top of each):**

- **Reusable components by design.** Favorite cards are not NHL cards: one
  card component serves every league. The league, the team and the settings
  (limits, which sections and modes apply) are passed in as config or props.
  Nothing league-specific is hard-coded in the component.
- **Front end built for reuse** wherever it makes sense (pages, pills, empty
  states, redirects); no spaghetti code. Follow
  [code conventions](../code-conventions.md).
- **CSS modules only, no inline styling.** One exception: a `style` prop may
  set a CSS custom property whose value comes from data or a runtime
  measurement (team colors, measured sticky heights), read by the module
  ([TEAMCARD-16](TEAMCARD-16.md) decision of 2026-12-15).
- **Usual delivery:** one squashed commit per ticket, authored as Chris, with
  no AI or co-author lines.

**Goal:** A signed-in fan opens the site on **My Hockey**: their favorite
teams from each league they follow, each on the same favorite team card
(NHL first, then AHL, then PWHL). A
new **Leagues** tab holds league-wide content: stat leaders, the draft
lottery, the league toggle and season picker. Pills at the top of the
Leagues page lead to Schedule and Standings, which move under `/leagues`.

**Today (main e318fa5, 2026-12-16):**

- **Home (`/`, `LandingPage`):** "Season overview" intro ("2026–27 at a
  glance"). In the NHL view only, the favorite cards as an accordion
  ([TEAMCARD-15](TEAMCARD-15.md)/[16](TEAMCARD-16.md)): the primary NHL
  favorite's full card and the second NHL favorite as a slim strip
  ([TEAMCARD-11](TEAMCARD-11.md)). Then the Up next strip (first three
  games). Then stat leaders, the NHL draft lottery board (the card's
  "Lottery board ↓" scrolls to it) and standings for the league the header
  toggle picks.
- **The card is NHL only:** `useCardTeams` picks NHL favorites, and the card
  reads the NHL standings context, NHL odds and NHL prospects.
- **My Hockey (`/my-hockey`, from the avatar menu):** "Your teams and
  players" with the Your teams and Your players card rows, Up next, Last
  results, and a signed-out prompt.
- **Navigation (`PageHeader` `NAV_ITEMS`):** Home, Schedule, Standings, Team
  List, Rink Quest (Rink Quest hidden outside the NHL view). The league
  toggle (NHL / AHL / PWHL; a compact pill at ≤576px) and the season picker
  sit in the global header and change every page.
- **Favorites:** NHL and AHL teams share one list, at most 5 teams and 10
  players across both leagues ([API-AHL-03](API-AHL-03.md); 409 past the
  limit). Only an NHL team can be primary (409 for AHL). There are no PWHL
  favorites yet.
- **Routes:** `/standings`, `/schedule` and `/teamList` are top-level. A game
  page's back button falls back to `/schedule`, and a team page's to
  `/teamList`.

**Dependencies:**

- [TEAMCARD-01](TEAMCARD-01.md) (card shell; still ACTIVE) and the mode
  tickets that fill it; [TEAMCARD-15](TEAMCARD-15.md) and
  [TEAMCARD-16](TEAMCARD-16.md) (accordion, hold in view).
- [PWHL-01](PWHL-01.md) (PWHL in the league toggle; ACTIVE).
- Backend: a primary team per league and any per-league limit change
  favorites (see "API gaps"). PWHL favorites need API-PWHL-02 (named in
  [API-PWHL-01](API-PWHL-01.md)'s exclusions), then the frontend PWHL-02.

**Read:** [favorite team card design](../favorite-team-card-design.md)
(Experience, Code placement); [architecture](../architecture.md) "My Hockey
(FEED-01)", the favorite team card paragraph, and "Home sections load on
their own (HOME-LOAD-01)"; `react/src/app/LandingPage.tsx`, `App.tsx`
routes, `components/PageHeader.tsx`, `components/LeagueToggle.tsx`,
`lib/league.ts`, `lib/LeagueContext.tsx`,
`features/my-hockey/components/MyHockeyPage.tsx`,
`features/my-hockey/hooks/useCardTeams.ts`.

**Decisions (Product Owner, 2026-12-12, by voice; carried forward):**

- **Bottom nav:** three tabs only: Home, Leagues, Rink Quest. Leagues takes
  the Schedule tab's place; Standings and Team List leave the bottom nav.
- **Leagues page:** stat leaders and draft lottery odds (NHL only for now;
  PWHL lottery rules are a later ticket), with room for more sections later.
- **Pills at the top of the Leagues page**, not in the nav bar.
- **League toggle and season picker** move from the header into the Leagues
  page. Schedule and Standings have no controls of their own: they follow
  the league and season last picked there.
- **Top bar:** only Share, Notifications and Sign in (the account avatar
  when signed in).
- **Desktop header** also becomes Home, Leagues, Rink Quest. Search stays
  site-wide; where it sits is the PM's call. A desktop layout rethink comes
  later in its own ticket.

**Decisions (Product Owner, 2026-12-16, relayed from his chat):**

1. **Signed out or no favorites:** home shows a short message, such as "Sign
   in to pick favorites, and your favorites will show up here", and a "Go to
   Leagues" button.
2. **Limits:** limit favorites to 2 or 3 teams per league (undecided; 3 for
   now). At minimum, limit how many show on home. The number is config, not
   a constant in the card.
3. **Mixed leagues:** grouped by league, loosely; league labels are not
   required.
4. **My Hockey becomes home.** `/` shows My Hockey. The nav keeps the current
   Home icon. The page title is "My Hockey". It keeps the current season
   display; the subtitle may change.
5. **AHL and PWHL cards** use the same reusable card, configured per league
   (see "How the work is built").
6. **Primary team:** one per league.
7. **URLs:** the Leagues tab is `/leagues` (to confirm: he said "/league"
   once, then "/leagues"). The pills route to `/leagues/schedule` and
   `/leagues/standings`, so Schedule and Standings live under Leagues. This
   replaces "those pages stay where they are" from 2026-12-12. Old links
   redirect to the matching new page where there is one, otherwise to
   `/leagues`.

**Decisions (Product Owner, 2026-12-16, follow-ups by voice, relayed):**

8. **NHL first.** The first release shows NHL favorites only, on the
   reusable league-configured card. AHL comes next, then PWHL once the
   backend has PWHL favorites.
9. **`/leagues`**, plural, since the page covers NHL, AHL and PWHL.
10. **Team list pill:** yes, at `/leagues/teams`; `/teamList` redirects
    there.
11. **The per-league limit is a real favorites limit**, enforced by the API,
    not only a display cap. This needs a backend ticket. **3 teams per
    league** for now ("let's do three teams for now and see if it gets too
    cluttered"); the frontend reads the number as config so it can change.
15. **Hard limit now** (2026-12-16): the limit applies to every account at
    release, including accounts already over it; extras are not kept ("just
    do hard limit now"). Which favorites are kept: decision 17.
16. **One shared season:** home's title dropdown and the Leagues page's
    picker set the same season ("they share the same season").
17. **Trimming over-limit accounts** (approved 2026-12-16, "Yes, trim that
    way"): at release, the backend ticket's migration keeps, per league, the
    primary team, then by fan tier (Diehard, Fan, Curious), then the
    earliest added, up to 3, and removes the rest. Removed teams stop their
    After Action Reports and pushes. The fan sees a one-time note on My
    Hockey ("You can follow 3 teams per league; we kept <teams>") and can
    swap teams from the star menu. Before it runs, count the affected
    production accounts and report the count to the Product Owner. This
    approves the plan; running the trim in production is a separate go from
    him.
12. **One accordion per league:** each league's primary card is open, the
    league's other favorites are slim strips.
13. **Home content (PM recommendation, accepted):** team cards by league,
    then Your players, Up next and Last results. The Your teams row is
    dropped, since the cards show those teams; managing favorites stays in
    each team's star menu.
14. **Season on home (changes the PM recommendation):** the season picker
    stays on home. The season in the page title becomes the picker: a faint
    dropdown, flush with the title, that opens on click and does not read
    as a noticeable control.

**Left for a child ticket (Product Owner):**

1. **Look of the title dropdown:** approve from a mockup or screenshots
   (phone and desktop, light and dark) in the ticket that builds it.

**Ticket split (approved by the Product Owner 2026-12-16):**

1. **[HOME-HUB-02](HOME-HUB-02.md) — Leagues page.** `/leagues` with reusable pills (Schedule,
   Standings, Team list), the league toggle and season
   picker, then stat leaders and the NHL draft lottery from home as they are
   (each still loading on its own). Schedule, Standings and Team list render at
   `/leagues/schedule`, `/leagues/standings` and `/leagues/teams` and
   follow the page's league and season. Old routes redirect (one shared redirect table,
   keeping `?league=` and `?season=`). Home unchanged.
2. **HOME-HUB-03 — Navigation.** Bottom nav and desktop header become Home,
   Leagues, Rink Quest. The top bar keeps Share, Notifications, Sign in, and
   site-wide search. The toggle and season picker leave the header (the
   season picker lives on the Leagues page and in the home title). Back
   buttons fall back to the new routes. The card's "Lottery board" link
   points at the Leagues page.
3. **TEAMCARD-1x — League-configured card.** `FavoriteTeamCard`, its slots
   and `useCardTeams` take a league config (standings and schedule source,
   which modes and sections apply, how many teams show, which team is
   primary) instead of reading the NHL contexts directly. No visible change
   for NHL.
4. **HOME-HUB-04 — My Hockey becomes home.** `/` renders My Hockey: title
   "My Hockey" with the season as a faint dropdown flush with the title
   (decision 14), the NHL favorite cards as one accordion (decision 12),
   then Your players, Up next and Last results (decision 13). It includes
   the signed-out and no-favorites message with "Go to Leagues".
   `/my-hockey` redirects to `/`. Stat leaders, the lottery and standings
   leave home.
5. **[API-HUB-01](API-HUB-01.md) — favorites per league:** one primary per league and a hard
   limit of 3 teams per league (decisions 11 and 15; 409 past it), the
   migration that trims over-limit accounts (decision 17), with route and
   migration tests. The 10-player limit is unchanged.
6. **AHL on home** (after 3–5): turn AHL on through the card's league
   config, a second accordion under the NHL one; the AHL star offers "Make
   primary"; the per-league limit message on the star.
7. **API-PWHL-02 + PWHL-02 — PWHL favorites**, then PWHL on home the same
   way.

**Reuse from the TEAMCARD tickets:** `FavoriteTeamCard` with
`FavoriteTeamSlot`, `TeamCardPanel`, `FavoriteTeamCardContent`,
`CardSection`, `CardMoreRows` and `CardCollapse`
(`features/my-hockey/components/`); `selectPrimaryTeam` and
`selectSecondTeam` in `utils/favoriteTeamCard.ts`; the off-season rule in
`lib/teamOffSeason.ts`; `lib/teamScheme.ts` team colors; `lib/holdInView.ts`;
the card's own `SectionLoadState`, so one team's failure never hides
another's card; the TEAMCARD-11 slim strip. From My Hockey: `FeedSection`,
`UpNextRow`, `LastResultRow`, `FavoritePlayersRow`, `PageIntro`.

**API gaps (checked in HockeyStatsAPI main 2026-12-12; recheck when a child
ticket starts):**

- The primary flag is NHL only (409 for AHL); one primary per league needs
  an API change (split item 5).
- Favorites share one 5-team, 10-player limit across NHL and AHL
  (API-AHL-03); a per-league team limit would replace the shared team limit
  (split item 5; whether the 10-player limit changes is not decided).
- `/api/favorites` accepts `?league=nhl|ahl` only; there is no PWHL
  favorite, so the frontend hides the PWHL star (PWHL-01).
- After Action Reports are NHL only, and pushes and weekly reports follow
  them.
- AHL and PWHL cards need per-league standings and schedules, which the read
  routes serve (API-AHL, API-PWHL-01). NHL-only data (playoff odds, draft
  lottery, prospects) has no AHL or PWHL equivalent; the league config turns
  those sections off.

**Exclusions:** No code in this ticket; no change to TEAMCARD scope; no PWHL
favorites until API-PWHL-02.

**Acceptance:** The Product Owner approves (or changes) the split before
any child ticket is written or started.

**Verify:** documentation only: links resolve, the index lists the ticket.

**Evidence:** Product Owner answers and approvals of 2026-12-12 and
2026-12-16 recorded under Decisions; split approved 2026-12-16 ("Approved,
go ahead"). Links and the index entry checked.

**Release follow-ups:** none.
