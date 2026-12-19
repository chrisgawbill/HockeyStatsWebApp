import { Link } from 'react-router-dom';
import TeamLogo from '@/components/TeamLogo';
import { ordinal } from '@/domain/teamDna';
import styles from '@/features/my-hockey/components/FavoriteTeamCardHeader.module.css';

/** The record facts the header shows, from the team's standings row. */
export interface TeamRecord {
  wins: number;
  losses: number;
  otLosses: number;
  points: number;
  leagueStanding: number;
}

export interface FavoriteTeamCardHeaderProps {
  triCode: string;
  teamName: string;
  /** Null when the standings have no row for the team. */
  record: TeamRecord | null;
}

/**
 * The card's header, linking to the team page: the team badge in a ring of
 * the team color, its name, "W-L-OTL · N pts" and its league rank.
 */
export default function FavoriteTeamCardHeader({
  triCode,
  teamName,
  record,
}: FavoriteTeamCardHeaderProps) {
  return (
    <Link to={`/team/${triCode}`} className={styles.header}>
      <span className={styles.badge} data-testid="team-color-badge">
        <TeamLogo triCode={triCode} className={styles.badgeLogo} />
      </span>
      <span className={styles.identity}>
        <h2 className={styles.teamName}>{teamName}</h2>
        {record && (
          <span className={styles.record}>
            {record.wins}-{record.losses}-{record.otLosses} · {record.points}{' '}
            pts ·{' '}
            <span className={styles.rank} data-testid="team-color-rank">
              {ordinal(record.leagueStanding)}
            </span>{' '}
            in NHL
          </span>
        )}
      </span>
    </Link>
  );
}
