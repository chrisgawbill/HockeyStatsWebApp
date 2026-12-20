import {
  keepPreviousData,
  queryOptions,
  QueryClient,
} from '@tanstack/react-query';
import { localTeamList } from '@/config/teamListData';
import type { FavoritePlayer } from '@/domain/favoritePlayer';
import {
  fetchGameBoxscore,
  fetchGoalieSeasonTotals,
  fetchSkaterSeasonTotals,
  fetchTeamGames,
} from '@/features/my-hockey/api/myHockeyApi';
import { fetchPlayoffOdds } from '@/features/my-hockey/api/playoffOddsApi';
import { fetchTeamProspects } from '@/features/my-hockey/api/prospectsApi';
import { fetchYoungCoreSource } from '@/features/my-hockey/api/youngCoreApi';
import { fetchYoungCoreRecent } from '@/features/my-hockey/api/youngCoreRecentApi';
import {
  applyBoxscores,
  listGamesToRecheck,
  selectLatestPlayedGame,
} from '@/features/my-hockey/utils/feedSelection';
import type {
  FeedBoxscore,
  FeedGame,
  MyHockeyData,
  SeasonTotals,
} from '@/features/my-hockey/types/myHockey';

/** The feed's background refresh while the tab is visible, like the inbox. */
const FEED_POLL_INTERVAL_MS = 5 * 60 * 1000;

/** The players whose season lines and last games the feed shows. */
export type FeedPlayerRef = Pick<
  FavoritePlayer,
  'playerId' | 'teamTriCode' | 'position'
>;

/** The feed's data with the time it was loaded, the "now" its sections use. */
export interface LoadedMyHockeyData {
  data: MyHockeyData;
  loadedAt: number;
}

/** One player's part of the feed key: every field the feed reads. */
function describeFeedPlayer(player: FeedPlayerRef): string {
  return `${player.playerId}:${player.teamTriCode}:${player.position}`;
}

/** Query keys for My Hockey; components never build these. */
export const myHockeyKeys = {
  all: ['myHockey'] as const,
  teamGames: (triCode: string) =>
    [...myHockeyKeys.all, 'teamGames', triCode] as const,
  boxscore: (gameId: number) =>
    [...myHockeyKeys.all, 'boxscore', gameId] as const,
  skaterTotals: (teamId: number) =>
    [...myHockeyKeys.all, 'skaterTotals', teamId] as const,
  goalieTotals: (teamId: number) =>
    [...myHockeyKeys.all, 'goalieTotals', teamId] as const,
  /** Order-free, so a new array of the same favorites reads the same key. */
  feed: (teamTriCodes: string[], players: FeedPlayerRef[]) =>
    [
      ...myHockeyKeys.all,
      'feed',
      [...teamTriCodes].sort(),
      players.map(describeFeedPlayer).sort(),
    ] as const,
  playoffOdds: () => [...myHockeyKeys.all, 'playoffOdds'] as const,
  prospects: (triCode: string) =>
    [...myHockeyKeys.all, 'prospects', triCode] as const,
  youngCore: (triCode: string, teamId: number, season: string) =>
    [...myHockeyKeys.all, 'youngCore', triCode, teamId, season] as const,
  youngCoreRecent: (triCode: string, season: string) =>
    [...myHockeyKeys.all, 'youngCoreRecent', triCode, season] as const,
};

/** The season before `seasonId`, e.g. "20252026" for "20262027". */
function getPreviousSeasonId(seasonId: string): string {
  const startYear = Number(seasonId.slice(0, 4)) - 1;
  return `${startYear}${startYear + 1}`;
}

/** Loads each team's schedule; a failed one leaves only that team out. */
async function loadGamesByTeam(
  client: QueryClient,
  triCodes: string[],
): Promise<Map<string, FeedGame[]>> {
  const schedules = await Promise.allSettled(
    triCodes.map((triCode) =>
      client.fetchQuery(myHockeyQueries.teamGames(triCode)),
    ),
  );
  const gamesByTeam = new Map<string, FeedGame[]>();
  schedules.forEach((schedule, index) => {
    if (schedule.status === 'fulfilled') {
      gamesByTeam.set(triCodes[index], schedule.value);
    } else {
      console.error(
        `Failed to load the ${triCodes[index]} schedule:`,
        schedule.reason,
      );
    }
  });
  return gamesByTeam;
}

/** Loads box scores, skipping ones already loaded and any that fail. */
async function loadBoxscores(
  client: QueryClient,
  gameIds: number[],
  boxscoresByGameId: Map<number, FeedBoxscore>,
): Promise<void> {
  const missingGameIds = [...new Set(gameIds)].filter(
    (gameId) => !boxscoresByGameId.has(gameId),
  );
  const boxscores = await Promise.allSettled(
    missingGameIds.map((gameId) =>
      client.fetchQuery(myHockeyQueries.boxscore(gameId)),
    ),
  );
  boxscores.forEach((boxscore, index) => {
    if (boxscore.status === 'fulfilled') {
      boxscoresByGameId.set(missingGameIds[index], boxscore.value);
    } else {
      console.error('Failed to load a box score:', boxscore.reason);
    }
  });
}

