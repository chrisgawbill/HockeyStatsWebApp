# 0002 — A mobile install banner, never on the first visit

**Date:** 2026-10-19, Product Owner.

**Decision:** Phones (≤576px) get a floating "Install Hockey Stats · Get
final-score alerts" card above the bottom nav, from the second browser session
or after opening a team or game page; dismissing it snoozes it for 30 days.

**Context:** Phone push needs the installed app on iOS; the banner offers the
install without interrupting a first visit.

**Ticket:** none (pull request #103).

**Where it shows:** [install-prompt README](../../react/src/features/install-prompt/README.md).
