import { parseLocalDate } from '@/lib/dateFormat';

/** The parts of an injury the status line and order read. */
export interface InjuryTiming {
  /** `day-to-day`, `out`, `injured-reserve`, or another source's wording. */
  status: string | null;
  /** YYYY-MM-DD expected return, or null when there is no timeline. */
  expectedReturn: string | null;
}

const DAY_MS = 24 * 60 * 60 * 1000;

const STATUS_NAMES: Record<string, string> = {
  'day-to-day': 'Day-to-day',
  out: 'Out',
  'injured-reserve': 'Injured reserve',
};

/** Undated players: day-to-day first, then out, then injured reserve. */
const UNDATED_ORDER = ['day-to-day', 'out', 'injured-reserve'];

/** "Day-to-day", "Injured reserve"; an unknown status in sentence case; "Out" when missing. */
export function nameStatus(status: string | null): string {
  if (!status) return 'Out';
  const knownName = STATUS_NAMES[status];
  if (knownName) return knownName;
  const words = status.replace(/-/g, ' ');
  return words.charAt(0).toUpperCase() + words.slice(1);
}

/**
 * How a status line is tinted to scan faster: injured reserve (long-term
 * included) is serious, day-to-day is caution; other statuses stay plain.
 */
export type InjuryStatusTone = 'serious' | 'caution';

export function getInjuryStatusTone(
  status: string | null,
): InjuryStatusTone | null {
  if (status === 'day-to-day') return 'caution';
  if (status?.includes('injured-reserve')) return 'serious';
  return null;
}

/** Whole days from the local `today` to a YYYY-MM-DD date. */
function countDaysUntil(date: string, today: Date): number {
  const startOfToday = new Date(
    today.getFullYear(),
    today.getMonth(),
    today.getDate(),
  );
  return Math.round(
    (parseLocalDate(date).getTime() - startOfToday.getTime()) / DAY_MS,
  );
}

function rankUndated(status: string | null): number {
  const rank = UNDATED_ORDER.indexOf(status ?? '');
  return rank === -1 ? UNDATED_ORDER.length : rank;
}

/**
 * Soonest back first: players with an expected return by date, then the
 * rest day-to-day, out, injured reserve. Ties keep their order.
 */
export function sortSoonestBack<Injury extends InjuryTiming>(
  injuries: Injury[],
): Injury[] {
  return [...injuries].sort((first, second) => {
    if (first.expectedReturn && second.expectedReturn) {
      return first.expectedReturn.localeCompare(second.expectedReturn);
    }
    if (first.expectedReturn) return -1;
    if (second.expectedReturn) return 1;
    return rankUndated(first.status) - rankUndated(second.status);
  });
}

/**
 * The status in words with the return timing, counted in the user's local
 * days: "Day-to-day · back in ~2 days", "Out · back tomorrow", "Day-to-day",
 * "Injured reserve, no timeline".
 */
export function describeInjuryStatus(
  { status, expectedReturn }: InjuryTiming,
  today: Date,
): string {
  const statusName = nameStatus(status);
  if (!expectedReturn) {
    return status === 'day-to-day' ? statusName : `${statusName}, no timeline`;
  }
  const daysUntilBack = countDaysUntil(expectedReturn, today);
  if (daysUntilBack <= 0) return `${statusName} · due back now`;
  if (daysUntilBack === 1) return `${statusName} · back tomorrow`;
  return `${statusName} · back in ~${daysUntilBack} days`;
}
