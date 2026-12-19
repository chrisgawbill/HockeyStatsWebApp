import type { League } from '@/config/league';

/**
 * The one place logo and headshot addresses are built. Hosts come from
 * `VITE_` variables (listed in `react/.env.example`) with today's hosts as
 * defaults, so a host change or a new league is one edit here.
 */

/** The image hosts the app reads logos and headshots from. */
export interface AssetHosts {
  /** Serves NHL logos and headshots. */
  nhl: string;
  /** Serves the HockeyTech leagues' (AHL, PWHL) logos. */
  leagueStat: string;
}

/** Which background a logo is drawn for. */
export type LogoScheme = 'light' | 'dark';

/** What a league needs to know about a team to find its logo. */
export interface TeamLogoSource {
  triCode: string;
  /** The logo's file name on the HockeyTech host (`402_94.png`). */
  logoFile?: string;
}

/** What a league needs to know about a player to find their headshot. */
export interface PlayerHeadshotSource {
  playerId: number;
  seasonId: string;
  teamTriCode: string;
}

const DEFAULT_ASSET_HOSTS: AssetHosts = {
  nhl: 'https://assets.nhle.com',
  leagueStat: 'https://assets.leaguestat.com',
};

/** Drops a trailing slash so hosts join paths the same way however they were set. */
function trimTrailingSlash(host: string): string {
  return host.replace(/\/+$/, '');
}

/** Reads the asset hosts from Vite variables, falling back to today's hosts. */
export function readAssetHosts(env: Partial<ImportMetaEnv>): AssetHosts {
  return {
    nhl: trimTrailingSlash(env.VITE_NHL_ASSET_HOST || DEFAULT_ASSET_HOSTS.nhl),
    leagueStat: trimTrailingSlash(
      env.VITE_LEAGUESTAT_ASSET_HOST || DEFAULT_ASSET_HOSTS.leagueStat,
    ),
  };
}

/** Builds the logo, headshot and fallback-headshot addresses for the given hosts. */
export function createAssetUrls(hosts: AssetHosts) {
  const leagueStatLogoUrl = (league: League, team: TeamLogoSource) =>
    team.logoFile ? `${hosts.leagueStat}/${league}/logos/${team.logoFile}` : '';

  const logoUrlByLeague: Record<
    League,
    (team: TeamLogoSource, scheme: LogoScheme) => string
  > = {
    nhl: (team, scheme) =>
      `${hosts.nhl}/logos/nhl/svg/${team.triCode}_${scheme}.svg`,
    ahl: (team) => leagueStatLogoUrl('ahl', team),
    pwhl: (team) => leagueStatLogoUrl('pwhl', team),
  };

  const headshotUrlByLeague: Record<
    League,
    ((player: PlayerHeadshotSource) => string) | null
  > = {
    nhl: ({ playerId, seasonId, teamTriCode }) =>
      `${hosts.nhl}/mugs/nhl/${seasonId}/${teamTriCode}/${playerId}.png`,
    ahl: null,
    pwhl: null,
  };

  return {
    /** A team's logo for a background scheme ('' when the league has no file for it). */
    teamLogoUrl(
      league: League,
      team: TeamLogoSource,
      scheme: LogoScheme,
    ): string {
      return logoUrlByLeague[league](team, scheme);
    },
    /** A player's headshot in one season with one team ('' for a league without headshots). */
    playerHeadshotUrl(league: League, player: PlayerHeadshotSource): string {
      return headshotUrlByLeague[league]?.(player) ?? '';
    },
    /** The generic silhouette shown when a player's photo is missing. */
    defaultHeadshotUrl: `${hosts.nhl}/mugs/nhl/skater/default.png`,
  };
}

const assetUrls = createAssetUrls(readAssetHosts(import.meta.env));

export const { teamLogoUrl, playerHeadshotUrl, defaultHeadshotUrl } = assetUrls;
