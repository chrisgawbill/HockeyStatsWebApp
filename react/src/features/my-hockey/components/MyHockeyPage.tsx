import type { ReactNode } from 'react';
import PageHeader from '@/components/PageHeader';
import InvitePanel, { type InvitePanelProps } from '@/components/InvitePanel';
import LoadingState from '@/components/LoadingState';
import { APP_PATHS } from '@/config/appRoutes';
import { useAuth } from '@/lib/auth/AuthContext';
import { CurrentSeasonScope } from '@/hooks/SeasonContext';
import { useAfterActionReports } from '@/features/after-action-reports/hooks/AfterActionReportsContext';
import { useFavoriteTeams } from '@/features/favorite-teams/hooks/FavoriteTeamsContext';
import { useFavoritePlayers } from '@/features/favorite-players/hooks/FavoritePlayersContext';
import type { FavoritePlayer } from '@/domain/favoritePlayer';
import {
  FEED_LEAGUE,
  useFeedFavorites,
} from '@/features/my-hockey/hooks/useFeedFavorites';
import { useMyHockeyData } from '@/features/my-hockey/hooks/useMyHockeyData';
import { useMyHockeySlots } from '@/features/my-hockey/hooks/MyHockeySlots';
import { buildMyHockeyFeed } from '@/features/my-hockey/utils/feedSelection';
import {
  chooseHomeContent,
  type HomeContent,
} from '@/features/my-hockey/utils/homeContent';
import {
  HOME_LEAGUE_ORDER,
  listHomeLeagueCards,
} from '@/features/my-hockey/config/leagueCardConfig';
import type { MyHockeyFeed } from '@/features/my-hockey/types/myHockey';
import FeedSection from '@/features/my-hockey/components/FeedSection';
import UpNextRow from '@/features/my-hockey/components/UpNextRow';
import LastResultRow from '@/features/my-hockey/components/LastResultRow';
import FeedPlayerLines from '@/features/my-hockey/components/FeedPlayerLines';
import FavoriteTeamCard from '@/features/my-hockey/components/FavoriteTeamCard';
import TrimNotices from '@/features/my-hockey/components/TrimNotices';
import styles from '@/features/my-hockey/components/MyHockey.module.css';

/** Up next and Last results for the favorite teams, from the loaded feed. */
function GameSections({ feed, now }: { feed: MyHockeyFeed; now: Date }) {
  const { reports, markRead } = useAfterActionReports();
  const findReport = (gameId: number) =>
    reports.find((report) => report.gameId === gameId) ?? null;

  return (
    <div className={styles.sections}>
      <FeedSection
        title="Up next"
        className={styles.upNext}
        emptyText="No upcoming games."
      >
        {feed.upNext.map((item) => (
          <UpNextRow
            key={item.game.gameId}
            item={item}
            league={FEED_LEAGUE}
            now={now}
          />
        ))}
      </FeedSection>
      <FeedSection
        title="Last results"
        className={styles.lastResults}
        emptyText="No results yet this season."
      >
        {feed.lastResults.map((item) => (
          <LastResultRow
            key={item.game.gameId}
            item={item}
            league={FEED_LEAGUE}
            report={findReport(item.game.gameId)}
            onOpenReport={markRead}
          />
        ))}
      </FeedSection>
    </div>
  );
}

/** Home's invitations in place of favorites, by what home shows. */
const HOME_INVITES: Partial<Record<HomeContent, InvitePanelProps>> = {
  signedOut: {
    message: 'Sign in to pick favorites, and your favorites will show up here.',
    actionLabel: 'Go to Leagues',
    actionPath: APP_PATHS.leagues,
  },
  noFavorites: {
    message: 'Pick favorite teams and players, and they will show up here.',
    actionLabel: 'Go to Leagues',
    actionPath: APP_PATHS.leagues,
  },
};

/** What home shows under its title, from the session and every favorite. */
function useHomeContent(): HomeContent {
  const { isRestoring } = useAuth();
  const teamFavorites = useFavoriteTeams();
  const playerFavorites = useFavoritePlayers();
  return chooseHomeContent({
    isRestoring,
    isSignedIn: teamFavorites.isSignedIn,
    hasLoadedFavorites:
      teamFavorites.hasLoadedFavorites && playerFavorites.hasLoadedFavorites,
    favoriteCount:
      teamFavorites.favorites.length + playerFavorites.favorites.length,
  });
}

/**
 * The fan's favorites on home: any one-time trim notes, each switched-on
 * league's favorite team cards (NHL first), then Your players with their season and last game once
 * loaded, then the NHL teams' Up next and Last results.
 */
function HomeFavorites() {
  const { renderFavoritePlayersRow } = useMyHockeySlots();
  const { teams, players } = useFeedFavorites();
  const dataLoad = useMyHockeyData(
    teams.length > 0 || players.length > 0,
    teams.map((team) => team.triCode),
    players,
  );
  const feed =
    dataLoad.status === 'ready'
      ? buildMyHockeyFeed(teams, players, dataLoad.data, dataLoad.loadedAt)
      : null;
  const now = dataLoad.status === 'ready' ? new Date(dataLoad.loadedAt) : null;

  const renderPlayerLines = (player: FavoritePlayer) => {
    // The feed holds NHL players only; an AHL id can match an NHL one.
    const item =
      player.league === FEED_LEAGUE
        ? feed?.players.find(
            (entry) => entry.player.playerId === player.playerId,
          )
        : undefined;
    return item ? <FeedPlayerLines item={item} league={FEED_LEAGUE} /> : null;
  };

  let gameContent: ReactNode = null;
  if (teams.length > 0) {
    gameContent =
      feed && now ? (
        <GameSections feed={feed} now={now} />
      ) : (
        <LoadingState label="Loading games" />
      );
  }

  return (
    <>
      <TrimNotices leagueOrder={HOME_LEAGUE_ORDER} />
      <div className={styles.cards}>
        {listHomeLeagueCards().map((config) => (
          <FavoriteTeamCard key={config.league} config={config} />
        ))}
      </div>
      {renderFavoritePlayersRow?.({ renderCardFooter: renderPlayerLines })}
      {gameContent}
    </>
  );
}

/**
 * Home (`/`, HOME-HUB-04): the fan's favorites, starting with the cards,
 * always for the current season (no visible title or season picker; the
 * "My Hockey" heading is for screen readers). Signed out, or signed in with
 * no favorites, an invitation and a "Go to Leagues" button stand in for
 * them; nothing shows while a saved session or the favorites load. Signed
 * out it makes no private calls.
 */
export default function MyHockeyPage() {
  const content = useHomeContent();
  const invite = HOME_INVITES[content];

  return (
    <div className="ds-page-shell">
      <PageHeader />
      <main className={`${styles.page} ds-container`}>
        <h1 className="ds-visually-hidden">My Hockey</h1>
        <CurrentSeasonScope>
          {content === 'favorites' && <HomeFavorites />}
          {invite && <InvitePanel {...invite} />}
        </CurrentSeasonScope>
      </main>
    </div>
  );
}
