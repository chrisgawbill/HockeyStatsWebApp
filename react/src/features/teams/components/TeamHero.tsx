import type { CSSProperties } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { TeamOverview } from '@/features/teams/types/teamPageTypes';
import { getTeamList } from '@/config/teamListData';
import { getTeamLogoUrl } from '@/domain/teamLogo';
import { useLeague } from '@/hooks/LeagueContext';
import type { FavoriteTeamButtonSlot } from '@/features/teams/types/teamPageSlots';
import styles from '@/features/teams/components/TeamPage.module.css';
import { joinClassNames } from '@/lib/joinClassNames';
import { APP_PATHS } from '@/config/appRoutes';

interface TeamHeroProps {
  team: TeamOverview;
  /** The follow star, passed in from `app/`; none when left out. */
  renderFavoriteButton?: FavoriteTeamButtonSlot;
}

/**
 * Team page header: a colored hero with a back breadcrumb, season selector, team
 * logo, record, and standings badges. The breadcrumb's target and label come from
 * the route state's `sourcePath` (where the user navigated from), defaulting to
 * the team list. The background gradient is derived from the team's primary color.
 */
export default function TeamHero({
  team,
  renderFavoriteButton,
}: TeamHeroProps) {
  const location = useLocation();
  const teamRouteState = location.state as {
    sourcePath?: string;
    fallbackPath?: string;
  } | null;
  const sourcePath = teamRouteState?.sourcePath ?? APP_PATHS.teamList;
  const sourceLabel =
    sourcePath === '/'
      ? 'Home'
      : sourcePath === APP_PATHS.schedule
        ? 'Schedule'
        : sourcePath === APP_PATHS.standings
          ? 'Standings'
          : 'Team List';
  const { league } = useLeague();
  const logoUrl = getTeamLogoUrl(team.triCode, 'dark', league);
  const primaryColor =
    getTeamList(league).find((entry) => entry.triCode === team.triCode)
      ?.primary ?? 'var(--color-primary)';

  return (
    <div
      className={styles['team-hero']}
      style={{ '--team-primary': primaryColor } as CSSProperties}
    >
      <div className={styles['team-hero__top-row']}>
        <nav className={styles['team-hero__breadcrumb']}>
          <Link
            to={sourcePath}
            className={styles['team-hero__breadcrumb-back']}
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
          <span className={styles['team-hero__breadcrumb-sep']}>/</span>
          <span className={styles['team-hero__breadcrumb-current']}>
            {team.name}
          </span>
        </nav>
        {renderFavoriteButton?.({
          triCode: team.triCode,
          teamName: team.name,
          league,
        })}
      </div>
      <div className={styles['team-hero__body']}>
        <img
          className={styles['team-hero__logo']}
          src={logoUrl}
          alt={team.name}
        />
        <div className={styles['team-hero__info']}>
          <h1 className={styles['team-hero__name']}>{team.name}</h1>
          <p className={styles['team-hero__record']}>
            {team.wins}-{team.losses}-{team.otLosses}&nbsp;·&nbsp;{team.points}{' '}
            PTS
          </p>
          <div className={styles['team-hero__badges']}>
            <span className={styles['team-hero__badge']}>
              #{team.conferenceRank} {team.conference} Conference
            </span>
            {/* PWHL divisions are its conferences, so the conference badge says it all. */}
            {league !== 'pwhl' && (
              <span className={styles['team-hero__badge']}>
                #{team.divisionRank} {team.division}
              </span>
            )}
            {/* The playoff line is the NHL's eighth conference seed. */}
            {league === 'nhl' && (
              <span
                className={joinClassNames(
                  styles['team-hero__badge'],
                  styles['team-hero__badge--playoff'],
                  team.playoffLineDelta >= 0 ? styles.above : styles.below,
                )}
              >
                {Math.abs(team.playoffLineDelta)} pts{' '}
                {team.playoffLineDelta >= 0 ? 'above' : 'below'} playoff line
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
