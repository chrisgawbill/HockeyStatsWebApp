import type { ReactNode } from 'react';
import styles from '@/components/PageIntro.module.css';

export interface PageIntroProps {
  /** Small uppercase line above the title, naming the page; none when the title names it. */
  kicker?: string;
  title: ReactNode;
  /** A control that reads as part of the title, on its line (such as a season dropdown). */
  titleAside?: ReactNode;
  description?: ReactNode;
}

/** A page's opening header: kicker, the page's h1 with an optional control beside it, and an optional line under it. */
export default function PageIntro({
  kicker,
  title,
  titleAside,
  description,
}: PageIntroProps) {
  return (
    <header className={styles.header}>
      {kicker && <p className={`ds-overline ${styles.kicker}`}>{kicker}</p>}
      <div className={styles.titleLine}>
        <h1 className={styles.title}>{title}</h1>
        {titleAside}
      </div>
      {description && <p className={styles.description}>{description}</p>}
    </header>
  );
}
