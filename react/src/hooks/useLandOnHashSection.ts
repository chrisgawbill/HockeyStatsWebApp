import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { focusInPlace } from '@/lib/focusInPlace';
import { scrollIntoViewAndHold } from '@/lib/holdInView';

/**
 * How long a landed section stays where it landed while content above it
 * (such as stat leaders) finishes loading.
 */
const LANDED_SECTION_HOLD_MS = 4000;

/**
 * When the address names a section (`#/leagues#draft-lottery`), scrolls it
 * just below the sticky app bar, holds it there while content above loads
 * (until the fan scrolls, taps or types), and moves focus to it.
 */
export function useLandOnHashSection() {
  const { hash } = useLocation();

  useEffect(() => {
    const sectionId = hash.slice(1);
    const section = sectionId ? document.getElementById(sectionId) : null;
    if (!section) return;
    const cancelLanding = scrollIntoViewAndHold(
      section,
      LANDED_SECTION_HOLD_MS,
    );
    focusInPlace(section);
    return cancelLanding;
  }, [hash]);
}
