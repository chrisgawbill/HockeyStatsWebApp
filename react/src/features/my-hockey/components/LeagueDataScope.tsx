import type { ReactNode } from 'react';
import type { League } from '@/lib/league';
import { useLeague } from '@/lib/LeagueContext';
import { StandingsDataProvider } from '@/features/standings/hooks/StandingsContext';
import { ListOfGamesProvider } from '@/features/schedule/hooks/ScheduleContext';

export interface LeagueDataScopeProps {
  /** The league whose standings and schedule the children read. */
  league: League;
  children: ReactNode;
}

/**
 * Gives its children one league's standings and league schedule, whatever
 * league the Leagues page has selected. When that league is the selected
 * one the app-wide data already is that league's, so nothing more is
 * fetched.
 */
export default function LeagueDataScope({
  league,
  children,
}: LeagueDataScopeProps) {
  const { league: selectedLeague } = useLeague();
  if (league === selectedLeague) return children;
  return (
    <StandingsDataProvider league={league}>
      <ListOfGamesProvider league={league}>{children}</ListOfGamesProvider>
    </StandingsDataProvider>
  );
}
