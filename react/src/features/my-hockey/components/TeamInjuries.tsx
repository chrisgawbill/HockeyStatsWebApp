import WhosBack from '@/components/WhosBack';
import { formatUpdatedLabel } from '@/lib/dateFormat';
import { useTeamInjuries } from '@/features/my-hockey/hooks/useTeamInjuries';
import { buildWhosBackRows } from '@/features/my-hockey/utils/injuryRows';

/**
 * The favorite team card's "who's back" section: the team's injured players,
 * soonest back first. Renders nothing while loading or when the injury
 * source is down.
 */
export default function TeamInjuries({ triCode }: { triCode: string }) {
  const teamInjuries = useTeamInjuries(triCode);
  if (!teamInjuries) return null;
  return (
    <WhosBack
      rows={buildWhosBackRows(teamInjuries.players, new Date())}
      updatedLabel={formatUpdatedLabel(teamInjuries.updatedAt)}
    />
  );
}
