import type { WhosBackRow } from '@/components/WhosBack';
import type { TeamInjury } from '@/features/my-hockey/api/injuriesApi';
import {
  describeInjuryStatus,
  getInjuryStatusTone,
  nameStatus,
  sortSoonestBack,
} from '@/domain/injuryStatus';
import { getInjuryIconKind } from '@/domain/injuryIcon';
import { formatPositionCode } from '@/domain/positionName';

/** "D · Lower Body", leaving out what is missing; null when both are. */
function describePlayer({ position, detail }: TeamInjury): string | null {
  const parts = [position ? formatPositionCode(position) : null, detail].filter(
    Boolean,
  );
  return parts.length > 0 ? parts.join(' · ') : null;
}

/**
 * The card's "who's back" rows, soonest back first. A player without a name
 * is left out, since a row cannot say who it is.
 */
export function buildWhosBackRows(
  injuries: TeamInjury[],
  today: Date,
): WhosBackRow[] {
  return sortSoonestBack(injuries)
    .filter((injury): injury is TeamInjury & { name: string } =>
      Boolean(injury.name),
    )
    .map((injury) => {
      const tone = getInjuryStatusTone(injury.status);
      return {
        key: `${injury.playerId ?? 'unmatched'}-${injury.name}`,
        name: injury.name,
        detail: describePlayer(injury),
        icon: getInjuryIconKind(injury.detail),
        status: describeInjuryStatus(injury, today),
        statusTone: tone ? { lead: nameStatus(injury.status), tone } : null,
      };
    });
}
