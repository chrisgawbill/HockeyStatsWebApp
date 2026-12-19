import TeamPage from '@/features/teams/components/TeamPage';
import type { FavoriteTeamButtonSlot } from '@/features/teams/types/teamPageSlots';
import FavoriteTeamButton from '@/features/favorite-teams/components/FavoriteTeamButton';

const renderFavoriteButton: FavoriteTeamButtonSlot = (props) => (
  <FavoriteTeamButton {...props} />
);

/** The team page with the follow star from `favorite-teams` passed in. */
export default function TeamRoute() {
  return <TeamPage renderFavoriteButton={renderFavoriteButton} />;
}
