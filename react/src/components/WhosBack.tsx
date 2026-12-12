import { useId } from 'react';
import styles from '@/components/WhosBack.module.css';

/** One injured player, already worded by the caller. */
export interface WhosBackRow {
  key: string;
  name: string;
  /** "D · Lower body"; left out when nothing is known. */
  detail: string | null;
  /** "Day-to-day · back in ~2 days". */
  status: string;
}

export interface WhosBackProps {
  /** Rows in the order to show, soonest back first. */
  rows: WhosBackRow[];
  /** How many rows to list before "+N more". */
  maxRows?: number;
  /** "Updated Dec 12"; left out when unknown. */
  updatedLabel?: string | null;
}

/**
 * "Injuries" (formerly "Who's back"): a titled list of injured players with their status and
 * expected return, the first few shown and the rest counted; "No injuries"
 * when the list is empty. Shared by the favorite team card and team pages.
 */
export default function WhosBack({
  rows,
  maxRows = 3,
  updatedLabel = null,
}: WhosBackProps) {
  const titleId = useId();
  const shownRows = rows.slice(0, maxRows);
  const hiddenCount = rows.length - shownRows.length;

  return (
    <section className={styles.whosBack} aria-labelledby={titleId}>
      <div className={styles.heading}>
        <h3 id={titleId} className={styles.title}>
          Injuries
        </h3>
        {updatedLabel && <span className={styles.updated}>{updatedLabel}</span>}
      </div>
      {rows.length === 0 ? (
        <p className={styles.empty}>No injuries</p>
      ) : (
        <ul className={styles.list}>
          {shownRows.map((row) => (
            <li key={row.key} className={styles.row}>
              <span className={styles.name}>{row.name}</span>
              {row.detail && (
                <span className={styles.detail}>{row.detail}</span>
              )}
              <span className={styles.status}>{row.status}</span>
            </li>
          ))}
        </ul>
      )}
      {hiddenCount > 0 && (
        <p className={styles.more}>+{hiddenCount} more injured</p>
      )}
    </section>
  );
}
