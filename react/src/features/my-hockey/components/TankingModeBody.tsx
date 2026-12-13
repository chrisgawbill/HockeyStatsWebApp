import { DRAFT_LOTTERY_SECTION_ID } from '@/lib/homeSections';
import type { LotterySpot } from '@/features/my-hockey/utils/favoriteTeamCard';
import TopProspects from '@/features/my-hockey/components/TopProspects';
import YoungCore from '@/features/my-hockey/components/YoungCore';
import styles from '@/features/my-hockey/components/FavoriteTeamCard.module.css';

export interface TankingModeBodyProps {
  triCode: string;
  /** The NHL team id, for the young core's season lines. */
  teamId: number;
  /** The regular season's first day, the young core's age date. */
  youngCoreAgeDate: string | null;
  /** Null when the team is not in the lottery list (in a playoff spot). */
  lotterySpot: LotterySpot | null;
}

/** Scrolls the home page to its draft lottery board. */
function scrollToDraftLottery() {
  const prefersReducedMotion = window.matchMedia(
    '(prefers-reduced-motion: reduce)',
  ).matches;
  document.getElementById(DRAFT_LOTTERY_SECTION_ID)?.scrollIntoView({
    behavior: prefersReducedMotion ? 'auto' : 'smooth',
    block: 'start',
  });
}

/**
 * Tanking mode's body on the favorite team card: the team's draft lottery
 * spot and its odds at the first pick, with a link down to the home lottery
 * board, then the team's top prospects and its young core.
 */
export default function TankingModeBody({
  triCode,
  teamId,
  youngCoreAgeDate,
  lotterySpot,
}: TankingModeBodyProps) {
  return (
    <div className={styles.modeBody}>
      <div className={styles.lotterySpot}>
        {lotterySpot ? (
          <p className={styles.lotteryText}>
            Lottery spot{' '}
            <span
              className={styles.accentNumber}
              data-testid="team-color-lottery-spot"
            >
              No. {lotterySpot.spot}
            </span>{' '}
            ·{' '}
            <span
              className={styles.accentNumber}
              data-testid="team-color-lottery-odds"
            >
              {lotterySpot.firstPickOdds.toFixed(1)}%
            </span>{' '}
            odds at No. 1
          </p>
        ) : (
          <p className={styles.lotteryText}>Not in the lottery right now</p>
        )}
        <button
          type="button"
          className={styles.lotteryLink}
          onClick={scrollToDraftLottery}
        >
          Lottery board ↓
        </button>
      </div>
      <TopProspects triCode={triCode} />
      <YoungCore triCode={triCode} teamId={teamId} ageDate={youngCoreAgeDate} />
    </div>
  );
}
