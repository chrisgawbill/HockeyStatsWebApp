import type { League } from '@/config/league';
import { ahlTeamList } from '@/config/ahlTeamListData';
import { pwhlTeamList } from '@/config/pwhlTeamListData';

/** One club in a league's local team list; AHL and PWHL clubs have a logo file but no colors. */
export interface ClubListEntry {
  id: number;
  fullName: string;
  triCode: string;
  primary?: string;
  secondary?: string;
  /** The logo's file name on the HockeyTech host; the address comes from `config/assetUrls`. */
  logoFile?: string;
}

export const localTeamList = [
  {
    id: 8,
    fullName: 'Montréal Canadiens',
    triCode: 'MTL',
    primary: '#AF1E2D',
    secondary: '#192168',
  },
  {
    id: 7,
    fullName: 'Buffalo Sabres',
    triCode: 'BUF',
    primary: '#002654',
    secondary: '#FCB514',
  },
  {
    id: 2,
    fullName: 'New York Islanders',
    triCode: 'NYI',
    primary: '#00539B',
    secondary: '#F47D30',
  },
  {
    id: 28,
    fullName: 'San Jose Sharks',
    triCode: 'SJS',
    primary: '#006D75',
    secondary: '#EA7200',
  },
  {
    id: 29,
    fullName: 'Columbus Blue Jackets',
    triCode: 'CBJ',
    primary: '#002654',
    secondary: '#CE1126',
  },
  {
    id: 5,
    fullName: 'Pittsburgh Penguins',
    triCode: 'PIT',
    primary: '#000000',
    secondary: '#FCB514',
  },
  {
    id: 13,
    fullName: 'Florida Panthers',
    triCode: 'FLA',
    primary: '#C8102E',
    secondary: '#041E42',
  },
  {
    id: 12,
    fullName: 'Carolina Hurricanes',
    triCode: 'CAR',
    primary: '#CE1126',
    secondary: '#000000',
  },
  {
    id: 54,
    fullName: 'Vegas Golden Knights',
    triCode: 'VGK',
    primary: '#333F42',
    secondary: '#B4975A',
  },
  {
    id: 25,
    fullName: 'Dallas Stars',
    triCode: 'DAL',
    primary: '#006847',
    secondary: '#111111',
  },
  {
    id: 52,
    fullName: 'Winnipeg Jets',
    triCode: 'WPG',
    primary: '#041E42',
    secondary: '#004C97',
  },
  {
    id: 14,
    fullName: 'Tampa Bay Lightning',
    triCode: 'TBL',
    primary: '#002868',
    secondary: '#FFFFFF',
  },
  {
    id: 68,
    fullName: 'Utah Mammoth',
    triCode: 'UTA',
    primary: '#010101',
    secondary: '#71AFE2',
  },
  {
    id: 18,
    fullName: 'Nashville Predators',
    triCode: 'NSH',
    primary: '#FFB81C',
    secondary: '#041E42',
  },
  {
    id: 4,
    fullName: 'Philadelphia Flyers',
    triCode: 'PHI',
    primary: '#F74902',
    secondary: '#000000',
  },
  {
    id: 1,
    fullName: 'New Jersey Devils',
    triCode: 'NJD',
    primary: '#CE1126',
    secondary: '#000000',
  },
  {
    id: 9,
    fullName: 'Ottawa Senators',
    triCode: 'OTT',
    primary: '#000000',
    secondary: '#DA1A32',
  },
  {
    id: 21,
    fullName: 'Colorado Avalanche',
    triCode: 'COL',
    primary: '#6F263D',
    secondary: '#236192',
  },
  {
    id: 55,
    fullName: 'Seattle Kraken',
    triCode: 'SEA',
    primary: '#001628',
    secondary: '#99D9D9',
  },
  {
    id: 15,
    fullName: 'Washington Capitals',
    triCode: 'WSH',
    primary: '#C8102E',
    secondary: '#041E42',
  },
  {
    id: 24,
    fullName: 'Anaheim Ducks',
    triCode: 'ANA',
    primary: '#F47A38',
    secondary: '#B9975B',
  },
  {
    id: 26,
    fullName: 'Los Angeles Kings',
    triCode: 'LAK',
    primary: '#111111',
    secondary: '#A2AAAD',
  },
  {
    id: 23,
    fullName: 'Vancouver Canucks',
    triCode: 'VAN',
    primary: '#00205B',
    secondary: '#00843D',
  },
  {
    id: 30,
    fullName: 'Minnesota Wild',
    triCode: 'MIN',
    primary: '#154734',
    secondary: '#A6192E',
  },
  {
    id: 10,
    fullName: 'Toronto Maple Leafs',
    triCode: 'TOR',
    primary: '#00205B',
    secondary: '#FFFFFF',
  },
  {
    id: 3,
    fullName: 'New York Rangers',
    triCode: 'NYR',
    primary: '#0038A8',
    secondary: '#CE1126',
  },
  {
    id: 22,
    fullName: 'Edmonton Oilers',
    triCode: 'EDM',
    primary: '#FF4C00',
    secondary: '#041E42',
  },
  {
    id: 20,
    fullName: 'Calgary Flames',
    triCode: 'CGY',
    primary: '#C8102E',
    secondary: '#F1BE48',
  },
  {
    id: 6,
    fullName: 'Boston Bruins',
    triCode: 'BOS',
    primary: '#000000',
    secondary: '#FFB81C',
  },
  {
    id: 19,
    fullName: 'St. Louis Blues',
    triCode: 'STL',
    primary: '#002F87',
    secondary: '#FCB514',
  },
  {
    id: 16,
    fullName: 'Chicago Blackhawks',
    triCode: 'CHI',
    primary: '#CF0A2C',
    secondary: '#000000',
  },
  {
    id: 17,
    fullName: 'Detroit Red Wings',
    triCode: 'DET',
    primary: '#CE1126',
    secondary: '#FFFFFF',
  },
];

/**
 * The local team list for a league, keyed by bare league value so `lib/`
 * stays free of feature types. AHL tri-codes can match NHL ones (`TOR`), so
 * team lookups always go through the league's own list.
 */
export function getTeamList(league: League): ClubListEntry[] {
  switch (league) {
    case 'nhl':
      return localTeamList;
    case 'ahl':
      return ahlTeamList;
    case 'pwhl':
      return pwhlTeamList;
  }
}
