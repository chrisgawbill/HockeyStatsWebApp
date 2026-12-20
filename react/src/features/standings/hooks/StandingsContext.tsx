import { createContext, ReactNode, useContext } from 'react';
import { useQuery } from '@tanstack/react-query';
import { standingsQueries } from '@/features/standings/api/standingsQueries';
import {
  EMPTY_STANDINGS_SLICES,
  StandingsSlices,
} from '@/features/standings/utils/standingsSlices';
import { useSeason } from '@/hooks/SeasonContext';
import { useLeague } from '@/hooks/LeagueContext';
import { League } from '@/config/league';
import { queryLoadState } from '@/lib/queryLoadState';

export interface StandingsData extends StandingsSlices {
  loadingStandingsData: boolean;
  errorStandingsData: string | null;
  refetchStandings: () => void;
}

const STANDINGS_ERROR_MESSAGE = "Couldn't load standings.";

/** The league a `StandingsLeagueScope` pins; null outside one. */
const StandingsLeagueContext = createContext<League | null>(null);

/**
 * Pins the standings its children read to one league (a favorite card's
 * own) instead of the selected one.
 */
function StandingsLeagueScope({
  league,
  children,
}: {
  league: League;
  children: ReactNode;
}) {
  return (
    <StandingsLeagueContext.Provider value={league}>
      {children}
    </StandingsLeagueContext.Provider>
  );
}

/**
 * Reads the selected season's standings for the pinned or selected league,
 * split by conference, by division and into the draft-lottery list. Query owns
 * the caching, retries and refresh (see `api/standingsQueries.ts`); a failed
 * load shows every list empty with the error, and Try again refetches.
 */
function useStandingsData(): StandingsData {
  const { season } = useSeason();
  const { league: selectedLeague } = useLeague();
  const pinnedLeague = useContext(StandingsLeagueContext);
  const standingsQuery = useQuery(
    standingsQueries.season(season, pinnedLeague ?? selectedLeague),
  );
  const { isLoading, hasLoadError } = queryLoadState(standingsQuery);
  const slices =
    hasLoadError || !standingsQuery.data
      ? EMPTY_STANDINGS_SLICES
      : standingsQuery.data;
  return {
    ...slices,
    loadingStandingsData: isLoading,
    errorStandingsData: hasLoadError ? STANDINGS_ERROR_MESSAGE : null,
    refetchStandings: () => {
      standingsQuery.refetch();
    },
  };
}

export { StandingsLeagueScope, useStandingsData };
