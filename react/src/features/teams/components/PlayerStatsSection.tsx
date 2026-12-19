import { useState } from 'react';
import {
  STAT_CATEGORIES,
  StatCategory,
  StatCategoryKey,
  PlayerStatLine,
  GoalieStatLine,
} from '@/features/teams/types/teamPageTypes';
import PlayerHeadshot from '@/features/favorite-players/components/PlayerHeadshot';
import FavoritePlayerStatsDialog from '@/features/favorite-players/components/FavoritePlayerStatsDialog';
import type { StatsDialogPlayer } from '@/features/favorite-players/types/favoritePlayers';
import shared from '@/styles/shared.module.css';
import styles from '@/features/teams/components/TeamPage.module.css';
import { joinClassNames } from '@/lib/joinClassNames';
import { DEFAULT_HEADSHOT_URL } from '@/domain/playerHeadshot';
import { useLeague } from '@/hooks/LeagueContext';
import { formatPercentOneDecimal, STAT_DASH } from '@/domain/statFormat';

/**
 * Common leaderboard row shape for skaters and goalies. Goalies have no
 * `position` field, so their rows use a fixed 'G' position label.
 */
interface LeaderRow {
  id: number;
  name: string;
  positionLabel: string;
  gamesPlayed: number;
  value: number | null;
  /** The skater's full stat line; null on goalie rows. */
  skater: PlayerStatLine | null;
}

/** Regular-season length used to project a leader's end-of-season total. */
const SEASON_GAMES = 82;

/** An extra right-hand column some leaderboard categories show beside the value. */
interface LeaderColumn {
  label: string;
  /** `teamGamesPlayed` is the most games any listed player has played. */
  formatValue: (row: LeaderRow, teamGamesPlayed: number) => string;
}

/** A skater's value for the chosen leaderboard category. */
function getSkaterValue(
  player: PlayerStatLine,
  key: StatCategoryKey,
): number | null {
  switch (key) {
    case 'goals':
      return player.goals;
    case 'assists':
      return player.assists;
    case 'points':
      return player.points;
    case 'plusMinus':
      return player.plusMinus;
    case 'penaltyMinutes':
      return player.penaltyMinutes;
    case 'faceoffWinPct':
      return player.faceoffWinPct;
    case 'corsiPct':
      return player.corsiPct;
    default:
      return null;
  }
}

/** A goalie's value for the chosen leaderboard category. */
function getGoalieValue(
  goalie: GoalieStatLine,
  key: StatCategoryKey,
): number | null {
  switch (key) {
    case 'savePctg':
      return goalie.savePctg;
    case 'goalsAgainstAverage':
      return goalie.goalsAgainstAverage;
    default:
      return null;
  }
}

/** A leader's stat per game played, to two decimals ('—' with no games). */
function formatPerGame(row: LeaderRow): string {
  if (row.value === null || row.gamesPlayed === 0) return '—';
  return (row.value / row.gamesPlayed).toFixed(2);
}

/**
 * A leader's projected season-end total: their pace per team game scaled to
 * a full season, so games they missed count against the projection ('—'
 * before the team has played).
 */
function formatProjected(row: LeaderRow, teamGamesPlayed: number): string {
  if (row.value === null || teamGamesPlayed === 0) return '—';
  return String(Math.round((row.value / teamGamesPlayed) * SEASON_GAMES));
}

/** A faceoff count, or '—' when the zone totals are unavailable. */
function formatFaceoffCount(count: number | null | undefined): string {
  return count != null ? String(count) : '—';
}

const PER_GAME_COLUMN: LeaderColumn = {
  label: '/GP',
  formatValue: formatPerGame,
};

const PROJECTED_COLUMN: LeaderColumn = {
  label: 'PROJ',
  formatValue: formatProjected,
};

const OFFENSIVE_ZONE_FACEOFFS_COLUMN: LeaderColumn = {
  label: 'OZ FO',
  formatValue: (row) => formatFaceoffCount(row.skater?.offensiveZoneFaceoffs),
};

const DEFENSIVE_ZONE_FACEOFFS_COLUMN: LeaderColumn = {
  label: 'DZ FO',
  formatValue: (row) => formatFaceoffCount(row.skater?.defensiveZoneFaceoffs),
};

