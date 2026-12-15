import { MouseEvent, useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';

import {
  TEAM_SECTIONS,
  TeamSection,
} from '@/features/teams/types/teamPageTypes';
import {
  isScrolledToPageBottom,
  isTeamSection,
  pickHighlightedSection,
  resolveLegacyTeamTab,
} from '@/features/teams/utils/teamPageHelper';
import { focusInPlace } from '@/lib/focusInPlace';
import { scrollIntoViewAndHold } from '@/lib/holdInView';

/**
 * How long a section stays where it landed while the content above it (such
 * as the injuries list) finishes loading.
 */
const LANDED_SECTION_HOLD_MS = 4000;

interface StickyOffsets {
  header: number;
  nav: number;
}

/**
 * Drives the team page's anchor nav and returns the highlighted section plus
 * the nav click handler.
 *
 * Once content exists it lands on the section named by the route's hash
 * (`#/team/TOR?season=…#schedule`). A legacy `?tab=` link (from before the
 * page used anchors) is remapped to the matching section and stripped from
 * the URL. This runs only once per page load. A landed section stays in place
 * while content above it finishes loading.
 *
 * Afterwards, scroll-spy highlights whichever section is current just below
 * the sticky header and nav, using IntersectionObserver. A section the fan
 * jumped to stays highlighted while it is held in place, and at the page's
 * bottom the last section is highlighted, since a short one never reaches
 * the scroll-spy band.
 */
export function useTeamSectionNav(
  isContentReady: boolean,
  stickyOffsets: StickyOffsets,
) {
  const location = useLocation();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [spiedSection, setSpiedSection] = useState<TeamSection>(
    TEAM_SECTIONS[0].key,
  );
  const [heldSection, setHeldSection] = useState<TeamSection | null>(null);
  const [isAtPageBottom, setIsAtPageBottom] = useState(false);
  const landingCountRef = useRef(0);
  const hasHandledDeepLinkRef = useRef(false);

  /**
   * Scrolls to the section and keeps it there, highlighted, while the page
   * above it loads, until the fan scrolls, taps or presses a key.
   */
  function landOnSection(section: TeamSection) {
    setSpiedSection(section);
    const element = document.getElementById(section);
    if (!element) return null;
    const landing = ++landingCountRef.current;
    setHeldSection(section);
    scrollIntoViewAndHold(element, LANDED_SECTION_HOLD_MS, () => {
      if (landingCountRef.current === landing) setHeldSection(null);
    });
    return element;
  }

  useEffect(() => {
    if (!isContentReady || hasHandledDeepLinkRef.current) return;
    hasHandledDeepLinkRef.current = true;

    const rawHash = location.hash.slice(1);
    const hashTarget = isTeamSection(rawHash) ? rawHash : null;
    const legacyTabParam = searchParams.get('tab');
    const target = hashTarget ?? resolveLegacyTeamTab(legacyTabParam);

    if (legacyTabParam != null || (target && rawHash !== target)) {
      const remainingParams = new URLSearchParams(searchParams);
      remainingParams.delete('tab');
      const remainingSearch = remainingParams.toString();
      navigate(
        {
          pathname: location.pathname,
          search: remainingSearch ? `?${remainingSearch}` : '',
          hash: target ? `#${target}` : '',
        },
        { replace: true, state: location.state },
      );
    }

    if (target) {
      setSpiedSection(target);
      requestAnimationFrame(() => landOnSection(target));
    }
    // landOnSection only reads refs and state setters.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isContentReady, location, navigate, searchParams]);

  useEffect(() => {
    if (!isContentReady) return;

    const totalOffset = stickyOffsets.header + stickyOffsets.nav;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setSpiedSection(entry.target.id as TeamSection);
          }
        }
      },
      { rootMargin: `-${totalOffset}px 0px -70% 0px`, threshold: 0 },
    );

    TEAM_SECTIONS.map((section) => document.getElementById(section.key))
      .filter((element): element is HTMLElement => element != null)
      .forEach((element) => observer.observe(element));

    return () => observer.disconnect();
  }, [isContentReady, stickyOffsets.header, stickyOffsets.nav]);

  useEffect(() => {
    if (!isContentReady) return;
    const checkPageBottom = () =>
      setIsAtPageBottom(
        isScrolledToPageBottom({
          scrollY: window.scrollY,
          viewportHeight: window.innerHeight,
          pageHeight: document.documentElement.scrollHeight,
        }),
      );
    checkPageBottom();
    window.addEventListener('scroll', checkPageBottom, { passive: true });
    window.addEventListener('resize', checkPageBottom);
    return () => {
      window.removeEventListener('scroll', checkPageBottom);
      window.removeEventListener('resize', checkPageBottom);
    };
  }, [isContentReady]);

  /**
   * Jumps to a section, moves focus to it and records it in the route's
   * address (`#/team/TOR?season=…#schedule`), one history entry per click.
   */
  function handleNavClick(
    event: MouseEvent<HTMLAnchorElement>,
    section: TeamSection,
  ) {
    event.preventDefault();
    focusInPlace(landOnSection(section));
    navigate(
      {
        pathname: location.pathname,
        search: location.search,
        hash: `#${section}`,
      },
      { state: location.state },
    );
  }

  const activeSection = pickHighlightedSection({
    heldSection,
    isAtPageBottom,
    spiedSection,
  });
  return { activeSection, handleNavClick };
}
