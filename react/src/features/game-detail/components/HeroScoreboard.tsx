import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  BoxscoreTeam,
  GameDetailBoxscore,
  GameDetailStatus,
} from '@/features/game-detail/types/gameDetail';
import {
  formatGameDate,
  getLiveClockLabel,
  getLocalPuckDropTime,
  getStateLabel,
} from '@/features/game-detail/utils/gameDetailHelper';
import { useTheme } from '@/hooks/ThemeContext';
import { useSeason } from '@/features/season/hooks/SeasonContext';
import { getTeamPrimaryColor } from '@/domain/teamColor';
import { useLeague } from '@/hooks/LeagueContext';
import styles from '@/features/game-detail/components/GameDetailPage.module.css';
import { joinClassNames } from '@/lib/joinClassNames';
import { APP_PATHS } from '@/config/appRoutes';

interface Props {
  boxscore: GameDetailBoxscore;
  status: GameDetailStatus;
}

/** One side of the scoreboard: logo and abbreviation linking to the team page, then the score. */
function ScoreboardTeam({
  team,
  logo,
  showScore,
}: {
  team: BoxscoreTeam;
  logo: string;
  showScore: boolean;
}) {
  return (
    <div className={styles['game-detail-team']}>
      <Link
        to={`/team/${team.abbrev}`}
        className={`${styles['game-detail-team__link']} ds-focus-outline`}
      >
        <img className={styles['game-detail-team__logo']} src={logo} alt="" />
        <span className={styles['game-detail-team__abbrev']}>
          {team.abbrev}
        </span>
      </Link>
      {showScore && (
        <span className={styles['game-detail-team__score']}>{team.score}</span>
      )}
    </div>
  );
}

/** Top-of-page scoreboard: team logos, score, period or puck-drop time, and a status chip. */
export default function HeroScoreboard({ boxscore, status }: Props) {
  const { theme } = useTheme();
  const location = useLocation();
  const { season } = useSeason();

  const awayLogo =
    theme === 'dark'
      ? (boxscore.awayTeam.darkLogo ?? boxscore.awayTeam.logo)
      : boxscore.awayTeam.logo;
  const homeLogo =
    theme === 'dark'
      ? (boxscore.homeTeam.darkLogo ?? boxscore.homeTeam.logo)
      : boxscore.homeTeam.logo;
  const stateLabel = getStateLabel(boxscore, status);
  const isLive = status === 'live';
  const clockLabel = getLiveClockLabel(boxscore, status);
  const isFuture = status === 'preview';
  const puckDropTime = isFuture
    ? getLocalPuckDropTime(boxscore.startTimeUTC)
    : null;
  const routeState = location.state as {
    sourcePath?: string;
    sourceLabel?: string;
    fallbackPath?: string;
  } | null;
  const sourcePath = routeState?.sourcePath ?? APP_PATHS.schedule;
  const sourceLabel =
    (routeState?.sourceLabel ?? sourcePath === '/')
      ? 'Home'
      : sourcePath.startsWith(APP_PATHS.standings)
        ? 'Standings'
        : sourcePath.startsWith(APP_PATHS.teamList)
          ? 'Team List'
          : sourcePath.startsWith('/team/')
            ? 'Team'
            : 'Schedule';
  const { league } = useLeague();
  const matchupLabel = `${boxscore.awayTeam.abbrev} at ${boxscore.homeTeam.abbrev}`;

  return (
    <div
      className={`${styles['game-detail-hero']} ds-enter`}
      style={
        {
          '--away-team-color': getTeamPrimaryColor(
            boxscore.awayTeam.abbrev,
            league,
          ),
          '--home-team-color': getTeamPrimaryColor(
            boxscore.homeTeam.abbrev,
            league,
          ),
        } as React.CSSProperties
      }
    >
      <nav
        className={styles['game-detail-hero__breadcrumb']}
        aria-label="Breadcrumb"
      >
        <Link
          to={sourcePath}
          className={styles['game-detail-hero__breadcrumb-back']}
        >
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <polyline points="15 18 9 12 15 6" />
          </svg>
          {sourceLabel}
        </Link>
        <span className={styles['game-detail-hero__breadcrumb-sep']}>/</span>
        <span className={styles['game-detail-hero__breadcrumb-current']}>
          {matchupLabel}
        </span>
      </nav>
      <div className={styles['game-detail-scoreboard']}>
        <ScoreboardTeam
          team={boxscore.awayTeam}
          logo={awayLogo}
          showScore={!isFuture}
        />

        <div className={styles['game-detail-center']}>
          {isFuture ? (
            <span className={styles['game-detail-vs']}>VS</span>
          ) : clockLabel ? (
            <span
              className={styles['game-detail-clock']}
              aria-label={
                clockLabel === 'INT'
                  ? 'Intermission'
                  : `${clockLabel} remaining`
              }
            >
              {clockLabel}
            </span>
          ) : (
            <span className={styles['game-detail-dash']}>–</span>
          )}
          <span
            className={joinClassNames(
              styles['game-detail-state-chip'],
              isLive && styles['game-detail-state-chip--live'],
              isLive && 'ds-pulse',
            )}
            aria-live={isLive ? 'polite' : undefined}
          >
            {stateLabel}
          </span>
        </div>

        <ScoreboardTeam
          team={boxscore.homeTeam}
          logo={homeLogo}
          showScore={!isFuture}
        />
      </div>

      <div className={styles['game-detail-meta']}>
        <span>{boxscore.venue?.default}</span>
        <span className={styles['game-detail-meta__sep']}>·</span>
        <span>{formatGameDate(boxscore.gameDate)}</span>
        {isFuture && (
          <>
            <span className={styles['game-detail-meta__sep']}>·</span>
            <span>Puck drop {puckDropTime ?? 'TBD'}</span>
          </>
        )}
      </div>
      {/* The matchup page is NHL only. */}
      {league === 'nhl' && (
        <Link
          className={styles['game-detail-matchup-link']}
          to={`/matchup?teamA=${boxscore.awayTeam.abbrev}&teamB=${boxscore.homeTeam.abbrev}&season=${season}`}
        >
          View season series
        </Link>
      )}
    </div>
  );
}