const SHOOTING_PCT_COLUMN: LeaderColumn = {
  label: 'S%',
  formatValue: (row) =>
    formatPercentOneDecimal(row.skater?.shootingPct ?? null),
};

/** Categories the AHL feed has no data for. */
const NHL_ONLY_CATEGORIES = new Set<StatCategoryKey>([
  'faceoffWinPct',
  'corsiPct',
]);

/** Extra columns per category; categories not listed show the value alone. */
const EXTRA_COLUMNS: Partial<Record<StatCategoryKey, LeaderColumn[]>> = {
  goals: [PER_GAME_COLUMN, PROJECTED_COLUMN, SHOOTING_PCT_COLUMN],
  assists: [PER_GAME_COLUMN, PROJECTED_COLUMN],
  points: [PER_GAME_COLUMN, PROJECTED_COLUMN],
  faceoffWinPct: [
    OFFENSIVE_ZONE_FACEOFFS_COLUMN,
    DEFENSIVE_ZONE_FACEOFFS_COLUMN,
  ],
};

/** Orders rows best-first (nulls last) and keeps the top few. */
function sortAndSlice(rows: LeaderRow[], higherIsBetter: boolean): LeaderRow[] {
  return [...rows]
    .sort((a, b) => {
      const aVal = a.value ?? -Infinity;
      const bVal = b.value ?? -Infinity;
      return higherIsBetter ? bVal - aVal : aVal - bVal;
    })
    .slice(0, 10);
}

/**
 * Builds the top-10 leaderboard for the selected category. Skater and goalie
 * categories are backed by separate arrays with different shapes and
 * max-games-played values, which `requiresMinGames` depends on.
 */
function getTopTen(
  players: PlayerStatLine[],
  goalies: GoalieStatLine[],
  category: StatCategory,
): LeaderRow[] {
  if (category.source === 'goalie') {
    let eligible = goalies.filter(
      (goalie) => getGoalieValue(goalie, category.key) !== null,
    );

    if (category.requiresMinGames) {
      const maxGP = Math.max(...goalies.map((goalie) => goalie.gamesPlayed), 0);
      const minGP = Math.min(20, Math.round(maxGP * 0.25));
      eligible = eligible.filter((goalie) => goalie.gamesPlayed >= minGP);
    }

    const rows: LeaderRow[] = eligible.map((goalie) => ({
      id: goalie.goalieId,
      name: goalie.name,
      positionLabel: 'G',
      gamesPlayed: goalie.gamesPlayed,
      value: getGoalieValue(goalie, category.key),
      skater: null,
    }));
    return sortAndSlice(rows, category.higherIsBetter);
  }

  let eligible =
    category.key === 'faceoffWinPct'
      ? players.filter(
          (player) =>
            player.faceoffWinPct !== null &&
            (player.position === 'C' ||
              player.position === 'LW' ||
              player.position === 'RW'),
        )
      : category.key === 'corsiPct'
        ? players.filter((player) => player.corsiPct !== null)
        : players;

  if (category.requiresMinGames) {
    const maxGP = Math.max(...players.map((player) => player.gamesPlayed), 0);
    const minGP = Math.min(20, Math.round(maxGP * 0.25));
    eligible = eligible.filter((player) => player.gamesPlayed >= minGP);
  }

  const rows: LeaderRow[] = eligible.map((player) => ({
    id: player.playerId,
    name: player.name,
    positionLabel: player.position,
    gamesPlayed: player.gamesPlayed,
    value: getSkaterValue(player, category.key),
    skater: player,
  }));
  return sortAndSlice(rows, category.higherIsBetter);
}

interface Props {
  players: PlayerStatLine[];
  goalies: GoalieStatLine[];
  headshotMap: Map<number, string>;
  triCode: string;
}

/**
 * Team leaders: pick a stat category and see the top players with headshots;
 * a row opens that player's season stats dialog.
 */
