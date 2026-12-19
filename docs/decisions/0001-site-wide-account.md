# 0001 — Sign-in is optional and site-wide, with Google and Discord

**Date:** 2026-10-18, Product Owner (Google sign-in); 2026-10-22, Product Owner
(Discord added beside Google; Microsoft and emailed codes dropped; no Apple).

**Decision:** Sign-in is optional and shared by every page. Google and Discord
are the providers; each is hidden until its client id is configured.

**Context:** Favorite teams, After Action Reports and the Rink Quest streak
backup need an account; the app stays usable signed out.

**Ticket:** [API-AUTH-02](../tickets/API-AUTH-02.md),
[SIGNIN-01](../tickets/SIGNIN-01.md); first shipped in pull request #96.

**Where it shows:** [app README, Site-wide account](../../react/src/app/README.md#site-wide-account).
