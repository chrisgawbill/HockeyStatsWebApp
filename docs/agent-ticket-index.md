# Agent Ticket Index

Each ticket file is authoritative for its status, scope, Product Owner decisions,
acceptance criteria, and verification evidence. Update the ticket, not this index,
when its state changes. Add a link here only when adding a ticket.

Follow the [development workflow](agent-development.md) for the shared delivery
contract. New tickets use the [ticket template](tickets/TEMPLATE.md).
Opening Night 2.0 direction lives in [the design](opening-night-2-design.md).
The favorite team card lives in [its design](favorite-team-card-design.md).
Shipped behavior lives in each feature's README; the
[rules page](architecture.md) says where new facts go.

Historical closure decisions are preserved. DONE is not evidence that a pending
check ran; consult each ticket's recorded checks and release follow-ups.
Imported overview records preserve evidence from the former summary table and
are historical notes, not a second status field.

## Tickets

| Ticket | Title |
| --- | --- |
| [ON2-01](tickets/ON2-01.md) | Alternating shift activation engine |
| [ON2-02](tickets/ON2-02.md) | Ranged diagonal skating and pass lanes |
| [ON2-03](tickets/ON2-03.md) | Contextual card contracts and offers |
| [ON2-04](tickets/ON2-04.md) | Hockey card library and identity packages |
| [ON2-05](tickets/ON2-05.md) | Screens and Clear Crease battles |
| [API-ON2-01](tickets/API-ON2-01.md) | Site-wide rivalry records and contract |
| [API-ON2-02](tickets/API-ON2-02.md) | Rink Quest team and player profiles |
| [ON2-06](tickets/ON2-06.md) | Team playbook and featured-star integration |
| [ON2-07](tickets/ON2-07.md) | Daily opponent and Rivalry Night selection |
| [ON2-08](tickets/ON2-08.md) | Product Owner team-content pilot |
| [ON2-09](tickets/ON2-09.md) | Pregame team, matchup, and star flow |
| [ON2-09A](tickets/ON2-09A.md) | Dimensional arena and camera prototype |
| [ON2-10](tickets/ON2-10.md) | Fullscreen broadcast match shell and arena integration |
| [ON2-11](tickets/ON2-11.md) | Physical hand and battle stage |
| [ON2-12](tickets/ON2-12.md) | Broadcast moments and Rivalry Night clash |
| [ON2-13](tickets/ON2-13.md) | Coach's Report and 2.0 release gate |
| [AAR-01](tickets/AAR-01.md) | Favorite teams and After Action Report inbox |
| [AAR-02](tickets/AAR-02.md) | Mobile push for After Action Reports |
| [API-LINES-01](tickets/API-LINES-01.md) | Real line combinations from shift charts |
| [TEAM-LINES-01](tickets/TEAM-LINES-01.md) | "Line Change" roster view |
| [API-WPR-01](tickets/API-WPR-01.md) | Favorite players and the weekly player report (backend) |
| [WPR-01](tickets/WPR-01.md) | Favorite players and the weekly report (frontend) |
| [API-WPR-02](tickets/API-WPR-02.md) | Favorite teams in the weekly report (backend) |
| [WPR-02](tickets/WPR-02.md) | Favorite teams and their form in the weekly report |
| [HOME-FAV-01](tickets/HOME-FAV-01.md) | Favorite players row on the home page |
| [API-FAN-01](tickets/API-FAN-01.md) | Fan categories for favorite teams (and players) (backend) |
| [FAN-01](tickets/FAN-01.md) | Favorite teams on home and fan categories (frontend) |
| [HOME-LEAD-01](tickets/HOME-LEAD-01.md) | Stat leaders use the favorite card on the home page |
| [STAR-01](tickets/STAR-01.md) | Favorite star in leaderboards and box scores |
| [NAV-01](tickets/NAV-01.md) | Header nav fits at 1024px |
| [FEED-01](tickets/FEED-01.md) | "My Hockey" personal feed |
| [HOME-LEAD-02](tickets/HOME-LEAD-02.md) | Swipe between phone stat leader groups |
| [HOME-LOTTERY-01](tickets/HOME-LOTTERY-01.md) | Draft lottery matches the landing page |
| [FEED-02](tickets/FEED-02.md) | Favorites move to My Hockey |
| [PREVIEW-01](tickets/PREVIEW-01.md) | Pre-game preview on the matchup page |
| [COMPARE-01](tickets/COMPARE-01.md) | Player comparison |
| [API-COMPARE-01](tickets/API-COMPARE-01.md) | Every player in the season summaries (backend) |
| [HOME-LOAD-01](tickets/HOME-LOAD-01.md) | Home sections load and fail on their own |
| [API-CACHE-01](tickets/API-CACHE-01.md) | Cache resilience (backend) |
| [API-PBP-01](tickets/API-PBP-01.md) | Play-by-play events for shot maps and game flow (backend) |
| [GAME-SHOTS-01](tickets/GAME-SHOTS-01.md) | Shot map and game flow on the game page |
| [GAME-SHOTS-02](tickets/GAME-SHOTS-02.md) | Clearer game flow, shot map and game story |
| [GAME-STORY-01](tickets/GAME-STORY-01.md) | Game-winning goal in the game story |
| [SHARE-01](tickets/SHARE-01.md) | Share button in the phone top bar |
| [API-AUTH-02](tickets/API-AUTH-02.md) | Discord sign-in and account linking (backend) |
| [SIGNIN-01](tickets/SIGNIN-01.md) | Account icon and sign-in modal (frontend) |
| [A11Y-01](tickets/A11Y-01.md) | Accessibility fixes from the Spotter baseline |
| [API-PUSH-02](tickets/API-PUSH-02.md) | Reliable push delivery and scheduling (backend) |
| [API-PUSH-03](tickets/API-PUSH-03.md) | Account-level push settings and automatic device subscription (backend) |
| [PUSH-03](tickets/PUSH-03.md) | Automatic device subscription and account push settings (frontend) |
| [SCHED-STATUS-01](tickets/SCHED-STATUS-01.md) | Live and final states on the schedule from cached game data |
| [API-AHL-01](tickets/API-AHL-01.md) | AHL data client and stored AHL tables (backend) |
| [API-AHL-02](tickets/API-AHL-02.md) | AHL read routes behind a league switch (backend) |
| [API-AHL-03](tickets/API-AHL-03.md) | Favorites cover both leagues under the shared limits (backend) |
| [AHL-01](tickets/AHL-01.md) | NHL/AHL toggle for the main league view |
| [AHL-02](tickets/AHL-02.md) | Favorite AHL teams and players in the shared favorites list |
| [API-AHL-04](tickets/API-AHL-04.md) | AHL favorites in the Weekly Player Report (backend) |
| [AHL-03](tickets/AHL-03.md) | AHL favorites in the weekly report page |
| [API-PWHL-01](tickets/API-PWHL-01.md) | PWHL data on the read routes through a shared HockeyTech league slice (backend) |
| [PWHL-01](tickets/PWHL-01.md) | PWHL in the league toggle |
| [AERO-03](tickets/AERO-03.md) | Shared primitives for duplicated app styles (aero-md3-core 0.3.0) |
| [AERO-04](tickets/AERO-04.md) | Apps use shared aero-md3-core styles instead of local copies |
| [AERO-05](tickets/AERO-05.md) | More shared primitives for app chrome, overlays and motion (aero-md3-core 0.4.0) |
| [AERO-06](tickets/AERO-06.md) | Apps use aero-md3-core 0.4.0 primitives for chrome, overlays and motion |
| [AERO-07](tickets/AERO-07.md) | `.ds-base` specificity fix (aero-md3-core 0.4.1) and base-layer adoption |
| [STYLE-DEDUP-01](tickets/STYLE-DEDUP-01.md) | Remove the duplicate label, header and toast styles AERO-06 left out of scope |
| [API-TEAMCARD-01](tickets/API-TEAMCARD-01.md) | Primary favorite team flag (backend) |
| [API-TEAMCARD-02](tickets/API-TEAMCARD-02.md) | Team prospect data (backend) |
| [API-TEAMCARD-03](tickets/API-TEAMCARD-03.md) | Player birth dates on the team roster (backend) |
| [API-TEAMCARD-04](tickets/API-TEAMCARD-04.md) | Nightly playoff odds, seeds and Cup odds (backend) |
| [API-TEAMCARD-05](tickets/API-TEAMCARD-05.md) | Injury data for "who's back" (backend) |
| [API-TEAMCARD-06](tickets/API-TEAMCARD-06.md) | Trade deadline data source (backend) |
| [API-TEAMCARD-07](tickets/API-TEAMCARD-07.md) | Rank a team's prospects with one blended score (backend) |
| [API-TEAMCARD-08](tickets/API-TEAMCARD-08.md) | Last-10-game totals for young players (backend) |
| [TEAMCARD-01](tickets/TEAMCARD-01.md) | Favorite team card shell on the home page |
| [TEAMCARD-02](tickets/TEAMCARD-02.md) | Choose the primary team |
| [TEAMCARD-03](tickets/TEAMCARD-03.md) | Tanking mode: lottery spot and first-pick odds |
| [TEAMCARD-04](tickets/TEAMCARD-04.md) | Tanking mode: top prospect |
| [TEAMCARD-05](tickets/TEAMCARD-05.md) | Tanking mode: young core against last season |
| [TEAMCARD-06](tickets/TEAMCARD-06.md) | Playoff mode: clinch-scenario strip |
| [TEAMCARD-07](tickets/TEAMCARD-07.md) | Playoff mode: odds, projected seed, first-round opponent, Cup odds |
| [TEAMCARD-08](tickets/TEAMCARD-08.md) | Injuries on the favorite team card |
| [TEAMCARD-09](tickets/TEAMCARD-09.md) | "Who's back" on every team page |
| [TEAMCARD-10](tickets/TEAMCARD-10.md) | Clinched look: Aero badge and Game 1 countdown |
| [TEAMCARD-11](tickets/TEAMCARD-11.md) | Second favorite as a slim strip |
| [TEAMCARD-12](tickets/TEAMCARD-12.md) | Young core: last-10-games toggle |
| [TEAMCARD-13](tickets/TEAMCARD-13.md) | Playoff series card |
| [TEAMCARD-15](tickets/TEAMCARD-15.md) | Favorite cards as an accordion |
| [TEAMCARD-16](tickets/TEAMCARD-16.md) | Expanding keeps the view on what was tapped |
| [HOME-HUB-01](tickets/HOME-HUB-01.md) | Home becomes your teams across leagues; a Leagues page |
| [HOME-HUB-02](tickets/HOME-HUB-02.md) | Leagues page with Schedule, Standings and Team list under it |
| [API-HUB-01](tickets/API-HUB-01.md) | Favorites per league: 3 teams and one primary in each (backend) |
| [HOME-HUB-03](tickets/HOME-HUB-03.md) | Nav becomes Home, Leagues, Rink Quest; slimmer top bar |
| [TEAMCARD-17](tickets/TEAMCARD-17.md) | One favorite team card for every league, configured by league |
| [HOME-HUB-04](tickets/HOME-HUB-04.md) | My Hockey becomes home |
| [HOME-HUB-05](tickets/HOME-HUB-05.md) | Per-league favorites limit message and trim notice |
| [HOME-HUB-06](tickets/HOME-HUB-06.md) | Leagues page tidy: pickers as the title, Overview pill back to Leagues |
| [GAME-LINK-01](tickets/GAME-LINK-01.md) | Game links open the game in its own league |
| [ARCH-01](tickets/ARCH-01.md) | Architecture doc becomes a short rules page, with feature READMEs and a decision log |
| [ARCH-02](tickets/ARCH-02.md) | Import rules checked by ESLint |
| [ARCH-03](tickets/ARCH-03.md) | Shared code takes features as slots from app/ |
| [ARCH-04](tickets/ARCH-04.md) | Favorite teams become their own feature |
| [ARCH-05](tickets/ARCH-05.md) | Shared code splits by kind: lib, hooks, config, domain |
| [ARCH-06](tickets/ARCH-06.md) | One asset config builds every logo and headshot address |
| [ARCH-07](tickets/ARCH-07.md) | Cross-feature imports resolved; import rules become errors |
| [ARCH-08](tickets/ARCH-08.md) | TanStack Query foundation, schedule as the pilot |
| [ARCH-09](tickets/ARCH-09.md) | Read-only league data moves to TanStack Query |
| [ARCH-10](tickets/ARCH-10.md) | Live game data and My Hockey move to TanStack Query |
| [ARCH-11](tickets/ARCH-11.md) | Favorites, reports and push move to TanStack Query with mutations |
| [API-OPENAPI-01](tickets/API-OPENAPI-01.md) | OpenAPI spec for every route the web app calls (backend) |
| [ARCH-12](tickets/ARCH-12.md) | API types generated from the OpenAPI spec |

