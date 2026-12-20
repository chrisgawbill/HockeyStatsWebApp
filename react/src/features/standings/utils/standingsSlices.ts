import { StandingsTeam } from '@/domain/standingsTeam';
import { League } from '@/config/league';

/**
 * The Eastern division that is not the Atlantic: the NHL's Metropolitan, the
 * AHL's North. The PWHL has no division buckets (its divisions are its conferences).
 */
const METRO_OR_NORTH_DIVISION: Record<League, string | null> = {
  nhl: 'Metropolitan',
  ahl: 'North',
  pwhl: null,
};

/** How many non-playoff teams carry draft lottery odds. */
const DRAFT_LOTTERY_TEAM_COUNT = 16;

/** One season's standings split into the lists the UI shows. */
export interface StandingsSlices {
  easternStandingsData: StandingsTeam[];
  westernStandingsData: StandingsTeam[];
  metroOrNorthStandings: StandingsTeam[];
  atlanticStandings: StandingsTeam[];
  centralStandings: StandingsTeam[];
  pacificStandings: StandingsTeam[];
  draftLotteryOdds: StandingsTeam[];
}

/** Every slice empty: what the UI shows before standings load or after a failure. */
export const EMPTY_STANDINGS_SLICES: StandingsSlices = {
  easternStandingsData: [],
  westernStandingsData: [],
  metroOrNorthStandings: [],
  atlanticStandings: [],
  centralStandings: [],
  pacificStandings: [],
  draftLotteryOdds: [],
};

/** One conference's teams in conference standings order. */
function listConference(allTeams: StandingsTeam[], conferenceName: string) {
  return allTeams
    .filter((team) => team.conferenceName === conferenceName)
    .sort((a, b) => a.conferenceStandingsPlace - b.conferenceStandingsPlace);
}

/** One division's teams in division standings order. */
function listDivision(allTeams: StandingsTeam[], divisionName: string) {
  return allTeams
    .filter((team) => team.divisionName === divisionName)
    .sort((a, b) => a.divisionStandingsPlace - b.divisionStandingsPlace);
}

/**
 * The teams that carry lottery odds, worst team first (highest odds; ties
 * broken by league rank).
 */
function listDraftLotteryTeams(allTeams: StandingsTeam[]) {
  return allTeams
    .filter((team) => team.draftLotteryOdds > 0)
    .sort(
      (a, b) =>
        b.draftLotteryOdds - a.draftLotteryOdds ||
        b.leagueStanding - a.leagueStanding,
    )
    .slice(0, DRAFT_LOTTERY_TEAM_COUNT);
}

/**
 * Splits a league's standings into its conferences, divisions and the draft
 * lottery list, each sorted into standings order.
 */
export function splitStandings(
  allTeams: StandingsTeam[],
  league: League,
): StandingsSlices {
  const metroOrNorthDivision = METRO_OR_NORTH_DIVISION[league];
  return {
    easternStandingsData: listConference(allTeams, 'Eastern'),
    westernStandingsData: listConference(allTeams, 'Western'),
    metroOrNorthStandings: metroOrNorthDivision
      ? listDivision(allTeams, metroOrNorthDivision)
      : [],
    atlanticStandings: listDivision(allTeams, 'Atlantic'),
    centralStandings: listDivision(allTeams, 'Central'),
    pacificStandings: listDivision(allTeams, 'Pacific'),
    draftLotteryOdds: listDraftLotteryTeams(allTeams),
  };
}
