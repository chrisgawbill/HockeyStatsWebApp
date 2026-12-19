# install-prompt

**Owns:** the mobile install banner and its eligibility rules.

**Routes:** none; `InstallBanner` is mounted by `app/` on every page.

**Used by other code:** `InstallBanner` (`app/`).

**Uses:** shared `lib/installPrompt.ts`, `lib/displayMode.ts`.

**Data:** none; state lives in `localStorage`.

**Decisions:** [0002 — A mobile install banner](../../../../docs/decisions/0002-install-banner.md).

## Behavior notes

### Install banner

`features/install-prompt` shows a mobile-only (≤576px) floating card above the bottom nav: "Install Hockey Stats · Get final-score alerts". Chromium gets **Install** (the `beforeinstallprompt` event captured early by `lib/installPrompt.ts`, imported from `app/index.tsx`); iOS gets **How?** → Share → Add to Home Screen steps. Never on the first visit: eligible from the second browser session or after opening a `/team/:id` or `/game/:id` page. ✕ / dismissed native prompt / "Got it" snooze 30 days; never shown when standalone or after `appinstalled`. State lives in `localStorage` `installPrompt.*` keys; while visible it sets `body[data-install-banner]` so `PageHeader.module.css` lifts (or, for the iOS steps card, hides) the search FAB. iOS/standalone detection is shared in `lib/displayMode.ts`.
