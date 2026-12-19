import {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useMemo,
  useState,
} from 'react';
import { useQueries, useQuery } from '@tanstack/react-query';
import { ScheduledGame } from '@/domain/scheduledGame';
import { scheduleQueries } from '@/features/schedule/api/scheduleQueries';
import {
  collectLiveGameUpdates,
  mergeLiveGameUpdates,
  planScoreRefreshes,
} from '@/features/schedule/utils/liveGameScores';
import { useSeason } from '@/hooks/SeasonContext';
import { useLeague } from '@/hooks/LeagueContext';
import { League } from '@/config/league';

interface ListOfGamesData {
  listOfGamesData: ScheduledGame[];
  loadingListOfGamesData: boolean;
  errorListOfGamesData: string | null;
  selectedDateGames: ScheduledGame[];
  fetchGamesByDate: (date: Date) => Promise<void>;
  refetchGames: () => void;
}

const ListOfGamesContext = createContext<ListOfGamesData | null>(null);

/** The games of the day last chosen, tagged with the season and league. */
interface SelectedDay {
  scheduleScope: string;
  games: ScheduledGame[];
}

const SCHEDULE_ERROR_MESSAGE = "Couldn't load the schedule.";
const NO_GAMES: ScheduledGame[] = [];

/**
 * Reads one season's games through Query and keeps every game's score fresh:
 * in-progress games poll their boxscore while live, and past games missing a
 * score or a final state fetch theirs once. Returns the merged list and the
 * season query for its load state and refetch.
 */
function useSeasonGames(seasonId: string, league: League) {
  const seasonQuery = useQuery(scheduleQueries.season(seasonId, league));
  const seasonGames = seasonQuery.data ?? NO_GAMES;
  const { liveGameIds, pastGameIds } = useMemo(
    () => planScoreRefreshes(seasonGames),
    [seasonGames],
  );
  const liveGameUpdates = useQueries({
    queries: [
      ...liveGameIds.map((gameId) =>
        scheduleQueries.liveGameScore(gameId, league),
      ),
      ...pastGameIds.map((gameId) =>
        scheduleQueries.pastGameScore(gameId, league),
      ),
    ],
    combine: collectLiveGameUpdates,
  });
  const games = useMemo(
    () => mergeLiveGameUpdates(seasonGames, liveGameUpdates),
    [seasonGames, liveGameUpdates],
  );
  return { games, seasonQuery };
}

/** Compares two Date objects by local calendar day only, ignoring their time. */
function isSameDate(date1: Date, date2: Date) {
  return (
    date1.getFullYear() === date2.getFullYear() &&
    date1.getMonth() === date2.getMonth() &&
    date1.getDate() === date2.getDate()
  );
}

/**
 * Shares the selected season's full schedule. Every schedule view
 * (day/week/month) is a client-side projection of this one array; Query owns
 * the caching, retries, refresh on focus and live polling (see
 * `api/scheduleQueries.ts`). Also exposes the games for a chosen day and a
 * setter to change that day. `league` pins it to one league (a favorite
 * card's own) instead of the selected one.
 */
function ListOfGamesProvider({
  league: pinnedLeague,
  children,
}: {
  league?: League;
  children: ReactNode;
}) {
  const { season } = useSeason();
  const { league: selectedLeague } = useLeague();
  const league = pinnedLeague ?? selectedLeague;
  // The chosen day's games belong to one season and league, so a change of
  // either shows none until the day is picked again.
  const scheduleScope = `${league}:${season}`;
  const [selectedDay, setSelectedDay] = useState<SelectedDay>({
    scheduleScope,
    games: NO_GAMES,
  });
  const selectedDateGames =
    selectedDay.scheduleScope === scheduleScope ? selectedDay.games : NO_GAMES;
  const { games, seasonQuery } = useSeasonGames(season, league);
  const { isPending: loadingListOfGamesData, refetch } = seasonQuery;
  // Only a load with nothing to show is an error; a failed background
  // refresh keeps the games on screen.
  const hasLoadError = seasonQuery.isLoadingError;
  const listOfGamesData = hasLoadError ? NO_GAMES : games;

  /**
   * Re-runs the season fetch (the "Try again" action), clearing the chosen
   * day's games until the schedule is back.
   */
  const refetchGames = useCallback(() => {
    setSelectedDay({ scheduleScope, games: NO_GAMES });
    refetch();
  }, [refetch, scheduleScope]);

  /**
   * Filters the loaded season schedule to one local calendar day and stores it
   * for the day view. It returns no data directly; consumers read
   * `selectedDateGames` from context after this runs.
   */
  const fetchGamesByDate = useCallback(
    async (date: Date) => {
      if (!loadingListOfGamesData) {
        setSelectedDay({
          scheduleScope,
          games: listOfGamesData.filter((game) => isSameDate(game.date, date)),
        });
      }
    },
    [listOfGamesData, loadingListOfGamesData, scheduleScope],
  );

  return (
    <ListOfGamesContext.Provider
      value={{
        listOfGamesData,
        loadingListOfGamesData,
        errorListOfGamesData: hasLoadError ? SCHEDULE_ERROR_MESSAGE : null,
        selectedDateGames,
        fetchGamesByDate,
        refetchGames,
      }}
    >
      {children}
    </ListOfGamesContext.Provider>
  );
}

/** Reads the season schedule; throws outside the schedule provider. */
function useListOfGames(): ListOfGamesData {
  const context = useContext(ListOfGamesContext);
  if (!context)
    throw new Error('useListOfGames must be used within ListOfGamesProvider');
  return context;
}
export { ListOfGamesProvider, useListOfGames };
