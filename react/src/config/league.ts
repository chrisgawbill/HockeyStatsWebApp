import { getTeamList } from '@/config/teamListData';
import { APP_PATHS } from '@/config/appRoutes';

/** The leagues the site can show. NHL is the default everywhere. */
export type League = 'nhl' | 'ahl' | 'pwhl';

/** Each league's short name, as fans read it ("NHL"). */
export const LEAGUE_LABELS: Readonly<Record<League, string>> = {
  nhl: 'NHL',
  ahl: 'AHL',
  pwhl: 'PWHL',
};

const REMEMBERED_LEAGUE_KEY = 'hockeystats:league';

/** Returns the league a `?league=` value names, or null for anything else. */
export function parseLeague(value: string | null): League | null {
  return value === 'nhl' || value === 'ahl' || value === 'pwhl' ? value : null;
}

/** The league this device last chose; NHL when none was saved or storage fails. */
export function readRememberedLeague(): League {
  try {
    return (
      parseLeague(globalThis.localStorage?.getItem(REMEMBERED_LEAGUE_KEY)) ??
      'nhl'
    );
  } catch {
    return 'nhl';
  }
}

/** Saves the chosen league for the next visit, ignoring storage failures. */
export function rememberLeague(league: League): void {
  try {
    globalThis.localStorage?.setItem(REMEMBERED_LEAGUE_KEY, league);
  } catch {
    // The choice still holds for this visit.
  }
}

/**
 * The `league` query value an API call sends: none for the NHL, so NHL
 * requests stay exactly as they were before other leagues existed.
 */
export function getLeagueQueryValue(
  league: League,
): Exclude<League, 'nhl'> | undefined {
  return league === 'nhl' ? undefined : league;
}

/** Appends `?league=<league>` to a path for any non-NHL league; NHL paths stay as they were. */
export function withLeagueQuery(path: string, league: League): string {
  return league === 'nhl' ? path : `${path}?league=${league}`;
}

/** Pages with no non-NHL version: the matchup page, comparison, favorites and Rink Quest. */
const NHL_ONLY_PATHS = [
  '/matchup',
  '/compare',
  '/my-hockey',
  '/weekly-report',
  '/board-game',
];

/**
 * Where switching to `nextLeague` sends a visitor whose page has no twin in
 * that league, or null to stay on the page. Game ids never match across
 * leagues; a team page stays only when the other league has that tri-code.
 */
export function getLeagueSwitchPath(
  pathname: string,
  nextLeague: League,
): string | null {
  if (pathname.startsWith('/game/')) return APP_PATHS.schedule;
  if (pathname.startsWith('/team/')) {
    const triCode = pathname.slice('/team/'.length).toUpperCase();
    const hasTeam = getTeamList(nextLeague).some(
      (team) => team.triCode === triCode,
    );
    return hasTeam ? null : APP_PATHS.teamList;
  }
  if (
    nextLeague !== 'nhl' &&
    NHL_ONLY_PATHS.some((path) => pathname.startsWith(path))
  ) {
    return '/';
  }
  return null;
}
