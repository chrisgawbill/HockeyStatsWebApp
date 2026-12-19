import { ReactNode } from 'react';
import { AfterActionReportsProvider } from '@/features/after-action-reports/hooks/AfterActionReportsContext';
import { useFavoriteTeams } from '@/features/favorite-teams/hooks/FavoriteTeamsContext';

/**
 * Mounts the After Action Report inbox under the favorite teams, handing it
 * the team list revision so the inbox refreshes when a team is followed or
 * unfollowed.
 */
export default function ReportsProvider({ children }: { children: ReactNode }) {
  const { teamListRevision } = useFavoriteTeams();
  return (
    <AfterActionReportsProvider teamListRevision={teamListRevision}>
      {children}
    </AfterActionReportsProvider>
  );
}
