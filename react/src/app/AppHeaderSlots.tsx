import { ReactNode, useMemo } from 'react';
import { HeaderSlotsProvider } from '@/components/HeaderSlots';
import NotificationBell from '@/features/after-action-reports/components/NotificationBell';
import { useFavoriteTeams } from '@/features/favorite-teams/hooks/FavoriteTeamsContext';
import { useListOfGames } from '@/features/schedule/hooks/ScheduleContext';

/**
 * Fills the global header's slots from the features: the After Action Report
 * bell with the fan's favorite teams and their push mutes, and the loaded
 * season's games for search. Mounted inside the
 * schedule provider so search follows the shown league and season.
 */
export default function AppHeaderSlots({ children }: { children: ReactNode }) {
  const { listOfGamesData } = useListOfGames();
  const { favorites, setTeamPushMuted } = useFavoriteTeams();
  // One element per favorites change, so the slots stay equal between renders.
  const notifications = useMemo(
    () => (
      <NotificationBell
        teams={favorites}
        onTeamPushMutedChange={setTeamPushMuted}
      />
    ),
    [favorites, setTeamPushMuted],
  );

  return (
    <HeaderSlotsProvider
      notifications={notifications}
      searchGames={listOfGamesData}
    >
      {children}
    </HeaderSlotsProvider>
  );
}
