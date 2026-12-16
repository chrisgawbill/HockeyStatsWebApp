import { useState } from 'react';
import { useCardTeams } from '@/features/my-hockey/hooks/useCardTeams';
import { usePlayoffOdds } from '@/features/my-hockey/hooks/usePlayoffOdds';
import FavoriteTeamSlot from '@/features/my-hockey/components/FavoriteTeamSlot';

/**
 * The home page's favorite team cards, above Up next: the primary NHL
 * favorite, then the second, as an accordion. The primary starts expanded
 * on every visit; tapping the other team's collapsed card expands it and
 * collapses the first, with an animation. Exactly one is expanded; the
 * expanded card cannot be collapsed by itself. Hidden signed out, without
 * an NHL favorite and for a past season; a team in its off-season shows
 * nothing, so in the primary's off-season the second team's collapsed card
 * stands on its own.
 */
export default function FavoriteTeamCard() {
  const { primaryTeam, secondTeam } = useCardTeams();
  const playoffOdds = usePlayoffOdds(primaryTeam !== null);
  const [chosenTriCode, setChosenTriCode] = useState<string | null>(null);
  if (!primaryTeam) return null;

  const teams = secondTeam ? [primaryTeam, secondTeam] : [primaryTeam];
  const expandedTriCode = teams.some((team) => team.triCode === chosenTriCode)
    ? chosenTriCode
    : primaryTeam.triCode;
  return (
    <>
      {teams.map((team, index) => (
        <FavoriteTeamSlot
          key={team.triCode}
          team={team}
          label={index === 0 ? 'Your team' : 'Your second team'}
          isExpanded={team.triCode === expandedTriCode}
          startsExpanded={index === 0}
          playoffOdds={playoffOdds}
          onExpand={() => setChosenTriCode(team.triCode)}
        />
      ))}
    </>
  );
}