/** Loads current-season totals for the players' teams (skaters and/or goalies). */
async function loadSeasonTotals(
  client: QueryClient,
  players: FeedPlayerRef[],
): Promise<Map<number, SeasonTotals>> {
  const requests: Promise<Map<number, SeasonTotals>>[] = [];
  const triCodes = new Set(players.map((player) => player.teamTriCode));
  for (const triCode of triCodes) {
    const teamId = localTeamList.find((team) => team.triCode === triCode)?.id;
    if (!teamId) continue;
    const teamPlayers = players.filter(
      (player) => player.teamTriCode === triCode,
    );
    if (teamPlayers.some((player) => player.position !== 'G')) {
      requests.push(client.fetchQuery(myHockeyQueries.skaterTotals(teamId)));
    }
    if (teamPlayers.some((player) => player.position === 'G')) {
      requests.push(client.fetchQuery(myHockeyQueries.goalieTotals(teamId)));
    }
  }
  const totalsByTeam = await Promise.allSettled(requests);
  const seasonTotalsByPlayerId = new Map<number, SeasonTotals>();
  for (const teamTotals of totalsByTeam) {
    if (teamTotals.status === 'rejected') {
      console.error('Failed to load season totals:', teamTotals.reason);
      continue;
    }
    for (const [playerId, totals] of teamTotals.value) {
      seasonTotalsByPlayerId.set(playerId, totals);
    }
  }
  return seasonTotalsByPlayerId;
}

/**
 * Fetches everything the feed shows: one schedule per team, box scores for
 * games the cached schedule may have wrong and for the players' latest games,
 * and the players' season totals. Each read goes through its own key, so the
 * cards and the feed share a request made within the stale time.
 */
async function loadMyHockeyData(
  client: QueryClient,
  teamTriCodes: string[],
  players: FeedPlayerRef[],
): Promise<LoadedMyHockeyData> {
  const playerTeamTriCodes = players
    .map((player) => player.teamTriCode)
    .filter((triCode): triCode is string => Boolean(triCode));
  const now = Date.now();
  const [gamesByTeam, seasonTotalsByPlayerId] = await Promise.all([
    loadGamesByTeam(client, [
      ...new Set([...teamTriCodes, ...playerTeamTriCodes]),
    ]),
    loadSeasonTotals(client, players),
  ]);

  const boxscoresByGameId = new Map<number, FeedBoxscore>();
  await loadBoxscores(
    client,
    [...gamesByTeam.values()].flatMap((games) =>
      listGamesToRecheck(games, now).map((game) => game.gameId),
    ),
    boxscoresByGameId,
  );
  const latestPlayedGameIds = [...new Set(playerTeamTriCodes)]
    .map((triCode) => gamesByTeam.get(triCode))
    .map((games) =>
      games
        ? selectLatestPlayedGame(applyBoxscores(games, boxscoresByGameId), now)
        : null,
    )
    .filter((game): game is FeedGame => game !== null)
    .map((game) => game.gameId);
  await loadBoxscores(client, latestPlayedGameIds, boxscoresByGameId);

  return {
    data: { gamesByTeam, boxscoresByGameId, seasonTotalsByPlayerId },
    loadedAt: Date.now(),
  };
}

/** Query options for My Hockey, read by hooks through `useQuery`. */
export const myHockeyQueries = {
  /** One team's current-season games, shared by the feed and the team cards. */
  teamGames: (triCode: string) =>
    queryOptions({
      queryKey: myHockeyKeys.teamGames(triCode),
      queryFn: () => fetchTeamGames(triCode),
    }),

  /** A game's box score as the feed reads it. */
  boxscore: (gameId: number) =>
    queryOptions({
      queryKey: myHockeyKeys.boxscore(gameId),
      queryFn: () => fetchGameBoxscore(gameId),
    }),

  /** One team's current-season skater totals, by player id. */
  skaterTotals: (teamId: number) =>
    queryOptions({
      queryKey: myHockeyKeys.skaterTotals(teamId),
      queryFn: () => fetchSkaterSeasonTotals(teamId),
    }),

  /** One team's current-season goalie totals, by player id. */
  goalieTotals: (teamId: number) =>
    queryOptions({
      queryKey: myHockeyKeys.goalieTotals(teamId),
      queryFn: () => fetchGoalieSeasonTotals(teamId),
    }),

  /**
   * Everything the feed shows for these favorites, read through the keys
   * above. Polls every 5 minutes while the tab is visible, the feed's own
   * cadence (an inbox, not a live game). A changed favorite keeps the last
   * feed on screen while the new one loads.
   */
  feed: (teamTriCodes: string[], players: FeedPlayerRef[]) =>
    queryOptions({
      queryKey: myHockeyKeys.feed(teamTriCodes, players),
      queryFn: ({ client }) => loadMyHockeyData(client, teamTriCodes, players),
      refetchInterval: FEED_POLL_INTERVAL_MS,
      placeholderData: keepPreviousData,
    }),

  /** The latest simulated playoff odds. */
  playoffOdds: () =>
    queryOptions({
      queryKey: myHockeyKeys.playoffOdds(),
      queryFn: fetchPlayoffOdds,
    }),

  /** An NHL team's prospects. */
  prospects: (triCode: string) =>
    queryOptions({
      queryKey: myHockeyKeys.prospects(triCode),
      queryFn: () => fetchTeamProspects(triCode),
    }),

  /** The young core's roster with this and last season's lines. */
  youngCore: (triCode: string, teamId: number, season: string) =>
    queryOptions({
      queryKey: myHockeyKeys.youngCore(triCode, teamId, season),
      queryFn: () =>
        fetchYoungCoreSource({
          triCode,
          teamId,
          season,
          lastSeason: getPreviousSeasonId(season),
        }),
    }),

  /** The young core's last-10 totals, by player id. */
  youngCoreRecent: (triCode: string, season: string) =>
    queryOptions({
      queryKey: myHockeyKeys.youngCoreRecent(triCode, season),
      queryFn: () => fetchYoungCoreRecent(triCode, season),
    }),
};
