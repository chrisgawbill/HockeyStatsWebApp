import MyHockeyPage from '@/features/my-hockey/components/MyHockeyPage';
import TeamInjuries from '@/features/my-hockey/components/TeamInjuries';
import {
  MyHockeySlotsProvider,
  type MyHockeySlots,
} from '@/features/my-hockey/hooks/MyHockeySlots';
import FavoritePlayersRow from '@/features/favorite-players/components/FavoritePlayersRow';
import { useInjuryRows } from '@/features/teams/hooks/useInjuryRows';

/**
 * A team card's Injuries section: the team's injuries from `teams`, shown in
 * home's card section, and nothing while loading or when the source is down.
 */
function CardInjuries({ triCode }: { triCode: string }) {
  const { load, rows, updatedLabel } = useInjuryRows(triCode);
  if (load.status !== 'ready') return null;
  return <TeamInjuries rows={rows} updatedLabel={updatedLabel} />;
}

/** Fixed for the app's lifetime, so the context value never changes. */
const SLOTS: MyHockeySlots = {
  renderFavoritePlayersRow: (props) => <FavoritePlayersRow {...props} />,
  renderTeamInjuries: (triCode) => <CardInjuries triCode={triCode} />,
};

/** Home with the other features' pieces it shows passed in. */
export default function MyHockeyRoute() {
  return (
    <MyHockeySlotsProvider slots={SLOTS}>
      <MyHockeyPage />
    </MyHockeySlotsProvider>
  );
}
