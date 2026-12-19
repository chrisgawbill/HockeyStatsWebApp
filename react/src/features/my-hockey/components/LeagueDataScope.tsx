import type { ReactNode } from 'react';
import type { League } from '@/config/league';
import { useLeague } from '@/hooks/LeagueContext';
import { useSeason } from '@/features/season/hooks/SeasonContext';
import { StandingsDataProvider } from '@/features/standings/hooks/StandingsContext';
import { ListOfGamesProvider } from '@/features/schedule/hooks/ScheduleContext';

export interface LeagueDataScopeProps {
  /** The league whose standings and schedule the children read. */
  league: League;
  children: ReactNode;
}

/**
 * Gives its children one league's standings and league schedule, for the
 * season they read, whatever league and season the Leagues page has
 * selected. When both match the app-wide ones (no `CurrentSeasonScope` in
 * between) the app-wide data already is that, so nothing more is fetched.
 */
export default function LeagueDataScope({
  league,
  children,
}: LeagueDataScopeProps) {
  const { league: selectedLeague } = useLeague();
  const { isScoped } = useSeason();
  if (league === selectedLeague && !isScoped) return children;
  return (
    <StandingsDataProvider league={league}>
      <ListOfGamesProvider league={league}>{children}</ListOfGamesProvider>
    </StandingsDataProvider>
  );
}