## Dependency outline

```text
ON2-01 -> ON2-02, ON2-03
ON2-03 -> ON2-04
ON2-02 + ON2-03 + ON2-04 -> ON2-05
ON2-04 + API-ON2-02 -> ON2-06
API-ON2-01 + API-ON2-02 -> ON2-07
API-ON2-01 + API-ON2-02 + ON2-04 + ON2-06 + ON2-07 -> ON2-08
ON2-06 + ON2-07 + ON2-08 -> ON2-09
existing rules -> ON2-09A prototype (may run before ON2-01)
ON2-01 + ON2-02 + ON2-05 + ON2-09 + ON2-09A decision -> ON2-10
ON2-03 + ON2-04 + ON2-10 -> ON2-11
ON2-07 + ON2-10 + ON2-11 -> ON2-12
approved implementation/content release set -> ON2-13
WPR-01 -> STAR-01, FEED-01, COMPARE-01
API-COMPARE-01 -> COMPARE-01
FAN-01 -> FEED-01
API-LINES-01 -> PREVIEW-01
API-PBP-01 -> GAME-SHOTS-01
GAME-SHOTS-01 -> GAME-SHOTS-02 -> GAME-STORY-01
WPR-01 + API-WPR-02 -> WPR-02
API-AUTH-02 -> SIGNIN-01
API-AHL-01 -> API-AHL-02, API-AHL-03
API-AHL-02 -> AHL-01
API-AHL-03 + AHL-01 -> AHL-02
API-AHL-03 + WPR-02 -> API-AHL-04
AHL-02 + API-AHL-04 contract -> AHL-03
API-AHL-02 -> API-PWHL-01
API-PWHL-01 + AHL-01 -> PWHL-01
AERO-03 -> AERO-04 -> AERO-05 -> AERO-06 -> AERO-07
AERO-06 + AERO-07 -> STYLE-DEDUP-01
TEAMCARD-01 -> TEAMCARD-03, TEAMCARD-06
API-TEAMCARD-04 -> TEAMCARD-01 mode body (card ships header + next game without it)
API-TEAMCARD-01 + TEAMCARD-01 -> TEAMCARD-02
API-TEAMCARD-02 -> API-TEAMCARD-07
API-TEAMCARD-02 + API-TEAMCARD-07 + TEAMCARD-03 -> TEAMCARD-04
API-TEAMCARD-03 + TEAMCARD-03 -> TEAMCARD-05
API-TEAMCARD-03 -> API-TEAMCARD-08
API-TEAMCARD-08 + TEAMCARD-05 -> TEAMCARD-12
API-TEAMCARD-04 + TEAMCARD-06 -> TEAMCARD-07
API-TEAMCARD-05 + TEAMCARD-07 -> TEAMCARD-08 -> TEAMCARD-09
TEAMCARD-06 -> TEAMCARD-10 -> TEAMCARD-13
TEAMCARD-01 + mode tickets -> TEAMCARD-11
TEAMCARD-11 -> TEAMCARD-15 -> TEAMCARD-16
API-TEAMCARD-06: source options only, no consumer yet
HOME-HUB-01 -> HOME-HUB-02..04, TEAMCARD-1x (league-configured card), API primary per league, API-PWHL-02
HOME-HUB-02 -> HOME-HUB-03 -> HOME-HUB-04 -> HOME-HUB-05
HOME-HUB-03 -> HOME-HUB-06
HOME-HUB-04 -> GAME-LINK-01
TEAMCARD-15/16 -> TEAMCARD-17 -> HOME-HUB-04
API-HUB-01 -> HOME-HUB-05
API-AHL-03 + API-TEAMCARD-01 -> API-HUB-01 -> AHL on home (HOME-HUB-01 split item 6)
ARCH-01 -> ARCH-02 -> ARCH-03 -> ARCH-04 -> ARCH-05 -> ARCH-06
ARCH-03 + ARCH-04 + ARCH-05 -> ARCH-07 -> ARCH-08 -> ARCH-09 -> ARCH-10
ARCH-04 + ARCH-10 -> ARCH-11
API-OPENAPI-01 (parallel, HockeyStatsAPI) + ARCH-11 -> ARCH-12
```

ON2-09A may run early using the existing game; it gates production presentation
work, not 2.0 rules or team-content delivery. Existing ticket IDs are preserved.
Recording this direction does not start implementation tickets.

The ARCH tickets come from the Product Owner's front end architecture review
picks of 2026-12-19 (gaps 7 and 8 left as is). Each ships as its own PR in the
order above; starting one authorizes only that ticket.

`API-*` tickets are backend-owned dependencies for the independent
HockeyStatsAPI repository. Copy/adapt them to that repository's workflow before
implementation; starting them here does not authorize backend edits.
