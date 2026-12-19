# 0007 — Features read other features' data contexts only as named exceptions

**Date:** 2026-12-19, Product Owner.

**Decision:** A feature imports only itself and shared code, and the import
rules are errors. The kept exceptions are named one file at a time in
`react/eslint.config.js`: a feature may read another feature's data context
file (the `useX` hook and its provider), and the schedule reads game-detail's
live score module for live games. Everything else moved to shared code or is
passed in from `app/` as a slot.

**Context:** The front end architecture review (gap 1, option A, ESLint zones)
left 111 cross-feature imports as warnings with a baseline; ARCH-07 resolved
them and removed the baseline.

**Ticket:** [ARCH-07](../tickets/ARCH-07.md).

**Where it shows:** [Import rules](../architecture.md#import-rules) and
[named exceptions](../architecture.md#named-exceptions).
