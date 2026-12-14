import { parseLocalDate } from '@/lib/dateFormat';

/** A result the standings have already decided, so its odds are exact. */
export type SettledOutcome = 'certain' | 'impossible';

/** One likely first-round opponent and its share of all simulated runs. */
export interface LikelyOpponent {
  triCode: string;
  pct: number;
}

/**
 * A simulated percentage for display: "100%" or "0%" only when the standings
 * have settled it, else rounded, with "<1%" under 1 and ">99%" over 99 (a
 * simulation never proves a result, so it never shows 0 or 100 on its own).
 */
export function formatOddsPercent(
  percent: number,
  settled: SettledOutcome | null = null,
): string {
  if (settled === 'certain') return '100%';
  if (settled === 'impossible') return '0%';
  if (percent < 1) return '<1%';
  if (percent > 99) return '>99%';
  return `${Math.round(percent)}%`;
}

/**
 * The most likely first-round opponent; the API's order breaks a tie. Null
 * when the team never made the playoffs in the runs.
 */
export function pickLikelyOpponent(
  opponents: LikelyOpponent[] | undefined,
): LikelyOpponent | null {
  if (!opponents?.length) return null;
  return opponents.reduce((likeliest, opponent) =>
    opponent.pct > likeliest.pct ? opponent : likeliest,
  );
}

const SEED_NAMES: Record<number, string> = {
  1: 'Div. 1st',
  2: 'Div. 1st',
  3: 'Div. 2nd',
  4: 'Div. 2nd',
  5: 'Div. 3rd',
  6: 'Div. 3rd',
  7: 'WC1',
  8: 'WC2',
};

/**
 * The projected seed in the NHL's own playoff terms. The API numbers each
 * conference's seeds 1-8: division winners, second places, third places,
 * then the two wild cards. Null when there is no projected seed.
 */
export function describeProjectedSeed(
  projectedSeed: number | null | undefined,
): string | null {
  return projectedSeed ? (SEED_NAMES[projectedSeed] ?? null) : null;
}

const GAME_NIGHT = new Intl.DateTimeFormat('en-US', {
  weekday: 'short',
  month: 'short',
  day: 'numeric',
});

/**
 * The line under the odds: the label ("Projections" or "Estimates") and the
 * night of games the run counts through, e.g. "Estimates · updated Sat, Dec
 * 12"; only the label when the run has no date.
 */
export function describeOddsUpdate(
  oddsLabel: string,
  basedOnGamesThrough: string | undefined,
): string {
  if (!basedOnGamesThrough) return oddsLabel;
  const gameNight = GAME_NIGHT.format(parseLocalDate(basedOnGamesThrough));
  return `${oddsLabel} · updated ${gameNight}`;
}