export default function PlayerStatsSection({
  players,
  goalies,
  headshotMap,
  triCode,
}: Props) {
  const [selectedKey, setSelectedKey] = useState<StatCategoryKey>('goals');
  const [selectedPlayer, setSelectedPlayer] =
    useState<StatsDialogPlayer | null>(null);
  const { league } = useLeague();
  const shownCategories = STAT_CATEGORIES.filter(
    (category) => league === 'nhl' || !NHL_ONLY_CATEGORIES.has(category.key),
  );

  const selectedCategory = STAT_CATEGORIES.find(
    (statCategory) => statCategory.key === selectedKey,
  )!;
  const topTen = getTopTen(players, goalies, selectedCategory);
  const teamGamesPlayed = Math.max(
    ...players.map((player) => player.gamesPlayed),
    0,
  );
  // A column the feed has no values for (such as S% from an older API) is left out.
  const extraColumns = (EXTRA_COLUMNS[selectedKey] ?? []).filter((column) =>
    topTen.some(
      (row) => column.formatValue(row, teamGamesPlayed) !== STAT_DASH,
    ),
  );

  return (
    <section className="ds-section">
      <h2 className="ds-section-title">Player Stats</h2>

      <div className={styles['player-stat-categories']}>
        {shownCategories.map((cat) => (
          <button
            key={cat.key}
            className={joinClassNames(
              'ds-tab',
              styles['player-stat-tab'],
              selectedKey === cat.key && styles.active,
            )}
            type="button"
            aria-pressed={selectedKey === cat.key}
            onClick={() => setSelectedKey(cat.key)}
          >
            {cat.shortLabel}
          </button>
        ))}
      </div>

      <div
        className={`${styles['player-stat-leaderboard']} ${shared.surface} ${shared.surfaceClip}`}
      >
        <p className={styles['player-stat-leaderboard__title']}>
          {selectedCategory.label} Leaders
        </p>
        {extraColumns.length > 0 && (
          <div className={styles['player-stat-header']} aria-hidden="true">
            <span className={styles['player-stat-header__value']}>
              {selectedCategory.shortLabel}
            </span>
            {extraColumns.map((column) => (
              <span
                key={column.label}
                className={styles['player-stat-header__extra']}
              >
                {column.label}
              </span>
            ))}
          </div>
        )}
        {topTen.map((row, index) => {
          const formatted =
            row.value !== null ? selectedCategory.format(row.value) : '—';
          return (
            <div
              key={`${row.id}-${index}`}
              className={styles['player-stat-row']}
              onClick={() =>
                setSelectedPlayer({
                  league,
                  playerId: row.id,
                  name: row.name,
                  teamTriCode: triCode,
                  position: row.positionLabel,
                  headshot: headshotMap.get(row.id) ?? null,
                })
              }
            >
              <div className={styles['player-stat-row__leading']}>
                <span className={styles['player-stat-row__rank']}>
                  #{index + 1}
                </span>
                <PlayerHeadshot
                  playerId={row.id}
                  playerName={row.name}
                  src={headshotMap.get(row.id) || DEFAULT_HEADSHOT_URL}
                  alt={row.name}
                  imgClassName={styles['player-stat-row__headshot']}
                  starSize="sm"
                  fallback={
                    <img
                      className={styles['player-stat-row__headshot']}
                      src={DEFAULT_HEADSHOT_URL}
                      alt={row.name}
                    />
                  }
                />
              </div>
              <div className={styles['player-stat-row__info']}>
                {/* A button so the row's dialog is reachable by keyboard; its click bubbles to the row. */}
                <button
                  type="button"
                  className={`${styles['player-stat-row__name']} ds-focus-outline`}
                  aria-haspopup="dialog"
                >
                  {row.name}
                </button>
                <span className={styles['player-stat-row__pos']}>
                  {row.positionLabel} · {row.gamesPlayed} GP
                </span>
              </div>
              <span className={styles['player-stat-row__value']}>
                {formatted}
              </span>
              {extraColumns.map((column) => (
                <span
                  key={column.label}
                  className={styles['player-stat-row__extra']}
                >
                  {column.formatValue(row, teamGamesPlayed)}
                </span>
              ))}
            </div>
          );
        })}
      </div>
      {selectedPlayer && (
        <FavoritePlayerStatsDialog
          player={selectedPlayer}
          onClose={() => setSelectedPlayer(null)}
        />
      )}
    </section>
  );
}
