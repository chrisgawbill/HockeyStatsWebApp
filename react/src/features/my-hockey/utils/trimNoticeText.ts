import type { TrimNotice } from '@/features/after-action-reports/types/afterActionReport';
import { LEAGUE_LABELS } from '@/lib/league';

/** Joins names as "A", "A and B" or "A, B and C". */
export function joinNames(names: string[]): string {
  if (names.length <= 1) return names.join('');
  return `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`;
}

/**
 * The home note for a league's trimmed favorites: the per-league limit and
 * the teams kept, by name (`nameFor` falls back to the tri-code), and where
 * to swap one.
 */
export function describeTrimNotice(
  notice: Pick<TrimNotice, 'league' | 'kept'>,
  limit: number,
  nameFor: (triCode: string) => string,
): string {
  const kept = joinNames(notice.kept.map(nameFor));
  return `You can follow ${limit} teams per league; we kept ${kept} in the ${LEAGUE_LABELS[notice.league]}. To swap one, use the star on a team's page.`;
}
