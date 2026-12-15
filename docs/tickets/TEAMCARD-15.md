# TEAMCARD-15 — Favorite cards as an accordion

Delivery rules: [development workflow](../agent-development.md).

**Status:** ACTIVE

**Goal:** On home, a fan with two NHL favorites can switch which team's full
card is open by tapping the other team; the open one collapses into its slim
strip with an animation.

**Dependencies:** TEAMCARD-11 (second favorite strip). No API change.

**Read:** `react/src/features/my-hockey/components/FavoriteTeamCard.tsx`,
`CardCollapse.tsx`, `CollapsedTeamCard.tsx`, `FavoriteTeamCard.module.css`;
architecture, "my-hockey" `FavoriteTeamCard`.

**Product Owner checkpoint:** none open. Chris asked (2026-12-15, relayed
with his Allow) for the recommendations to be built and merged without
waiting; the choices below are recorded for his later review.

**Decisions:**

- 2026-12-15, Product Owner: the home cards behave as an accordion. The
  primary is first and expanded; tapping the second team expands it and
  collapses the primary with an animation, and the reverse. Exactly one card
  is expanded. There is no collapse button or chevron, and tapping the
  expanded card does nothing beyond its own links. Order stays primary first.
- Keep TEAMCARD-11's rule that the strip shows alone when the primary's season
  is over; that strip expands in place too.
- The collapsed strip is a button with `aria-expanded="false"`; it no longer
  links to the team page (the expanded card's links remain).

**Choices for Product Owner review (built as recommended, 2026-12-15):**

- The open team resets to the primary on every visit (not kept after a
  reload).
- Tapping the strip expands its card; the team page is reached from the
  expanded card's header link.

**Scope:**

- `FavoriteTeamSlot` per team ("Your team", "Your second team"), each holding
  the full card and the collapsed strip inside `CardCollapse`.
- `CardCollapse`: a `grid-template-rows` 0fr/1fr transition on the shared
  long motion duration and standard easing; no transition under reduced
  motion; the hidden part is `inert` and `aria-hidden`.
- On expanding by tap or keyboard, focus moves into the opened card.
- A slot showing neither its card nor its strip (off-season, failed strip)
  leaves no empty region.

**Exclusions:** No change to card content, modes, or the My Hockey page; no
persisted choice.

**Acceptance:**

- With two NHL favorites the primary is expanded and the second is a strip.
- Tapping the second expands it and collapses the primary into a strip in
  place, without navigating; tapping the primary reverses it.
- The expanded card has no collapse control; reload starts on the primary.
- Enter or Space on a collapsed strip expands it and focus lands in it.
- Reduced motion switches with no height transition.
- In the primary's off-season the second's strip shows alone and expands.
- No horizontal scroll at 375 and 1280, light and dark.

**Verify:** `qa/favorite-team-card.spec.mjs` "TEAMCARD-15 Verify:" tests and
the updated TEAMCARD-11 strip and off-season tests.

**Evidence:**

- Branch `feature/favorite-cards-accordion` from main c2db5e2d.
- Repo checks (`react/`): `pnpm tsc` PASS; `pnpm test` PASS (91 files, 547
  tests); `pnpm format:check` PASS; `pnpm build` PASS.
- Card spec in a local Playwright stand-in for Spotter (mock API, logos
  blocked): 91 of 92 PASS; the one failure is the TEAMCARD-10 Game 1
  countdown test, which fails the same way on main in that stand-in.
  TEAMCARD-11 and TEAMCARD-15 tests PASS three times in a row.
- Spotter: NOT RUN (Product Owner chose to skip; release follow-up).

**Release follow-ups:** Run the card spec in Spotter before release (owner:
Product Owner).
