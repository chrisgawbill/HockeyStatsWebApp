import { ReactNode } from 'react';
import { HeaderSlotsProvider } from '@/components/HeaderSlots';
import NotificationBell from '@/features/after-action-reports/components/NotificationBell';
import { useListOfGames } from '@/features/schedule/hooks/ScheduleContext';

/** One element for the bell, so the slots stay equal between renders. */
const NOTIFICATIONS = <NotificationBell />;

/**
 * Fills the global header's slots from the features: the After Action Report
 * bell, and the loaded season's games for search. Mounted inside the
 * schedule provider so search follows the shown league and season.
 */
export default function AppHeaderSlots({ children }: { children: ReactNode }) {
  const { listOfGamesData } = useListOfGames();

  return (
    <HeaderSlotsProvider
      notifications={NOTIFICATIONS}
      searchGames={listOfGamesData}
    >
      {children}
    </HeaderSlotsProvider>
  );
}
