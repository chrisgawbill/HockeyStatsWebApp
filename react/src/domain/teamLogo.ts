import type { League } from '@/config/league';
import { teamLogoUrl } from '@/config/assetUrls';
import { getTeamList } from '@/config/teamListData';
import type { Theme } from '@/lib/themeSchedule';

/**
 * Returns the team's logo: the NHL one drawn for the current theme's
 * background, or the club's single logo in any other league ('' for an unknown code).
 */
export function getTeamLogoUrl(
  triCode: string,
  theme: Theme,
  league: League = 'nhl',
): string {
  const scheme = theme === 'dark' ? 'dark' : 'light';
  if (league === 'nhl') {
    return teamLogoUrl(league, { triCode }, scheme);
  }
  const listedTeam = getTeamList(league).find(
    (team) => team.triCode === triCode,
  );
  return listedTeam ? teamLogoUrl(league, listedTeam, scheme) : '';
}
