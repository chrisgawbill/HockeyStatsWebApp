import { useRef, useState } from 'react';
import { focusInPlace } from '@/lib/focusInPlace';
import { holdInView, readTransitionMs } from '@/lib/holdInView';
import type { LeagueCardSections } from '@/lib/leagueCardConfig';
import type { FavoriteTeam } from '@/features/after-action-reports/types/afterActionReport';
import { useStandingsData } from '@/features/standings/hooks/StandingsContext';
import type { PlayoffOdds } from '@/features/my-hockey/api/playoffOddsApi';
import CardCollapse from '@/features/my-hockey/components/CardCollapse';
import CollapsedTeamCard from '@/features/my-hockey/components/CollapsedTeamCard';
import TeamCardPanel from '@/features/my-hockey/components/TeamCardPanel';
import styles from '@/features/my-hockey/components/FavoriteTeamSlot.module.css';

export interface FavoriteTeamSlotProps {
  team: FavoriteTeam;
  /** The parts of the card the team's league shows. */
  sections: LeagueCardSections;
  /** The region's name: "Your team", "Your second team", … */
  label: string;
  isExpanded: boolean;
  /** The team expanded when the page opened (its card shows without animating). */
  startsExpanded: boolean;
  playoffOdds: PlayoffOdds | null;
  onExpand: () => void;
}

/**
 * One favorite team's place on home: its collapsed card or, once tapped,
 * its full card, animating between the two (the full card comes first in
 * the page, so the team's colored card root is found first). The full card
 * mounts on first expanding and then stays mounted, so collapsing animates
 * too; there is no way to collapse the expanded card except expanding
 * another.
 */
export default function FavoriteTeamSlot({
  team,
  sections,
  label,
  isExpanded,
  startsExpanded,
  playoffOdds,
  onExpand,
}: FavoriteTeamSlotProps) {
  const [hasExpanded, setHasExpanded] = useState(startsExpanded);
  const slotRef = useRef<HTMLElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const { easternStandingsData, westernStandingsData, draftLotteryOdds } =
    useStandingsData();
  if (isExpanded && !hasExpanded) setHasExpanded(true);

  // Keyboard and screen-reader users land on the card they just expanded.
  const focusPanel = () => focusInPlace(panelRef.current);

  // The open team's card collapses above or below this one; keep this
  // team where it was tapped on screen while the cards animate.
  const expandInPlace = () => {
    const slot = slotRef.current;
    if (slot) {
      holdInView(slot, readTransitionMs(slot.querySelector('[data-open]')));
    }
    onExpand();
  };

  return (
    <section ref={slotRef} className={styles.slot} aria-label={label}>
      {hasExpanded && (
        <CardCollapse
          open={isExpanded}
          startsOpen={startsExpanded}
          onOpened={focusPanel}
        >
          <div ref={panelRef} className={styles.panelFocus}>
            <TeamCardPanel
              team={team}
              sections={sections}
              playoffOdds={playoffOdds}
            />
          </div>
        </CardCollapse>
      )}
      <CardCollapse open={!isExpanded} startsOpen={!startsExpanded}>
        <CollapsedTeamCard
          team={team}
          sections={sections}
          standingsRows={[...easternStandingsData, ...westernStandingsData]}
          playoffOdds={playoffOdds}
          lotteryTeams={draftLotteryOdds}
          onExpand={expandInPlace}
        />
      </CardCollapse>
    </section>
  );
}
