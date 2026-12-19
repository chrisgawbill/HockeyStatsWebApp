import type { ReactNode } from 'react';
import type { League } from '@/config/league';

/** What the team page's follow star needs to render. */
export interface FavoriteTeamButtonSlotProps {
  triCode: string;
  teamName: string;
  league: League;
}

/** Renders the follow star in the team hero; `app/` passes it in. */
export type FavoriteTeamButtonSlot = (
  props: FavoriteTeamButtonSlotProps,
) => ReactNode;
