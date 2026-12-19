import { ReactNode } from 'react';
import {
  PlayerSlotsProvider,
  type PlayerSlots,
} from '@/components/PlayerSlots';
import FavoritePlayerStar from '@/features/favorite-players/components/FavoritePlayerStar';
import PlayerSeasonStatsDialog from '@/features/teams/components/PlayerSeasonStatsDialog';

/** Fixed for the app's lifetime, so the context value never changes. */
const SLOTS: PlayerSlots = {
  renderStar: (props) => <FavoritePlayerStar {...props} />,
  renderStatsDialog: (props) => <PlayerSeasonStatsDialog {...props} />,
};

/**
 * Fills the player slots from the features: the favorite star from
 * `favorite-players` and the season stats dialog from `teams`. Mounted inside
 * the favorite players provider (index.tsx) and the season provider.
 */
export default function AppPlayerSlots({ children }: { children: ReactNode }) {
  return <PlayerSlotsProvider slots={SLOTS}>{children}</PlayerSlotsProvider>;
}
