import { useMemo } from 'react';
import { getTeamList, type ClubListEntry } from '@/lib/teamListData';
import {
  buildTeamScheme,
  findTeamBrandColors,
  type TeamScheme,
} from '@/lib/teamScheme';
import { useTheme } from '@/lib/ThemeContext';
import type { FavoriteTeam } from '@/features/after-action-reports/types/afterActionReport';

/** A favorite as its league's team list has it, with its card colors. */
export interface ListedCardTeam {
  listedTeam: ClubListEntry;
  scheme: TeamScheme;
}

/**
 * The favorite's entry in its own league's team list (AHL and NHL
 * tri-codes can match) and its colors in the current theme; null when the
 * list lacks the team or stores no colors for it.
 */
export function useListedCardTeam(team: FavoriteTeam): ListedCardTeam | null {
  const { theme } = useTheme();
  return useMemo(() => {
    const listedTeam = getTeamList(team.league).find(
      (listed) => listed.triCode === team.triCode,
    );
    const colors = listedTeam ? findTeamBrandColors(listedTeam) : null;
    if (!listedTeam || !colors) return null;
    return { listedTeam, scheme: buildTeamScheme(colors, theme) };
  }, [team.league, team.triCode, theme]);
}
