# diagnostics

**Owns:** the API health and cache-usage page, behind `DiagnosticsGate`.

**Routes:** `/diagnostics` (no share button there).

**Used by other code:** `DiagnosticsPage` (`app/App.tsx` route only).

**Uses:** no other feature; shared `lib/` and `components/`.

**Data:** `api/diagnosticsApi.ts` (`/health`, `/health/cache-usage`) and
`api/diagnosticsQueries.ts` (TanStack Query, ARCH-09:
`diagnosticsQueries.report(passphrase)`, both reports keyed by the
passphrase). The reports are a snapshot: fetched on unlock and on Refresh
(`refetch`) only, never on focus, reconnect or a stats change. A 401 fails at
once with no retry. `hooks/useDiagnostics` keeps the passphrase in
sessionStorage once it loads, forgets it when a load fails, and drops the
cached reports on Lock.
