# TEAMCARD-11 — Second favorite as a slim strip

Delivery rules: [development workflow](../agent-development.md).

**Status:** IDEA — in the first release (Product Owner, 2026-12-12).

**Goal:** A user with two or more NHL favorite teams sees a slim strip for
their second team under the main card: logo, record, a mode tag ("Playoff
race" or "Lottery") and one stat, in that team's own colors.

**Dependencies:** [TEAMCARD-01](TEAMCARD-01.md). Run after the mode tickets
that edit the card's shell, not in parallel with them.

**Read:** [design decisions 11, 15 and 23, Still open](../favorite-team-card-design.md#product-owner-decisions)
`components/TeamLogo`; TEAMCARD-01's mode
rule, scheme helper and odds module.

**Product Owner checkpoint:** screenshots before closing, including the PM
default for the playoffs (the strip shows the series score).

**Decisions (Product Owner, 2026-12-12):** build it in the first release; a
slim strip with logo, record, mode tag and one stat: playoff odds in playoff
mode, the lottery spot in tanking mode; tapping the strip opens that team's
page.

**Scope:** the second team is the next NHL favorite after the primary in tier
order (then earliest favorite); a strip component in `features/my-hockey/components/`
using the second team's scheme (stripe or badge accent, the mode tag as a
chip in the secondary role); the mode from the same rule and odds as the main
card (no mode tag on a neutral strip; hidden in that team's off-season, by the same rule as the main card);
the whole strip is one link to `/team/<triCode>`; loads after the main
card; its failure hides only the strip; hidden with one
NHL favorite.

**Exclusions:** more than one strip; mode bodies on the strip.

**Acceptance:** strip shows the right team, record, tag and stat; its colors
are its own team's; the main card is unaffected by a strip failure.

**Verify:** unit tests for second-team selection and the stat per mode;
Playwright at 375/1280 light/dark, a failing strip, one favorite only.

**Evidence:** none yet.

**Release follow-ups:** none.
