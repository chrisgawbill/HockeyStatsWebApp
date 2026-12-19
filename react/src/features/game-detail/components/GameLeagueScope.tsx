import { ReactNode } from 'react';
import { useLocation } from 'react-router-dom';
import { readGameLeague } from '@/domain/gamePath';
import { LeagueScope } from '@/hooks/LeagueContext';

/**
 * Shows the game page in the league its link names (`?gameLeague=`), so a
 * game opened from home or a report loads its own league whichever league the
 * visitor last picked on the Leagues page. A link that names none keeps the
 * app's league.
 */
export default function GameLeagueScope({ children }: { children: ReactNode }) {
  const { search } = useLocation();
  const gameLeague = readGameLeague(search);
  if (!gameLeague) return <>{children}</>;
  return <LeagueScope league={gameLeague}>{children}</LeagueScope>;
}
