import DismissibleNotice from '@/components/DismissibleNotice';
import { getFavoriteTeamLimit } from '@/lib/favoriteTeamRules';
import { LEAGUE_LABELS, type League } from '@/lib/league';
import { getTeamList } from '@/lib/teamListData';
import { useAfterActionReports } from '@/features/after-action-reports/hooks/AfterActionReportsContext';
import { describeTrimNotice } from '@/features/my-hockey/utils/trimNoticeText';

export interface TrimNoticesProps {
  /** The order leagues' notes show in, such as home's league order. */
  leagueOrder: readonly League[];
}

function findTeamName(league: League, triCode: string): string {
  return (
    getTeamList(league).find((team) => team.triCode === triCode)?.fullName ??
    triCode
  );
}

/**
 * The one-time notes for leagues whose favorite teams were trimmed to the
 * limit (HOME-HUB-05), in `leagueOrder`. Dismissing one removes it for good,
 * on every device; a failed dismiss leaves it showing.
 */
export default function TrimNotices({ leagueOrder }: TrimNoticesProps) {
  const { trimNotices, dismissTrimNotice } = useAfterActionReports();
  const ordered = leagueOrder.flatMap((league) =>
    trimNotices.filter((notice) => notice.league === league),
  );
  if (ordered.length === 0) return null;

  return (
    <>
      {ordered.map((notice) => (
        <DismissibleNotice
          key={notice.league}
          label={`${LEAGUE_LABELS[notice.league]} teams trimmed`}
          message={describeTrimNotice(
            notice,
            getFavoriteTeamLimit(notice.league),
            (triCode) => findTeamName(notice.league, triCode),
          )}
          dismissLabel="Got it"
          onDismiss={() => {
            dismissTrimNotice(notice.league).catch(() => {
              // The provider restored the note; it shows again to retry.
            });
          }}
        />
      ))}
    </>
  );
}
