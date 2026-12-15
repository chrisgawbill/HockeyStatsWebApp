import { useId, type ReactNode } from 'react';
import styles from '@/features/my-hockey/components/CardSection.module.css';

export interface CardSectionProps {
  /** The section's name, shown as its heading ("Top prospects"). */
  title: string;
  /** "Updated Dec 12", beside the title; left out when unknown. */
  updatedLabel?: string | null;
  /** A control beside the title, such as the young core's view toggle. */
  action?: ReactNode;
  children: ReactNode;
}

/**
 * One section of the favorite team card under a divider: its title, with an
 * "Updated …" label or a control beside it, then its content. The section is
 * named by its title for assistive technology.
 */
export default function CardSection({
  title,
  updatedLabel = null,
  action,
  children,
}: CardSectionProps) {
  const titleId = useId();
  return (
    <section className={styles.section} aria-labelledby={titleId}>
      <div className={styles.heading}>
        <h3 id={titleId} className={styles.title}>
          {title}
        </h3>
        {updatedLabel && <span className={styles.updated}>{updatedLabel}</span>}
        {action}
      </div>
      {children}
    </section>
  );
}
