import type { League } from '@/lib/league';

/** The parts of a favorite team card a league can switch on or off. */
export interface LeagueCardSections {
  /** Nightly playoff odds: the playoff and tanking modes, the outlook row. */
  playoffOdds: boolean;
  /** The draft lottery spot and the link to the lottery board. */
  draftLottery: boolean;
  /** Top prospects in tanking mode. */
  prospects: boolean;
  /** Young core in tanking mode. */
  youngCore: boolean;
  /** Tonight's clinch scenario and the clinched look. */
  clinch: boolean;
  /** Series mode once the team's playoffs start. */
  playoffSeries: boolean;
  /** Who's back from injury. */
  injuries: boolean;
}

/** How the favorite team card works in one league. */
export interface LeagueCardConfig {
  league: League;
  /** Whether home shows this league's cards at all. */
  isEnabled: boolean;
  /** The most favorite teams the league's accordion shows. */
  teamLimit: number;
  /** Whether one team is the primary, opened first (else tier order alone). */
  hasPrimary: boolean;
  sections: LeagueCardSections;
}

/** At most this many favorite teams per league (HOME-HUB-01 decision 6). */
export const FAVORITE_TEAM_LIMIT = 3;

const NO_SECTIONS: LeagueCardSections = {
  playoffOdds: false,
  draftLottery: false,
  prospects: false,
  youngCore: false,
  clinch: false,
  playoffSeries: false,
  injuries: false,
};

/**
 * Each league's card. Only the NHL is switched on; the AHL and PWHL use the
 * same card once their sections and data are ready.
 */
const LEAGUE_CARD_CONFIGS: Record<League, LeagueCardConfig> = {
  nhl: {
    league: 'nhl',
    isEnabled: true,
    teamLimit: FAVORITE_TEAM_LIMIT,
    hasPrimary: true,
    sections: {
      playoffOdds: true,
      draftLottery: true,
      prospects: true,
      youngCore: true,
      clinch: true,
      playoffSeries: true,
      injuries: true,
    },
  },
  ahl: {
    league: 'ahl',
    isEnabled: false,
    teamLimit: FAVORITE_TEAM_LIMIT,
    hasPrimary: true,
    sections: NO_SECTIONS,
  },
  pwhl: {
    league: 'pwhl',
    isEnabled: false,
    teamLimit: FAVORITE_TEAM_LIMIT,
    hasPrimary: true,
    sections: NO_SECTIONS,
  },
};

/** The favorite team card's settings for a league. */
export function getLeagueCardConfig(league: League): LeagueCardConfig {
  return LEAGUE_CARD_CONFIGS[league];
}
