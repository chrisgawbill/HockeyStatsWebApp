import { NavLink } from 'react-router-dom';
import type { PageLink } from '@/config/appRoutes';
import styles from '@/components/PillNav.module.css';

export interface PillNavProps {
  /** Accessible name of the navigation landmark. */
  label: string;
  /** The pills, in order; the one matching the current page is marked current. */
  links: readonly PageLink[];
  className?: string;
}

/**
 * A row of pill links between related pages. The current page's pill is
 * filled (`aria-current="page"`, the design system's `.ds-nav-link`); on
 * narrow screens the row scrolls sideways instead of wrapping.
 */
export default function PillNav({ label, links, className }: PillNavProps) {
  return (
    <nav aria-label={label} className={className}>
      <ul className={styles.list}>
        {links.map(({ label: linkLabel, path }) => (
          <li key={path}>
            <NavLink to={path} end className={`ds-nav-link ${styles.pill}`}>
              {linkLabel}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}
