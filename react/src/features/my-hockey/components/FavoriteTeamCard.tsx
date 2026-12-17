import { useState } from 'react';
import type { LeagueCardConfig } from '@/features/my-hockey/config/leagueCardConfig';
import { useCardTeams } from '@/features/my-hockey/hooks/useCardTeams';
import { usePlayoffOdds } from '@/features/my-hockey/hooks/usePlayoffOdds';
import FavoriteTeamSlot from '@/features/my-hockey/components/FavoriteTeamSlot';
import LeagueDataScope from '@/features/my-hockey/components/LeagueDataScope';

/** Each team's region name, in accordion order. */
const SLOT_LABELS = ['Your team', 'Your second team', 'Your third team'];

/** The region name of the team at this place in the accordion. */
function describeSlotLabel(index: number): string {
  return SLOT_LABELS[index] ?? `Your team ${index + 1}`;
}

export interface FavoriteTeamCardProps {
  /** The league the card follows, with its team limit, modes and sections. */
  config: LeagueCardConfig;
}

/**
 * One league's favorite team cards on home, as an accordion: the primary
 * (or first) favorite, then the rest in tier order up to the league's
 * limit. The first starts expanded on every visit and the others show as
 * slim strips; tapping a strip expands that team's card and collapses the
 * open one, with an animation. Exactly one is expanded; the expanded card
 * cannot be collapsed by itself. Hidden when the league's card is switched
 * off, signed out, without a favorite in the league and for a past season;
 * a team in its off-season shows nothing, so the other teams' strips stand
 * on their own. Standings and the league schedule are always the card's own
 * league's, whichever league the Leagues page has selected.
 */
export default function FavoriteTeamCard({ config }: FavoriteTeamCardProps) {
  const teams = useCardTeams(config);
  const playoffOdds = usePlayoffOdds(
    config.isEnabled && config.sections.playoffOdds && teams.length > 0,
  );
  const [chosenTriCode, setChosenTriCode] = useState<string | null>(null);
  if (!config.isEnabled || teams.length === 0) return null;

  const expandedTriCode = teams.some((team) => team.triCode === chosenTriCode)
    ? chosenTriCode
    : teams[0].triCode;
  return (
    <LeagueDataScope league={config.league}>
      {teams.map((team, index) => (
        <FavoriteTeamSlot
          key={team.triCode}
          team={team}
          config={config}
          label={describeSlotLabel(index)}
          isExpanded={team.triCode === expandedTriCode}
          startsExpanded={index === 0}
          playoffOdds={playoffOdds}
          onExpand={() => setChosenTriCode(team.triCode)}
        />
      ))}
    </LeagueDataScope>
  );
}
