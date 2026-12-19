/**
 * The NHL draft lottery date of each season, by season id, as a local
 * calendar date. No NHL API field marks the lottery as run, so this table is
 * the source; add each new season's date when the league announces it.
 */
export const DRAFT_LOTTERY_DATES: Record<string, string> = {
  '20232024': '2024-05-07',
  '20242025': '2025-05-05',
  // Confirm each season once the league announces the date.
  '20252026': '2026-05-05',
};

/**
 * The draft lottery date (YYYY-MM-DD) for a season id such as "20252026".
 * A season missing from the table falls back to June 1 of the season's end
 * year, after any lottery the league has held, so a missed update keeps the
 * card a little longer rather than hiding it early.
 */
export function getDraftLotteryDate(seasonId: string): string {
  return DRAFT_LOTTERY_DATES[seasonId] ?? `${seasonId.slice(4, 8)}-06-01`;
}
