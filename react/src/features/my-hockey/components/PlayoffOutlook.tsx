import { Link } from 'react-router-dom';
import TeamLogo from '@/components/TeamLogo';
import { getMatchupPath } from '@/lib/gamePath';
import { localTeamList } from '@/lib/teamListData';
import type { TeamPlayoffOdds } from '@/features/my-hockey/api/playoffOddsApi';
import {
  describeOddsUpdate,
  describeProjectedSeed,
  formatOddsPercent,
  pickLikelyOpponent,
  type LikelyOpponent,
  type SettledOutcome,
} from '@/features/my-hockey/utils/playoffOutlook';
import styles from '@/features/my-hockey/components/FavoriteTeamCard.module.css';

export interface PlayoffOutlookProps {
  teamOdds: TeamPlayoffOdds;
  /** Set when the standings have decided the team's playoff spot. */
  playoffSpotSettled: SettledOutcome | null;
  /** "Projections" or "Estimates", by the team's games played. */
  oddsLabel: string;
  /** The last night of games the run counts. */
  basedOnGamesThrough: string | undefined;
}

interface OutlookStat {
  label: string;
  value: string;
}

/** The stat row's figures; the seed is left out when the runs give none. */
function listOutlookStats(
  teamOdds: TeamPlayoffOdds,
  playoffSpotSettled: SettledOutcome | null,
): OutlookStat[] {
  const seed = describeProjectedSeed(teamOdds.projectedSeed);
  const cupSettled = playoffSpotSettled === 'impossible' ? 'impossible' : null;
  return [
    {
      label: 'Playoff odds',
      value: formatOddsPercent(teamOdds.playoffOdds, playoffSpotSettled),
    },
    ...(seed ? [{ label: 'Projected seed', value: seed }] : []),
    {
      label: 'Cup odds',
      value: formatOddsPercent(teamOdds.cupOdds ?? 0, cupSettled),
    },
  ];
}

interface LikelyOpponentLinkProps {
  triCode: string;
  opponent: LikelyOpponent;
}

/** The likeliest first-round opponent, linking to the two teams' matchup page. */
function LikelyOpponentLink({ triCode, opponent }: LikelyOpponentLinkProps) {
  const opponentName =
    localTeamList.find((team) => team.triCode === opponent.triCode)?.fullName ??
    opponent.triCode;
  return (
    <p className={styles.outlookOpponent}>
      <span className={styles.outlookOpponentLabel}>Likely first round</span>
      <Link
        className={styles.outlookOpponentLink}
        to={getMatchupPath(triCode, opponent.triCode)}
      >
        <TeamLogo
          triCode={opponent.triCode}
          className={styles.outlookOpponentLogo}
        />
        <span className={styles.outlookOpponentName}>{opponentName}</span>
        <span
          className={styles.accentNumber}
          data-testid="team-color-opponent-odds"
        >
          {formatOddsPercent(opponent.pct)}
        </span>
      </Link>
    </p>
  );
}

/**
 * Playoff mode's odds from the nightly simulation: playoff odds, projected
 * seed and Cup odds in one row, the likeliest first-round opponent, and when
 * the run was made. Team color marks the numbers only.
 */
export default function PlayoffOutlook({
  teamOdds,
  playoffSpotSettled,
  oddsLabel,
  basedOnGamesThrough,
}: PlayoffOutlookProps) {
  const opponent = pickLikelyOpponent(teamOdds.firstRoundOpponents);
  return (
    <section className={styles.outlook} aria-label="Playoff odds">
      <dl className={styles.outlookStats}>
        {listOutlookStats(teamOdds, playoffSpotSettled).map((stat) => (
          <div key={stat.label} className={styles.outlookStat}>
            <dt className={styles.outlookStatLabel}>{stat.label}</dt>
            <dd
              className={styles.outlookStatValue}
              data-testid="team-color-outlook-value"
            >
              {stat.value}
            </dd>
          </div>
        ))}
      </dl>
      {opponent && (
        <LikelyOpponentLink triCode={teamOdds.triCode} opponent={opponent} />
      )}
      <p className={styles.outlookUpdated}>
        {describeOddsUpdate(oddsLabel, basedOnGamesThrough)}
      </p>
    </section>
  );
}
