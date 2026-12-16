import { useLocation } from 'react-router-dom';
import ListboxSelect from '@/components/ListboxSelect';
import SlidingToggle from '@/components/SlidingToggle';
import { useLeague } from '@/lib/LeagueContext';
import { useMediaQuery } from '@/lib/useMediaQuery';
import { League, getLeagueSwitchPath } from '@/lib/league';

const PHONE_QUERY = '(max-width: 576px)';

export interface LeagueToggleProps {
  /** Host class for the phone listbox; defaults to the header's glass style. */
  className?: string;
}

const LEAGUE_OPTIONS: { label: string; value: League }[] = [
  { label: 'NHL', value: 'nhl' },
  { label: 'AHL', value: 'ahl' },
  { label: 'PWHL', value: 'pwhl' },
];

/**
 * Header switch between the NHL, AHL and PWHL views of the site. Keeps the visitor
 * on the same page, or on the nearest list page when it has no twin in the
 * other league. Phones get a compact listbox pill that matches the season pill;
 * wider screens get the sliding toggle. Only one of the two is rendered.
 */
export default function LeagueToggle({
  className = 'page-header-select',
}: LeagueToggleProps = {}) {
  const { league, setLeague } = useLeague();
  const { pathname } = useLocation();
  const isPhone = useMediaQuery(PHONE_QUERY);

  /** Switches league, moving off a page the other league does not have. */
  function switchLeague(nextLeague: League) {
    setLeague(
      nextLeague,
      getLeagueSwitchPath(pathname, nextLeague) ?? pathname,
    );
  }

  if (isPhone) {
    return (
      <ListboxSelect
        label="League"
        options={LEAGUE_OPTIONS}
        value={league}
        onChange={switchLeague}
        className={className}
      />
    );
  }

  return (
    <SlidingToggle
      label="League"
      options={LEAGUE_OPTIONS}
      value={league}
      onChange={switchLeague}
    />
  );
}
