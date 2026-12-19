import type { League } from '@/config/league';
import { FAVORITE_TEAM_RULES } from '@/config/favoriteTeamRules';
import {
  getTeamCardMode,
  type TeamCardMode,
  type TeamCardModeFacts,
} from '@/domain/teamCardMode';

/** A card mode a league can switch on; null (the neutral card) always applies. */
export type LeagueCardMode = Exclude<TeamCardMode, null>;

/** The card's optional sections, each switched on per league. */
export interface LeagueCardSections {
  /** The nightly simulated playoff odds (and the modes they drive). */
  playoffOdds: boolean;
  /** Tanking mode's draft lottery spot and link to the lottery board. */
  draftLottery: boolean;
  /** Tanking mode's top prospects. */
  prospects: boolean;
  /** Tanking mode's young core. */
  youngCore: boolean;
  /** Playoff mode's "tonight" clinch scenario strip. */
  clinchScenario: boolean;
}

/** How one league's favorite team card behaves on home. */
export interface LeagueCardConfig {
  league: League;
  /** Whether the league's card shows on home at all. */
  isEnabled: boolean;
  /** The most favorite teams the league's accordion shows. */
  teamLimit: number;
  /** Whether one team is the league's primary, open on every visit. */
  hasPrimary: boolean;
  /** The modes a team's card can be in. */
  modes: readonly LeagueCardMode[];
  sections: LeagueCardSections;
}

const NO_SECTIONS: LeagueCardSections = {
  playoffOdds: false,
  draftLottery: false,
  prospects: false,
  youngCore: false,
  clinchScenario: false,
};

/**
 * Every league's card. The team limit and primary come from the favorite
 * team rules (`config/favoriteTeamRules.ts`). AHL and PWHL use the same card
 * but are not switched on yet, and the NHL-only modes and sections stay off
 * for them.
 */
export const LEAGUE_CARD_CONFIGS: Record<League, LeagueCardConfig> = {
  nhl: {
    league: 'nhl',
    isEnabled: true,
    ...FAVORITE_TEAM_RULES.nhl,
    modes: ['series', 'playoff', 'tanking'],
    sections: {
      playoffOdds: true,
      draftLottery: true,
      prospects: true,
      youngCore: true,
      clinchScenario: true,
    },
  },
  ahl: {
    league: 'ahl',
    isEnabled: false,
    ...FAVORITE_TEAM_RULES.ahl,
    modes: [],
    sections: NO_SECTIONS,
  },
  pwhl: {
    league: 'pwhl',
    isEnabled: false,
    ...FAVORITE_TEAM_RULES.pwhl,
    modes: [],
    sections: NO_SECTIONS,
  },
};

/** The order of the leagues' cards and trim notes on home: NHL first. */
export const HOME_LEAGUE_ORDER: readonly League[] = ['nhl', 'ahl', 'pwhl'];

/** The switched-on leagues' card configs, in home order. */
export function listHomeLeagueCards(): LeagueCardConfig[] {
  return HOME_LEAGUE_ORDER.map((league) => LEAGUE_CARD_CONFIGS[league]).filter(
    (config) => config.isEnabled,
  );
}

/** The team's card mode, neutral when the league has that mode switched off. */
export function findLeagueCardMode(
  config: LeagueCardConfig,
  facts: TeamCardModeFacts,
): TeamCardMode {
  const mode = getTeamCardMode(facts);
  return mode && config.modes.includes(mode) ? mode : null;
}
