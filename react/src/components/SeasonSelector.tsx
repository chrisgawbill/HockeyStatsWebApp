import ListboxSelect from '@/components/ListboxSelect';

interface SeasonSelectorProps {
  /** The selected season id. */
  season: string;
  /** Season ids to offer, newest first. */
  seasonIds: readonly string[];
  /** Called with the picked season id. */
  onChange: (season: string) => void;
  /** Label shown for each season id in the list. */
  formatLabel: (season: string) => string;
  /** Accessible name and visible label of the picker. */
  label?: string;
  /** Optional class for host-page spacing overrides. */
  className?: string;
}

/**
 * Keeps a deep-linked season visible even when it falls outside `seasonIds`,
 * so the controlled select always has a matching option.
 */
function withSelectedSeason(
  seasonIds: readonly string[],
  season: string,
): string[] {
  return seasonIds.includes(season)
    ? [...seasonIds]
    : [...seasonIds, season].sort((a, b) => Number(b) - Number(a));
}

/**
 * Listbox button over the given seasons. The caller owns the season state;
 * the Leagues page wires it to the app-wide season.
 * `className` lets a host page override the default standalone spacing.
 */
export default function SeasonSelector({
  season,
  seasonIds,
  onChange,
  formatLabel,
  label = 'Season',
  className,
}: SeasonSelectorProps) {
  return (
    <ListboxSelect
      label={label}
      options={withSelectedSeason(seasonIds, season).map((seasonId) => ({
        value: seasonId,
        label: formatLabel(seasonId),
      }))}
      value={season}
      onChange={onChange}
      className={className}
    />
  );
}
