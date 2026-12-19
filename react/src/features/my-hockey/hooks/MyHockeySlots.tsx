import { createContext, ReactNode, useContext } from 'react';
import type { FavoritePlayer } from '@/domain/favoritePlayer';

/** What the favorite players row needs from home. */
export interface FavoritePlayersRowSlotProps {
  /** Extra lines under each player card (their recent games). */
  renderCardFooter: (player: FavoritePlayer) => ReactNode;
}

/**
 * Other features' pieces that home shows without importing them: `app/`
 * fills them in (`app/MyHockeyRoute`).
 */
export interface MyHockeySlots {
  /** The favorite players row (`favorite-players`). */
  renderFavoritePlayersRow?: (props: FavoritePlayersRowSlotProps) => ReactNode;
  /** A team card's Injuries section, given the team's tri-code (`teams` data). */
  renderTeamInjuries?: (triCode: string) => ReactNode;
}

const MyHockeySlotsContext = createContext<MyHockeySlots>({});

interface MyHockeySlotsProviderProps {
  slots: MyHockeySlots;
  children: ReactNode;
}

/** Hands home its slots; `app/` mounts it around the home route. */
export function MyHockeySlotsProvider({
  slots,
  children,
}: MyHockeySlotsProviderProps) {
  return (
    <MyHockeySlotsContext.Provider value={slots}>
      {children}
    </MyHockeySlotsContext.Provider>
  );
}

/** The slots `app/` filled in; empty when no provider is mounted (tests). */
export function useMyHockeySlots(): MyHockeySlots {
  return useContext(MyHockeySlotsContext);
}
