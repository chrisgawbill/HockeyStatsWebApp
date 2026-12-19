# diagnostics

**Owns:** the API health and cache-usage page, behind `DiagnosticsGate`.

**Routes:** `/diagnostics` (no share button there).

**Used by other code:** `DiagnosticsPage` (`app/App.tsx` route only).

**Uses:** no other feature; shared `lib/` and `components/`.

**Data:** `api/diagnosticsApi.ts` (`/health`, `/health/cache-usage`).
