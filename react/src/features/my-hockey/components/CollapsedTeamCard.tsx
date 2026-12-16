import TeamLogo from '@/components/TeamLogo';
import { findLatestSeries, hasStartedPlayoffs } from '@/lib/playoffSeries';
import { hasPlayoffGames, isTeamInOffSeason } from '@/lib/teamOffSeason';
import { toTeamColorProperties } from '@/lib/teamScheme';
import type { FavoriteTeam } from '@/features/after-action-reports/types/afterActionReport';
import type { PlayoffOdds } from '@/features/my-hockey/api/playoffOddsApi';
import {
  findLeagueCardMode,
  type LeagueCardConfig,
} from '@/features/my-hockey/config/leagueCardConfig';
import { MODE_NAMES } from '@/features/my-hockey/components/FavoriteTeamModeTag';
import { useCardTeamColors } from '@/features/my-hockey/hooks/useCardTeamColors';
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
import cardStyles from '@/features/my-hockey/components/FavoriteTeamCard.module.css';
import styles from '@/features/my-hockey/components/CollapsedTeamCard.module.css';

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

export interface CollapsedTeamCardProps {
  team: FavoriteTeam;
  config: LeagueCardConfig;
  /** Every team's standings row, both conferences. */
  standingsRows: StripStandingsRow[];
  /** The league's simulated playoff odds, shared with the open card. */
  playoffOdds: PlayoffOdds | null;
  /** The draft lottery list, worst team first. */
  lotteryTeams: { id: string; draftLotteryOdds: number }[];
  /** Expands this team's full card (and collapses the open one). */
  onExpand: () => void;
}

/**
 * A favorite team's card while collapsed: a slim strip in that team's
 * colors with its logo, record, mode chip and one stat, the whole strip one
 * button that expands the team's full card (the home cards are an
 * accordion, one expanded at a time). Hidden while its schedule loads, when
 * it fails and in its own team's off-season, so it never shows an error of
 * its own.
 */
export default function CollapsedTeamCard({
  team,
  config,
  standingsRows,
  playoffOdds,
  lotteryTeams,
  onExpand,
}: CollapsedTeamCardProps) {
  const cardTeam = useCardTeamColors(config.league, team.triCode);
  const { load } = useTeamSchedule(cardTeam?.listedTeam.triCode ?? null);
  if (!cardTeam || load.status !== 'ready') return null;

  const { listedTeam, scheme } = cardTeam;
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
  const mode = findLeagueCardMode(config, {
    playoffOdds: teamPlayoffOdds,
    isEliminated,
    hasPlayoffGames: hasPlayoffGames(load.games),
    hasStartedPlayoffs: hasStartedPlayoffs(load.games),
  });
  const stat = describeStripStat({
    mode,
    playoffOdds: teamPlayoffOdds,
    oddsSettled: findSettledPlayoffSpot(standingsRow),
    lotterySpot: config.sections.draftLottery
      ? findLotterySpot(lotteryTeams, triCode)
      : null,
    series: findLatestSeries(triCode, load.games),
  });

  return (
    <button
      type="button"
      aria-expanded={false}
      onClick={onExpand}
      className={`ds-enter ${shared.surface} ${styles.strip}`}
      style={toTeamColorProperties(scheme)}
      data-team-root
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
            {standingsRow.wins}-{standingsRow.losses}-{standingsRow.otLosses} ·{' '}
            {standingsRow.points} pts
          </span>
        )}
      </span>
      {(mode || stat) && (
        <span className={styles.stripFacts}>
          {mode && (
            <span
              className={cardStyles.modeChip}
              data-testid="strip-color-chip"
            >
              {MODE_NAMES[mode]}
            </span>
          )}
          {stat && <span className={styles.stripStat}>{stat}</span>}
        </span>
      )}
    </button>
  );
}
