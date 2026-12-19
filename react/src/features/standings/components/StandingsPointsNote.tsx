import { joinClassNames } from '@/lib/joinClassNames';
import { useLeague } from '@/hooks/LeagueContext';
import styles from '@/features/standings/components/LandingPageStandings.module.css';

interface Props {
  className?: string;
}

/**
 * One line telling how the PWHL awards points (its tables share the NHL's
 * columns). Other leagues' views show no note.
 */
export default function StandingsPointsNote({ className }: Props) {
  const { league } = useLeague();
  if (league !== 'pwhl') return null;
  return (
    <div
      className={joinClassNames(styles['standings-clinch-legend'], className)}
      role="note"
    >
      <p className={styles['standings-points-note']}>
        3 pts regulation win · 2 OT/SO win · 1 OT/SO loss
      </p>
    </div>
  );
}
