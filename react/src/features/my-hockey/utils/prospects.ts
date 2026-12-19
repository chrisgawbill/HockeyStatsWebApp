import { formatPositionCode } from '@/domain/positionName';
import { formatSavePct } from '@/domain/statFormat';
import type {
  TeamProspect,
  ProspectSeason,
} from '@/features/my-hockey/api/prospectsApi';

/** How many prospects the team card lists (design decision 22). */
export const CARD_PROSPECT_COUNT = 5;
/** Most prospects the card lists with "+N more" open (Product Owner, 2026-12-13). */
export const CARD_PROSPECT_MAX = 10;

type RankedProspect = TeamProspect & { rank: number };

function hasRank(prospect: TeamProspect): prospect is RankedProspect {
  return typeof prospect.rank === 'number';
}

function compareRank(first: RankedProspect, second: RankedProspect): number {
  return first.rank - second.rank;
}

/**
 * The card's prospects in rank order: every `alwaysListed` prospect, then
 * the best of the rest by the API's `rank` up to five in all. The browser
 * never ranks: prospects without a rank are left out, so the list is empty
 * until the API ranks them (API-TEAMCARD-07).
 */
export function selectCardProspects(
  prospects: TeamProspect[],
): RankedProspect[] {
  const ranked = prospects.filter(hasRank).sort(compareRank);
  const alwaysListed = ranked.filter((prospect) => prospect.alwaysListed);
  const openSlots = Math.max(CARD_PROSPECT_COUNT - alwaysListed.length, 0);
  const best = ranked
    .filter((prospect) => !prospect.alwaysListed)
    .slice(0, openSlots);
  return [...alwaysListed, ...best].sort(compareRank);
}

/**
 * The prospects "+N more" opens: the best ranked ones not already shown, in
 * rank order, up to ten on the card in all.
 */
export function selectMoreProspects(
  prospects: TeamProspect[],
  shown: TeamProspect[],
): RankedProspect[] {
  const shownIds = new Set(shown.map((prospect) => prospect.playerId));
  return prospects
    .filter(hasRank)
    .filter((prospect) => !shownIds.has(prospect.playerId))
    .sort(compareRank)
    .slice(0, Math.max(CARD_PROSPECT_MAX - shown.length, 0));
}

/** "C · London Knights · OHL", leaving out what is missing; null when all is. */
export function formatProspectDetail({
  position,
  currentTeam,
  currentLeague,
}: TeamProspect): string | null {
  const parts = [
    position ? formatPositionCode(position) : null,
    currentTeam,
    currentLeague,
  ].filter(Boolean);
  return parts.length > 0 ? parts.join(' · ') : null;
}

/**
 * "1.4 pts/game · 24 GP" for a skater, ".915 SV% · 24 GP" for a goalie
 * ("24 GP" without a save percentage).
 */
function formatSeasonStats(
  season: ProspectSeason,
  position: string | null,
): string {
  const gamesPlayed = `${season.gamesPlayed} GP`;
  if (position === 'G') {
    return typeof season.savePct === 'number'
      ? `${formatSavePct(season.savePct)} SV% · ${gamesPlayed}`
      : gamesPlayed;
  }
  const pointsPerGame = (season.points / season.gamesPlayed).toFixed(1);
  return `${pointsPerGame} pts/game · ${gamesPlayed}`;
}

/**
 * The prospect's stat line: real stats this season when they have games,
 * else their draft slot ("No. 7 pick, 2026"); null when neither is known.
 */
export function formatProspectStatLine(prospect: TeamProspect): string | null {
  const season = prospect.currentSeason;
  if (season && season.gamesPlayed > 0) {
    return formatSeasonStats(season, prospect.position);
  }
  if (prospect.draftOverall !== null && prospect.draftYear !== null) {
    return `No. ${prospect.draftOverall} pick, ${prospect.draftYear}`;
  }
  return null;
}
