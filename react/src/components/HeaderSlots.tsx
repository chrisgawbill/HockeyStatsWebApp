import { createContext, ReactNode, useContext, useMemo } from 'react';
import type { HeaderSearchGame } from '@/components/useHeaderSearch';

/**
 * Feature pieces the global header shows without importing any feature:
 * `app/` fills them in, and `PageHeader` reads them wherever a page renders it.
 */
export interface HeaderSlots {
  /** Shown before the avatar when signed in (the After Action Report bell). */
  notifications?: ReactNode;
  /** Games the header search offers; only completed ones are listed. */
  searchGames?: readonly HeaderSearchGame[];
}

const HeaderSlotsContext = createContext<HeaderSlots>({});

interface HeaderSlotsProviderProps extends HeaderSlots {
  children: ReactNode;
}

/** Hands the header its slots; `app/` mounts it above the routes. */
export function HeaderSlotsProvider({
  notifications,
  searchGames,
  children,
}: HeaderSlotsProviderProps) {
  const slots = useMemo(
    () => ({ notifications, searchGames }),
    [notifications, searchGames],
  );

  return (
    <HeaderSlotsContext.Provider value={slots}>
      {children}
    </HeaderSlotsContext.Provider>
  );
}

/** The slots `app/` filled in; empty when no provider is mounted (tests). */
export function useHeaderSlots(): HeaderSlots {
  return useContext(HeaderSlotsContext);
}
