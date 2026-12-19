/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Host serving NHL logos and headshots (default in `config/assetUrls`). */
  readonly VITE_NHL_ASSET_HOST?: string;
  /** Host serving AHL and PWHL logos (default in `config/assetUrls`). */
  readonly VITE_LEAGUESTAT_ASSET_HOST?: string;
}
