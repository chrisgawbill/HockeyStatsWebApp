# board-game

**Owns:** Rink Quest, a self-contained board game. Rules and design:
[board game design](../../../../docs/board-game-design.md).

**Routes:** `/board-game`.

**Used by other code:** `BoardGamePage` (`app/App.tsx` route only).

**Uses:** no other feature; shared `components/PageHeader`, and `lib/auth` and `components/SignInDialog` for
the optional streak sign-in.

**Data:** none, except `api/streakSync.ts` (optional signed-in streak backup).

## Behavior notes

### Board game exception

`features/board-game` (Rink Quest, see `docs/board-game-design.md`) is a self-contained game with no cross-feature imports. It additionally uses `engine/` (pure rules, no React), `ai/` (pure CPU policy), and `data/` (constant tables). Import direction: `components → hooks → ai → engine → data → types`. Its randomness is seeded via `engine/rng.ts`; state changes only through `gameReducer`. One narrow carve-out: `features/board-game/api/streakSync.ts` (driven by `hooks/useStreakSignInSync.ts` and `useBoardGame`) may call the network, for the optional Google sign-in streak backup/sync only, and only for a user who has signed in. `engine/`, `ai/`, `data/`, and the rest of `hooks/`/`components/` still make zero network calls.
