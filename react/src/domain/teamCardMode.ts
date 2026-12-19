/** Playoff odds (percent) above which a team's card is in playoff mode. */
const PLAYOFF_MODE_MIN_ODDS = 25;

/**
 * The favorite team card's mode; null is the neutral card. 'series' is the
 * playoffs themselves, once the team's first playoff game has started.
 */
export type TeamCardMode = 'series' | 'playoff' | 'tanking' | null;

export interface TeamCardModeFacts {
  /** Simulated playoff odds, 0-100; null when there are none. */
  playoffOdds: number | null;
  /** The standings mark the team eliminated from the playoffs. */
  isEliminated: boolean;
  /** The team's schedule holds playoff games. */
  hasPlayoffGames: boolean;
  /** One of the team's playoff games is live or final. */
  hasStartedPlayoffs: boolean;
}

/**
 * Playoff mode over 25% playoff odds, tanking mode at 25% or less, neutral
 * without odds. A team eliminated before the playoffs stays in tanking mode
 * whatever its odds, until the draft lottery hides the card. Once its first
 * playoff game starts, the card is in series mode until the off-season.
 */
export function getTeamCardMode({
  playoffOdds,
  isEliminated,
  hasPlayoffGames,
  hasStartedPlayoffs,
}: TeamCardModeFacts): TeamCardMode {
  if (hasStartedPlayoffs) return 'series';
  if (isEliminated && !hasPlayoffGames) return 'tanking';
  if (playoffOdds === null) return null;
  return playoffOdds > PLAYOFF_MODE_MIN_ODDS ? 'playoff' : 'tanking';
}
