/** Playoff odds (percent) above which a team's card is in playoff mode. */
const PLAYOFF_MODE_MIN_ODDS = 25;

/** Games after which the simulated odds read as estimates, not projections. */
const PROJECTION_GAMES = 10;

/** The favorite team card's mode; null is the neutral card. */
export type TeamCardMode = 'playoff' | 'tanking' | null;

export interface TeamCardModeFacts {
  /** Simulated playoff odds, 0-100; null when there are none. */
  playoffOdds: number | null;
  /** The standings mark the team eliminated from the playoffs. */
  isEliminated: boolean;
  /** The team's schedule holds playoff games. */
  hasPlayoffGames: boolean;
}

/**
 * Playoff mode over 25% playoff odds, tanking mode at 25% or less, neutral
 * without odds. A team eliminated before the playoffs stays in tanking mode
 * whatever its odds, until the draft lottery hides the card.
 */
export function getTeamCardMode({
  playoffOdds,
  isEliminated,
  hasPlayoffGames,
}: TeamCardModeFacts): TeamCardMode {
  if (isEliminated && !hasPlayoffGames) return 'tanking';
  if (playoffOdds === null) return null;
  return playoffOdds > PLAYOFF_MODE_MIN_ODDS ? 'playoff' : 'tanking';
}

/** "Projections" through the team's 10th game, "Estimates" from its 11th. */
export function getOddsLabel(gamesPlayed: number): 'Projections' | 'Estimates' {
  return gamesPlayed <= PROJECTION_GAMES ? 'Projections' : 'Estimates';
}
