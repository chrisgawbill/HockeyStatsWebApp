import PillNav from '@/components/PillNav';
import { LEAGUE_PAGE_LINKS } from '@/config/appRoutes';
import styles from '@/components/LeaguePagesNav.module.css';

/**
 * The Leagues section's pill row, first in the page on the Leagues page and
 * each sub-page: Overview (back to the Leagues page), Schedule, Standings
 * and Team list, the current page marked.
 */
export default function LeaguePagesNav() {
  return (
    <PillNav
      label="League pages"
      links={LEAGUE_PAGE_LINKS}
      className={styles.nav}
    />
  );
}
