import { MouseEvent } from 'react';
import { ScheduledGame } from '@/features/schedule/types/scheduledGame';
import { useTheme } from '@/hooks/ThemeContext';
import { formatLocalTime } from '@/lib/dateFormat';
import { isInProgressGameState } from '@/domain/gameStatus';
import {
  hasScore,
  getGameStatusLabel,
} from '@/features/schedule/utils/gameStatusHelper';
import styles from '@/features/schedule/components/SchedulePage.module.css';
import sharedStyles from '@/styles/shared.module.css';
import { joinClassNames } from '@/lib/joinClassNames';

/**
 * Returns the logo URL variant for the active theme. NHL logo URLs are stored as
 * `_light.svg`; dark mode uses the matching `_dark.svg` asset.
 */
function themedLogoUrl(logoUrl: string, theme: string): string {
  const logoSuffix = theme === 'dark' ? 'dark' : 'light';
  return logoUrl.replace('_light.svg', `_${logoSuffix}.svg`);
}

type ScheduleCardProps = {
  game: ScheduledGame;
  goToGameDetails: (game: ScheduledGame) => void;
};

/**
 * Opens the NHL ticket URL in a new tab without also opening the game the
 * card links to. The caller supplies the already-vetted ticket URL from the
 * ScheduledGame model.
 */
function openTickets(event: MouseEvent, ticketLink: string) {
  event.stopPropagation();
  window.open(ticketLink, '_blank');
}

/** The game's broadcasters, e.g. "ESPN (US), SN (CA)". */
function formatBroadcasts(game: ScheduledGame): string {
  return game.broadcasts
    .map(
      (broadcast) =>
        `${broadcast.broadcasterName} (${broadcast.broadcastCountry})`,
    )
    .join(', ');
}

/**
 * The tall, full-width game card used in the schedule's day view. Shows the
 * matchup, score or start time, playoff badge, venue, tickets, and broadcasts;
 * the card opens the game (its matchup preview before puck drop).
 */
function ScheduleCard({ game, goToGameDetails }: ScheduleCardProps) {
  const { theme } = useTheme();
  const homeLogo = themedLogoUrl(game.homeLogo, theme);
  const awayLogo = themedLogoUrl(game.awayLogo, theme);
  const statusLabel = getGameStatusLabel(game);
  return (
    <div
      key={game.gameId}
      className={joinClassNames(
        sharedStyles.surfaceElevated,
        styles['game-card'],
        sharedStyles.surfaceInteractive,
        styles['game-card--clickable'],
      )}
      onClick={() => goToGameDetails(game)}
    >
      {/* The card's one keyboard stop; it covers the card so a tap anywhere
          opens the game, while Tickets sits above it as its own button. */}
      <button
        type="button"
        className={styles['game-card__open']}
        aria-label={`View details for ${game.awayTeam} at ${game.homeTeam}`}
      />
      <div key={game.gameId} className={styles['game-row']}>
        <div className={styles['team-info']}>
          <img src={homeLogo} alt="home_logo" />
          <h2>{game.homeTeam}</h2>
        </div>
        <div className={styles['vs']}>
          {hasScore(game) ? (
            <>
              <p className={styles['game-final-score']}>
                {game.homeScore} – {game.awayScore}
              </p>
            </>
          ) : (
            <>
              <h2>VS</h2>
              <p className={styles['game-time']}>
                {formatLocalTime(game.gameTime)}
              </p>
            </>
          )}
          <div className={styles['game-meta-chips']}>
            {game.isPreseason && (
              <span className={styles['game-preseason-badge']}>Preseason</span>
            )}
            {game.isPlayoff && (
              <span className={styles['game-playoff-badge']}>
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  height="16px"
                  viewBox="0 -960 960 960"
                  width="16px"
                  fill="currentColor"
                  aria-hidden="true"
                >
                  <path d="M280-120v-80h160v-124q-49-11-87.5-41.5T296-442q-75-9-125.5-65.5T120-640v-40q0-33 23.5-56.5T200-760h80v-80h400v80h80q33 0 56.5 23.5T840-680v40q0 76-50.5 132.5T664-442q-18 46-56.5 76.5T520-324v124h160v80H280Zm0-408v-152h-80v40q0 38 22 68.5t58 43.5Zm285 93q35-35 35-85v-240H360v240q0 50 35 85t85 35q50 0 85-35Zm115-93q36-13 58-43.5t22-68.5v-40h-80v152Zm-200-52Z" />
                </svg>
                <span>
                  {game.playoffRound != null
                    ? `R${game.playoffRound}`
                    : 'Playoffs'}
                  {game.seriesWins != null
                    ? ` · ${game.seriesWins}`
                    : game.playoffRound != null
                      ? ' · Playoffs'
                      : ''}
                </span>
              </span>
            )}
            {game.liveClock && (
              <span className={styles['game-clock-chip']}>
                {game.liveClock}
              </span>
            )}
            {statusLabel && (
              <span
                className={joinClassNames(
                  styles['game-period-chip'],
                  (game.periodType === 'OT' || game.periodType === 'SO') &&
                    styles['overtime'],
                  isInProgressGameState(game.gameState) && styles['live'],
                )}
              >
                {statusLabel}
              </span>
            )}
          </div>
        </div>
        <div className={styles['team-info']}>
          <h2>{game.awayTeam}</h2>
          <img src={awayLogo} alt="away_logo" />
        </div>
      </div>
      <div className={styles['game-details']}>
        <div>
          <p>Venue: {game.venue}</p>
        </div>
        <div className={styles['game-details__tickets']}>
          {game.ticketLink !== '' && (
            <button
              type="button"
              className={`ds-button ${styles['game-tickets']}`}
              onClick={(event) => openTickets(event, game.ticketLink)}
            >
              Tickets
            </button>
          )}
        </div>
        <div>
          {game.broadcasts.length > 0 && (
            <p>Broadcasts: {formatBroadcasts(game)}</p>
          )}
        </div>
      </div>
    </div>
  );
}
export default ScheduleCard;
