import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import TeamLogo from '@/components/TeamLogo';
import { findLatestSeries } from '@/lib/playoffSeries';
import { getTeamCardMode } from '@/lib/teamCardMode';
import { localTeamList } from '@/lib/teamListData';
import { hasPlayoffGames, isTeamInOffSeason } from '@/lib/teamOffSeason';
import { buildTeamScheme, toTeamColorProperties } from '@/lib/teamScheme';
import { useTheme } from '@/lib/ThemeContext';
import type { FavoriteTeam } from '@/features/after-action-reports/types/afterActionReport';
import type { PlayoffOdds } from '@/features/my-hockey/api/playoffOddsApi';
import { MODE_NAMES } from '@/features/my-hockey/components/FavoriteTeamModeTag';
import { useTeamSchedule } from '@/features/my-hockey/hooks/useTeamSchedule';
import {
  describeStripStat,
  ELIMINATED_INDICATOR,
  findLotterySpot,
  findSettledPlayoffSpot,
  findStandingsRow,
  findTeamPlayoffOdds,
} from '@/features/my-hockey/utils/favoriteTeamCard';
import shared from '@/styles/shared.module.css';
import styles from '@/features/my-hockey/components/FavoriteTeamCard.module.css';

/** A standings row as the strip reads it; `id` is the team's tri-code. */
interface StripStandingsRow {
  id: string;
  wins: number;
  losses: number;
  otLosses: number;
  points: number;
  clinchingIndicator: string;
  wildCardRank: number;
}

export interface SecondTeamStripProps {
  team: FavoriteTeam;
  /** Every team's standings row, both conferences. */
  standingsRows: StripStandingsRow[];
  /** The league's simulated playoff odds, shared with the main card. */
  playoffOdds: PlayoffOdds | null;
  /** The draft lottery list, worst team first. */
  lotteryTeams: { id: string; draftLotteryOdds: number }[];
}

/**
 * A slim strip under the main card for the user's second NHL favorite, in
 * that team's colors: its logo, record, mode chip and one stat, the whole
 * strip one link to the team page. Mounted once the main card has loaded,
 * and on its own in the primary team's off-season; hidden while its
 * schedule loads, when it fails and in its own team's off-season, so it
 * never shows an error of its own.
 */
export default function SecondTeamStrip({
  team,
  standingsRows,
  playoffOdds,
  lotteryTeams,
}: SecondTeamStripProps) {
  const listedTeam = localTeamList.find(
    (listed) => listed.triCode === team.triCode,
  );
  const { load } = useTeamSchedule(listedTeam?.triCode ?? null);
  const { theme } = useTheme();
  const scheme = useMemo(
    () => (listedTeam ? buildTeamScheme(listedTeam, theme) : null),
    [listedTeam, theme],
  );
  if (!listedTeam || !scheme || load.status !== 'ready') return null;

  const { triCode } = listedTeam;
  const standingsRow = findStandingsRow(standingsRows, triCode);
  const isEliminated =
    standingsRow?.clinchingIndicator === ELIMINATED_INDICATOR;
  if (
    isTeamInOffSeason({
      triCode,
      games: load.games,
      isEliminated,
      now: new Date(load.loadedAt),
    })
  ) {
    return null;
  }

  const teamPlayoffOdds = findTeamPlayoffOdds(playoffOdds, triCode);
  const mode = getTeamCardMode({
    playoffOdds: teamPlayoffOdds,
    isEliminated,
    hasPlayoffGames: hasPlayoffGames(load.games),
  });
  const stat = describeStripStat({
    mode,
    playoffOdds: teamPlayoffOdds,
    oddsSettled: findSettledPlayoffSpot(standingsRow),
    lotterySpot: findLotterySpot(lotteryTeams, triCode),
    series: findLatestSeries(triCode, load.games),
  });

  return (
    <section className={styles.stripSlot} aria-label="Your second team">
      <Link
        to={`/team/${triCode}`}
        className={`ds-enter ${shared.surface} ${styles.strip}`}
        style={toTeamColorProperties(scheme)}
      >
        <span
          className={styles.stripAccent}
          data-testid="strip-color-accent"
          aria-hidden="true"
        />
        <span className={styles.stripBadge}>
          <TeamLogo triCode={triCode} className={styles.stripLogo} />
        </span>
        <span className={styles.stripIdentity}>
          <span className={styles.stripName}>{listedTeam.fullName}</span>
          {standingsRow && (
            <span className={styles.stripRecord}>
              {standingsRow.wins}-{standingsRow.losses}-{standingsRow.otLosses}{' '}
              · {standingsRow.points} pts
            </span>
          )}
        </span>
        {(mode || stat) && (
          <span className={styles.stripFacts}>
            {mode && (
              <span className={styles.modeChip} data-testid="strip-color-chip">
                {MODE_NAMES[mode]}
              </span>
            )}
            {stat && <span className={styles.stripStat}>{stat}</span>}
          </span>
        )}
      </Link>
    </section>
  );
}
