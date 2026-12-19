# 0004 — Up to 3 favorite teams per league

**Date:** 2026-12-16, Product Owner (HOME-HUB-01 decisions 11, 15, 17).

**Decision:** A hard limit of 3 favorite teams per league. Over-limit accounts
are trimmed, keeping the primary, then by tier, then earliest added; the fan
sees a one-time note on home ("You can follow 3 teams per league; we kept …")
and can swap teams from the star menu.

**Context:** The home team cards show one card per league with its favorites
as an accordion; an open-ended list did not fit.

**Ticket:** [HOME-HUB-05](../tickets/HOME-HUB-05.md).

**Where it shows:** [my-hockey README](../../react/src/features/my-hockey/README.md),
[favorite-teams README](../../react/src/features/favorite-teams/README.md#favorite-team-limit-home-hub-05).
