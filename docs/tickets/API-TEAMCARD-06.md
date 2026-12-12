# API-TEAMCARD-06 — Trade deadline data source (backend)

Delivery rules: [development workflow](../agent-development.md).

**Status:** IDEA — source not chosen; do not implement.

**Goal:** Record the options for trade deadline data (the deadline date and
completed trades) so the Product Owner can pick one later. No route yet.

**Dependencies:** None. Owned by HockeyStatsAPI (copy before starting).

**Read:** [design: new data](../favorite-team-card-design.md#new-data).

**Product Owner checkpoint:** source choice, and where trade data appears on
the card (none of the card's current sections use it). Until then this ticket
stays IDEA.

**Decisions:** 2026-12-12: trade deadline data still needs a source; list
options, do not pick one (Product Owner).

**Options to evaluate (none verified, none picked):**

- **NHL web API (api-web.nhle.com):** check for a transactions or trades
  endpoint; unofficial and undocumented if present.
- **NHL.com trade tracker / news pages:** public pages, no API; scraping is
  fragile and terms need checking.
- **Licensed feed with transactions** (for example Sportradar or
  SportsDataIO): reliable, paid, needs a key.
- **Cap/contract sites** (for example PuckPedia or CapWages): rich trade and
  cap data; check whether any offers an API or licence.
- **Manual entry:** the deadline date as configuration plus Product Owner-
  entered trades; cheapest, no automation.

For each, a later step records cost, terms, fields, latency on deadline day,
and key handling.

**Scope:** findings only, written into this ticket. No code.

**Exclusions:** choosing a source; any route or frontend.

**Acceptance:** each option has a short findings entry; no recommendation is
required unless the Product Owner asks.

**Verify:** none (documentation).

**Evidence:** none yet.

**Release follow-ups:** none.
