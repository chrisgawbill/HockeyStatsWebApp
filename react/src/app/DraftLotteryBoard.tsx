import DraftLotteryOddsRow from '@/features/draft-lottery/components/DraftLotteryOddsRow';
import { useStandingsData } from '@/features/standings/hooks/StandingsContext';
import { DRAFT_LOTTERY_SECTION_ID } from '@/config/homeSections';

/**
 * The NHL draft lottery board built from the shared standings, with the
 * standings' loading state and Try again. Carries the section id the
 * favorite team card's "Lottery board" link scrolls to.
 */
export default function DraftLotteryBoard() {
  const {
    draftLotteryOdds,
    loadingStandingsData,
    errorStandingsData,
    refetchStandings,
  } = useStandingsData();

  return (
    <DraftLotteryOddsRow
      id={DRAFT_LOTTERY_SECTION_ID}
      title="Draft lottery"
      data={draftLotteryOdds}
      loading={loadingStandingsData}
      error={errorStandingsData}
      onRetry={refetchStandings}
    />
  );
}
