# HOME-HUB-01 — Home becomes your teams across leagues; a Leagues page holds league-wide content

Delivery rules: [development workflow](../agent-development.md).

**Status:** IDEA — raised by the Product Owner 2026-12-12 as spitballing
("maybe the homepage should become like your teams across leagues … have
something called like a league page"). Layout decided the same day (see
Decisions); the checkpoint questions are still open. Nothing is started.

**Goal:** A signed-in fan opens the site and sees their own teams and
players first, from every league they follow (NHL, AHL, PWHL), each team on
a card like the [favorite team card](../favorite-team-card-design.md).
League-wide content (stat leaders, the draft lottery) moves to a new
**Leagues** page, which also holds the league toggle and season picker and
links to Schedule, Standings and Team list. The app shrinks to three bottom
tabs and a top bar with only Share, Notifications and Sign in.

**Dependencies:**

- [TEAMCARD-01](TEAMCARD-01.md) (card shell; still ACTIVE) and the mode
  tickets that fill it; [TEAMCARD-11](TEAMCARD-11.md) (second favorite as a
  slim strip) is the closest existing piece to "several teams on home".
- [PWHL-01](PWHL-01.md) (PWHL in the league toggle; ACTIVE).
- PWHL favorites need a backend ticket that does not exist yet
  (API-PWHL-02, named in [API-PWHL-01](API-PWHL-01.md)'s exclusions), then
  its frontend PWHL-02. See "API gaps" below.

**Read:** [favorite team card design](../favorite-team-card-design.md)
(Experience, Code placement); [architecture](../architecture.md) "Home
sections load on their own (HOME-LOAD-01)", "My Hockey (FEED-01)", "Fan
categories (FAN-01)"; `react/src/app/LandingPage.tsx`, `App.tsx` routes,
`components/LeagueToggle.tsx`, `lib/league.ts`, `lib/LeagueContext.tsx`,
`features/my-hockey/components/FavoriteTeamCard.tsx`.

**Today (main 839d17d):** home (`/`) shows the season intro, then, in the NHL
view only, the favorite team card and the Up next strip, then stat leaders,
the NHL draft lottery and standings for the league the header toggle picks.
The toggle (NHL / AHL / PWHL) sits in the global header and changes every
page. My Hockey (`/my-hockey`, from the avatar menu) holds "Your teams",
favorite players and the feed.

**Decisions (Product Owner, 2026-12-12, by voice; carry forward):**

- **Bottom nav:** three tabs only: Home, Leagues, Rink Quest. Leagues takes
  the Schedule tab's place; Standings and Team List leave the bottom nav.
- **Home:** your teams and your players.
- **Leagues page:** stat leaders and draft lottery odds (NHL only for now;
  PWHL lottery rules are a later ticket), with room for more sections
  later. Standings is not a section on this page.
- **Top of the Leagues page** (not the nav bar): pill links to Schedule,
  Standings and Team list. Those pages stay as they are.
- **League toggle and season picker** move from the header down into the
  Leagues page (Chris also mentioned keeping them in the header, then
  settled on freeing the top bar).
- **Top bar:** only Share, Notifications and Sign in (the account avatar
  when signed in).
- **Schedule, Standings and Team list follow the Leagues page:** they use
  the league and season last picked there and have no controls of their own
  ("No, follow, follow the leagues page").
- **Desktop header** also becomes Home, Leagues, Rink Quest. Search stays
  site-wide; where it sits is the PM's call. A rethink of the desktop
  layout comes later, in its own ticket.

**Product Owner checkpoint (still open, not decided):**

1. **Signed-out and no-favorites home.** What does a visitor with no
   favorites see? Options: (a) a short "pick your teams" prompt plus one
   league's highlights (PM recommendation: keeps home useful on first
   visit); (b) redirect to the Leagues page; (c) the Leagues page's content
   as today.
2. **How many team cards, and in what order.** Every favorite as a full
   card (up to the 5-team cap), or the primary as a full card and the rest
   as TEAMCARD-11 slim strips (PM recommendation), ordered primary first,
   then by fan tier?
