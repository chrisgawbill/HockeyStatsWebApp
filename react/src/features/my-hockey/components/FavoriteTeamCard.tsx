import { useState } from 'react';
import type { League } from '@/lib/league';
import { getLeagueCardConfig } from '@/lib/leagueCardConfig';
import { useCardTeams } from '@/features/my-hockey/hooks/useCardTeams';
import { usePlayoffOdds } from '@/features/my-hockey/hooks/usePlayoffOdds';
import FavoriteTeamSlot from '@/features/my-hockey/components/FavoriteTeamSlot';

/** Each slot's region name, in accordion order. */
const SLOT_LABELS = ['Your team', 'Your second team', 'Your third team'];

function getSlotLabel(index: number): string {
  return SLOT_LABELS[index] ?? `Your team ${index + 1}`;
}

export interface FavoriteTeamCardProps {
  /** The league whose favorites this accordion shows. */
  league: League;
}

/**
 * One league's favorite team cards on home, as an accordion: the primary
 * (or first) team's full card, then a collapsed card per other team, up to
 * the league's team limit (`lib/leagueCardConfig.ts`). The first starts
 * expanded on every visit; tapping a collapsed card expands it and
 * collapses the open one, with an animation. Exactly one is expanded; the
 * expanded card cannot be collapsed by itself. Hidden for a league that is
 * switched off, signed out, without a favorite in the league and for a past
 * season; a team in its off-season shows nothing, so the other teams'
 * collapsed cards stand on their own.
 */
export default function FavoriteTeamCard({ league }: FavoriteTeamCardProps) {
  const config = getLeagueCardConfig(league);
  const teams = useCardTeams(config);
  const playoffOdds = usePlayoffOdds(
    config.sections.playoffOdds && teams.length > 0,
  );
  const [chosenTriCode, setChosenTriCode] = useState<string | null>(null);
  if (teams.length === 0) return null;

  const expandedTriCode = teams.some((team) => team.triCode === chosenTriCode)
    ? chosenTriCode
    : teams[0].triCode;
  return (
    <>
      {teams.map((team, index) => (
        <FavoriteTeamSlot
          key={team.triCode}
          team={team}
          sections={config.sections}
          label={getSlotLabel(index)}
          isExpanded={team.triCode === expandedTriCode}
          startsExpanded={index === 0}
          playoffOdds={playoffOdds}
          onExpand={() => setChosenTriCode(team.triCode)}
        />
      ))}
    </>
  );
}
