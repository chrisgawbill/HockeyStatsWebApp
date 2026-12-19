import { StandingsTeam } from '@/features/standings/types/standingsTeam';
import { StandingsTeamDto } from '@/features/standings/api/standingsApi';
import { localTeamList } from '@/config/teamListData';
import { teamLogoUrl } from '@/config/assetUrls';

const fallbackLogosByTeamName = Object.fromEntries(
  localTeamList.map((team) => [
    team.fullName,
    teamLogoUrl('nhl', team, 'light'),
  ]),
);

/** Adds display rounding and draft-lottery odds/trend to normalized standings. */
export function CreateLeagueStandingsArray(
  initialStandings: StandingsTeamDto[],
) {
  let leagueStandings: StandingsTeam[] = [];
  for (let i = 0; i < initialStandings.length; i++) {
    const responseTeam = initialStandings[i];
    const teamId = responseTeam.teamId;
    const name = responseTeam.name;
    const teamLogo =
      responseTeam.teamLogo || fallbackLogosByTeamName[name] || '';
    // The AHL names them "Eastern Conference" and "North Division".
    const conferenceName = responseTeam.conferenceName.replace(
      / Conference$/,
      '',
    );
    const divisionName = responseTeam.divisionName.replace(/ Division$/, '');
    const wins = responseTeam.wins;
    const losses = responseTeam.losses;
    const otLosses = responseTeam.otLosses;
    const points = responseTeam.points;
    const pointsPctg =
      Math.round((responseTeam.pointPctg ?? 0) * 100 * 100) / 100;
    const leagueStanding = responseTeam.leagueSequence;
    const conferenceStanding = responseTeam.conferenceSequence;
    const divisionStanding = responseTeam.divisionSequence;
    const wildCardRank = responseTeam.wildcardSequence;
    const clinchingIndicator = responseTeam.clinchingIndicator;

    const teamLastTenLeagueRank: number = responseTeam.leagueL10Sequence;
    const teamDraftLotteryOdds: number = getDraftLotteryOdds(leagueStanding);
    const draftLotteryOddsTrend: string = getDraftLotteryOddsTrend(
      leagueStanding,
      teamLastTenLeagueRank,
    );

    const standingsTeam: StandingsTeam = new StandingsTeam(
      teamId,
      teamLogo,
      name,
      conferenceName,
      divisionName,
      wins,
      losses,
      otLosses,
      points,
      pointsPctg,
      leagueStanding,
      conferenceStanding,
      divisionStanding,
      wildCardRank,
      clinchingIndicator,
      teamDraftLotteryOdds,
      draftLotteryOddsTrend,
    );
    leagueStandings.push(standingsTeam);
  }
  return leagueStandings;
}
/** Whether a team's lottery odds moved UP, DOWN, or stayed the SAME based on last-ten rank versus league rank. */
function getDraftLotteryOddsTrend(leagueRank: number, lastTenRank: number) {
  const currentOdds = getDraftLotteryOdds(leagueRank);
  const lastTenOdds = getDraftLotteryOdds(lastTenRank);
  if (currentOdds > lastTenOdds) {
    return 'UP';
  } else if (currentOdds < lastTenOdds) {
    return 'DOWN';
  }
  return 'SAME';
}
function getDraftLotteryOdds(leagueRank: number) {
  let draftLotteryOdds: number = 0.0;
  switch (leagueRank) {
    case 32:
      draftLotteryOdds = 18.5;
      break;
    case 31:
      draftLotteryOdds = 13.5;
      break;
    case 30:
      draftLotteryOdds = 11.5;
      break;
    case 29:
      draftLotteryOdds = 9.5;
      break;
    case 28:
      draftLotteryOdds = 8.5;
      break;
    case 27:
      draftLotteryOdds = 7.5;
      break;
    case 26:
      draftLotteryOdds = 6.5;
      break;
    case 25:
      draftLotteryOdds = 6.0;
      break;
    case 24:
      draftLotteryOdds = 5.0;
      break;
    case 23:
      draftLotteryOdds = 3.5;
      break;
    case 22:
      draftLotteryOdds = 3.0;
      break;
    case 21:
      draftLotteryOdds = 2.5;
      break;
    case 20:
      draftLotteryOdds = 2.0;
      break;
    case 19:
      draftLotteryOdds = 1.5;
      break;
    case 18:
      draftLotteryOdds = 0.5;
      break;
    case 17:
      draftLotteryOdds = 0.5;
      break;
    case 16:
      draftLotteryOdds = 0.5;
      break;
    default:
      draftLotteryOdds = 0.5;
      break;
  }
  return draftLotteryOdds;
}
