import { Link } from 'react-router-dom';
import { DRAFT_LOTTERY_SECTION_ID } from '@/config/homeSections';
import { APP_PATHS } from '@/config/appRoutes';
import type { LeagueCardSections } from '@/features/my-hockey/config/leagueCardConfig';
import type { LotterySpot } from '@/features/my-hockey/utils/favoriteTeamCard';
import TopProspects from '@/features/my-hockey/components/TopProspects';
import YoungCore from '@/features/my-hockey/components/YoungCore';
import cardStyles from '@/features/my-hockey/components/FavoriteTeamCard.module.css';
import styles from '@/features/my-hockey/components/TankingModeBody.module.css';

export interface TankingModeBodyProps {
  triCode: string;
  /** The NHL team id, for the young core's season lines. */
  teamId: number;
  /** The regular season's first day, the young core's age date. */
  youngCoreAgeDate: string | null;
  /** Null when the team is not in the lottery list (in a playoff spot). */
  lotterySpot: LotterySpot | null;
  /** The league's sections: which of lottery, prospects and young core show. */
  sections: LeagueCardSections;
}

/**
 * Tanking mode's body on the favorite team card: the team's draft lottery
 * spot and its odds at the first pick, with a link to the lottery board on
 * the Leagues page, then the team's top prospects and its young core; each
 * only where the league has that section.
 */
export default function TankingModeBody({
  triCode,
  teamId,
  youngCoreAgeDate,
  lotterySpot,
  sections,
}: TankingModeBodyProps) {
  return (
    <div className={cardStyles.modeBody}>
      {sections.draftLottery && (
        <div className={styles.lotterySpot}>
          {lotterySpot ? (
            <p className={styles.lotteryText}>
              Lottery spot{' '}
              <span
                className={cardStyles.accentNumber}
                data-testid="team-color-lottery-spot"
              >
                No. {lotterySpot.spot}
              </span>{' '}
              ·{' '}
              <span
                className={cardStyles.accentNumber}
                data-testid="team-color-lottery-odds"
              >
                {lotterySpot.firstPickOdds.toFixed(1)}%
              </span>{' '}
              odds at No. 1
            </p>
          ) : (
            <p className={styles.lotteryText}>Not in the lottery right now</p>
          )}
          <Link
            to={{
              pathname: APP_PATHS.leagues,
              hash: DRAFT_LOTTERY_SECTION_ID,
            }}
            className={styles.lotteryLink}
          >
            Lottery board →
          </Link>
        </div>
      )}
      {sections.prospects && <TopProspects triCode={triCode} />}
      {sections.youngCore && (
        <YoungCore
          triCode={triCode}
          teamId={teamId}
          ageDate={youngCoreAgeDate}
        />
      )}
    </div>
  );
}
