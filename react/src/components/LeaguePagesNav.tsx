import PillNav from '@/components/PillNav';
import { LEAGUE_PAGE_LINKS } from '@/lib/appRoutes';

export interface LeaguePagesNavProps {
  className?: string;
}

/** The Schedule, Standings and Team list pills shown on the Leagues page and its sub-pages. */
export default function LeaguePagesNav({ className }: LeaguePagesNavProps) {
  return (
    <PillNav
      label="League pages"
      links={LEAGUE_PAGE_LINKS}
      className={className}
    />
  );
}
