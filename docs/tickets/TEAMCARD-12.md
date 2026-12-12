# TEAMCARD-12 — Young core: last-10-games toggle

Delivery rules: [development workflow](../agent-development.md).

**Status:** IDEA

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

**Evidence:** none yet.

**Release follow-ups:** none.
