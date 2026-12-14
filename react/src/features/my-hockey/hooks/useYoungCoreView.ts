import { useState } from 'react';

/** The young core's comparison: against last season, or last 10 games against the season. */
export type YoungCoreView = 'season' | 'last10';

const VIEW_KEY = 'young-core-view';

function readSavedView(): YoungCoreView {
  try {
    return sessionStorage.getItem(VIEW_KEY) === 'last10' ? 'last10' : 'season';
  } catch {
    return 'season';
  }
}

/**
 * The young core view the fan picked, "Season" by default, kept for this
 * browser session only (sessionStorage), never across visits.
 */
export function useYoungCoreView(): [
  YoungCoreView,
  (view: YoungCoreView) => void,
] {
  const [view, setView] = useState<YoungCoreView>(readSavedView);
  const chooseView = (nextView: YoungCoreView) => {
    setView(nextView);
    try {
      sessionStorage.setItem(VIEW_KEY, nextView);
    } catch {
      // Storage can be unavailable (private mode); the choice still applies now.
    }
  };
  return [view, chooseView];
}
