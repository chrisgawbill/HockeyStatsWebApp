import { useMemo } from 'react';
import type { League } from '@/config/league';
import { getTeamList, type ClubListEntry } from '@/config/teamListData';
import { buildTeamScheme, type TeamScheme } from '@/domain/teamScheme';
import { useTheme } from '@/hooks/ThemeContext';

/** A favorite team as its card draws it: its club entry and colors. */
export interface CardTeamColors {
  listedTeam: ClubListEntry;
  scheme: TeamScheme;
}

/**
 * The team's entry in its league's team list and its card colors for the
 * current theme; null when the league's list has no such team or no colors
 * for it (the card then shows nothing).
 */
export function useCardTeamColors(
  league: League,
  triCode: string,
): CardTeamColors | null {
  const { theme } = useTheme();
  return useMemo(() => {
    const listedTeam = getTeamList(league).find(
      (listed) => listed.triCode === triCode,
    );
    if (!listedTeam?.primary) return null;
    return {
      listedTeam,
      scheme: buildTeamScheme(
        { primary: listedTeam.primary, secondary: listedTeam.secondary },
        theme,
      ),
    };
  }, [league, triCode, theme]);
}
