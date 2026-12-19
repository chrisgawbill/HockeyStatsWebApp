/**
 * The app's page paths (inside the hash router) in one place, so links, nav
 * items, back-button fallbacks and redirects never spell a path by hand.
 * API paths are not app routes and do not belong here.
 */
export const APP_PATHS = {
  home: '/',
  leagues: '/leagues',
  schedule: '/leagues/schedule',
  standings: '/leagues/standings',
  teamList: '/leagues/teams',
} as const;

/**
 * True when `path` is the nav destination `sectionPath` or a page inside it
 * (`/leagues/standings` is inside `/leagues`); Home matches only itself.
 */
export function isPathInSection(path: string, sectionPath: string): boolean {
  if (sectionPath === APP_PATHS.home) return path === APP_PATHS.home;
  return path === sectionPath || path.startsWith(`${sectionPath}/`);
}

/** One link in a pill row: the label shown and the page it opens. */
export interface PageLink {
  label: string;
  path: string;
}

/**
 * The pills at the top of the Leagues page and its sub-pages, in order:
 * Overview (the Leagues page itself, the way back from a sub-page), then
 * the sub-pages.
 */
export const LEAGUE_PAGE_LINKS: readonly PageLink[] = [
  { label: 'Overview', path: APP_PATHS.leagues },
  { label: 'Schedule', path: APP_PATHS.schedule },
  { label: 'Standings', path: APP_PATHS.standings },
  { label: 'Team list', path: APP_PATHS.teamList },
];

/**
 * Old page paths and where they live now (HOME-HUB-02; My Hockey became
 * home in HOME-HUB-04). Each old path redirects there, keeping its query,
 * so shared links keep working.
 */
export const LEGACY_PATH_REDIRECTS: Readonly<Record<string, string>> = {
  '/my-hockey': APP_PATHS.home,
  '/schedule': APP_PATHS.schedule,
  '/standings': APP_PATHS.standings,
  '/teamList': APP_PATHS.teamList,
};

/**
 * Where an address must redirect, or null to stay: an old page path goes to
 * its page under /leagues, and an unknown page under /leagues goes to
 * /leagues. Like the router, it ignores letter case and a trailing slash.
 */
export function getRedirectPath(pathname: string): string | null {
  const path = normalizePagePath(pathname);
  const legacyRedirect = Object.entries(LEGACY_PATH_REDIRECTS).find(
    ([oldPath]) => normalizePagePath(oldPath) === path,
  );
  if (legacyRedirect) return legacyRedirect[1];
  const isUnknownLeaguePage =
    path.startsWith(`${APP_PATHS.leagues}/`) &&
    !LEAGUE_PAGE_LINKS.some((link) => link.path === path);
  return isUnknownLeaguePage ? APP_PATHS.leagues : null;
}

/** A page path in lower case without a trailing slash, as the router compares paths. */
function normalizePagePath(pathname: string): string {
  const lowerCasePath = pathname.toLowerCase();
  return lowerCasePath.length > 1 && lowerCasePath.endsWith('/')
    ? lowerCasePath.slice(0, -1)
    : lowerCasePath;
}

/** Where a redirect sends the visitor: a path plus the query and hash it keeps. */
export interface RedirectTarget {
  pathname: string;
  search: string;
  hash: string;
}

/**
 * The redirect target for `to`, keeping the current address's query
 * (`?league=`, `?season=`, a schedule's `view` and `date`) and hash.
 */
export function buildRedirectTarget(
  to: string,
  current: { search: string; hash: string },
): RedirectTarget {
  return { pathname: to, search: current.search, hash: current.hash };
}