3. **Mixed leagues on one page.** One list ordered by tier regardless of
   league, or grouped by league (NHL, AHL, PWHL headings)?
4. **What happens to My Hockey.** Home now holds your teams and players,
   which is what My Hockey shows. Merge My Hockey into home (the feed below
   the cards) and drop the `/my-hockey` page, or keep it for managing
   favorites?
5. **AHL and PWHL card content.** The NHL card's modes rely on NHL-only data
   (playoff odds, draft lottery, prospects, clinch scenarios). For AHL and
   PWHL teams: the neutral card only (header, record, rank, next game;
   PM recommendation for a first release), or league-specific modes later?
6. **Primary team across leagues.** The primary flag is NHL only
   (API-TEAMCARD-01 answers 409 for AHL). Should an AHL or PWHL team be able
   to be primary on a cross-league home?
7. **URL and old links.** `/leagues`? And what do old links do:
   `/standings`, `/schedule` and `/teamList` keep working as pages; should
   anything redirect?

**Rough ticket split (if pursued, after the decisions above):**

1. **HOME-HUB-02 — Leagues page.** New route with the pill links (Schedule,
   Standings, Team list), the league toggle and season picker, then stat
   leaders and the NHL draft lottery from home as they are (each still
   loading on its own). Home unchanged. Lowest risk; can ship first.
2. **HOME-HUB-03 — Navigation.** Bottom nav to Home, Leagues, Rink Quest;
   top bar to Share, Notifications, Sign in; the toggle and season picker
   leave the header, and Schedule, Standings and Team list follow the
   Leagues page's choice; search stays site-wide in the slimmer header;
   the desktop header gets the same three items; keep
   `?league=` and `?season=` links working; point the TEAMCARD-03 "Lottery
   board" link at the Leagues page instead of the home lottery.
3. **HOME-HUB-04 — Home as your teams.** Home renders one card per
   favorite across NHL and AHL (PWHL after PWHL-02), reusing
   `FavoriteTeamCard` per team and `selectPrimaryTeam` for order, plus the
   favorite players row and the signed-out/no-favorites state from
   question 1. Stat leaders, the draft lottery and standings leave home.
   The league toggle no longer drives home.
4. **TEAMCARD-1x — League-neutral team card.** Let `FavoriteTeamCard`
   take a league: AHL and PWHL standings, schedule and team colors; no mode
   body where the data is NHL only.
5. **API-PWHL-02 + PWHL-02 — PWHL favorites** (backend then frontend),
   already anticipated by PWHL-01.

**Reuse from the TEAMCARD tickets:** `FavoriteTeamCard` and its header,
next-game and mode-body slots (`features/my-hockey/components/`);
`selectPrimaryTeam` and the off-season rule in `utils/favoriteTeamCard.ts`
and `lib/teamOffSeason.ts`; `lib/teamScheme.ts` team colors; the card's own
`SectionLoadState`, so one team's failure never hides another's card; the
TEAMCARD-11 slim strip for secondary teams. The card currently reads one
team and the NHL standings context, so showing several teams and other
leagues needs per-team, per-league data (item 4).

**API gaps for PWHL favorites (checked in HockeyStatsAPI main, 2026-12-12):**

- `/api/favorites` accepts `?league=nhl|ahl` only; there is no PWHL
  favorite, so the frontend hides the PWHL star (PWHL-01).
- After Action Reports are NHL only (`afterActionReportService` lists only
  NHL favorites), and pushes and weekly reports follow them.
- The primary flag is NHL only (409 for AHL).
- Team cards for AHL/PWHL need per-league standings and schedules, which
  the read routes serve (API-AHL, API-PWHL-01); NHL-only data (playoff odds,
  draft lottery, prospects) has no AHL/PWHL equivalent.

**Exclusions:** No code in this ticket; no change to TEAMCARD scope; no
PWHL favorites until API-PWHL-02.

**Acceptance:** Product Owner answers the open questions and approves (or
changes) the split before any of the tickets above is written or started.

**Verify:** documentation only: links resolve, the index lists the ticket.

**Evidence:** none yet.

**Release follow-ups:** none.
