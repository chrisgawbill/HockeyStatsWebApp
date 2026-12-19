import type { League } from '@/config/league';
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
  if (league !== 'nhl') {
    return (
      getTeamList(league).find((team) => team.triCode === triCode)?.logo ?? ''
    );
  }
  const logoVariant = theme === 'dark' ? 'dark' : 'light';
  return `https://assets.nhle.com/logos/nhl/svg/${triCode}_${logoVariant}.svg`;
}
