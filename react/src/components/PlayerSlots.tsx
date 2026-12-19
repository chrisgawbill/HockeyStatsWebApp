import { createContext, ReactNode, useContext } from 'react';
import type { League } from '@/config/league';
import type { StatsDialogPlayer } from '@/domain/favoritePlayer';

/** What a player's favorite star needs to render. */
export interface PlayerStarSlotProps {
  playerId: number;
  playerName: string;
  /** The player's league; defaults to the league the site shows. */
  league?: League;
  size?: 'sm' | 'md';
  className?: string;
}

/** What a player's season stats dialog needs to render. */
export interface PlayerStatsDialogSlotProps {
  player: StatsDialogPlayer;
  onClose: () => void;
}

/**
 * Feature pieces any player row, card or headshot shows without importing a
 * feature: `app/` fills them in (`app/AppPlayerSlots`), like `HeaderSlots`.
 */
export interface PlayerSlots {
  /** The star that favorites a player for the Weekly Player Report. */
  renderStar?: (props: PlayerStarSlotProps) => ReactNode;
  /** The dialog with a player's stats for the selected season. */
  renderStatsDialog?: (props: PlayerStatsDialogSlotProps) => ReactNode;
}

const PlayerSlotsContext = createContext<PlayerSlots>({});

interface PlayerSlotsProviderProps {
  slots: PlayerSlots;
  children: ReactNode;
}

/** Hands player pieces their slots; `app/` mounts it above the routes. */
export function PlayerSlotsProvider({
  slots,
  children,
}: PlayerSlotsProviderProps) {
  return (
    <PlayerSlotsContext.Provider value={slots}>
      {children}
    </PlayerSlotsContext.Provider>
  );
}

/** The player's favorite star, or nothing when no provider is mounted (tests). */
export function PlayerStarSlot(props: PlayerStarSlotProps) {
  const { renderStar } = useContext(PlayerSlotsContext);
  return <>{renderStar?.(props) ?? null}</>;
}

/** The player's stats dialog, or nothing when no provider is mounted (tests). */
export function PlayerStatsDialogSlot(props: PlayerStatsDialogSlotProps) {
  const { renderStatsDialog } = useContext(PlayerSlotsContext);
  return <>{renderStatsDialog?.(props) ?? null}</>;
}
