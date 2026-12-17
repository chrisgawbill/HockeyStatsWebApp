import { useSeason } from '@/features/season/hooks/SeasonContext';
import {
  getRecentSeasonIds,
  formatSeasonLabel,
} from '@/features/season/utils/seasonHelper';
import ListboxSelect, {
  type ListboxSelectVariant,
} from '@/components/ListboxSelect';

interface SeasonSelectorProps {
  /** Number of recent seasons to offer by default. */
  count?: number;
  /** Optional class for host-page spacing overrides. */
  className?: string;
  /** The picker's look: the Leagues page pill, or flush with a page title. */
  variant?: ListboxSelectVariant;
}

/**
 * Listbox button over the most recent `count` seasons, wired to the shared
 * SeasonContext. Used on the Leagues page.
 * `className` lets a host page override the default standalone spacing.
 */
export default function SeasonSelector({
  count = 10,
  className,
  variant,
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
      variant={variant}
    />
  );
}
