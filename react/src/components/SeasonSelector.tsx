import { useSeason } from '@/features/season/hooks/SeasonContext';
import {
  getRecentSeasonIds,
  formatSeasonLabel,
} from '@/features/season/utils/seasonHelper';
import ListboxSelect from '@/components/ListboxSelect';

interface SeasonSelectorProps {
  /** Number of recent seasons to offer by default. */
  count?: number;
  /** Optional class for host-page spacing overrides. */
  className?: string;
}

/**
 * Listbox button over the most recent `count` seasons, wired to the shared
 * SeasonContext. Used on the Landing, Schedule, Standings, and Team pages.
 * `className` lets a host page override the default standalone spacing.
 */
export default function SeasonSelector({
  count = 10,
  className,
}: SeasonSelectorProps) {
  const { season, setSeason } = useSeason();
  const recent = getRecentSeasonIds(count);
  /**
   * Keeps deep-linked seasons visible even when they fall outside the recent
   * default window, so the controlled select always has a matching option.
   */
  const seasons = recent.includes(season)
    ? recent
    : [...recent, season].sort((a, b) => Number(b) - Number(a));

  return (
    <ListboxSelect
      label="Season"
      options={seasons.map((seasonId) => ({
        value: seasonId,
        label: formatSeasonLabel(seasonId),
      }))}
      value={season}
      onChange={setSeason}
      className={className}
    />
  );
}
