import { useId } from 'react';
import InjuryIcon from '@/components/InjuryIcon';
import type { InjuryIconKind } from '@/lib/injuryIcon';
import styles from '@/components/WhosBack.module.css';

/** One injured player, already worded by the caller. */
export interface WhosBackRow {
  key: string;
  name: string;
  /** "D · Lower body"; left out when nothing is known. */
  detail: string | null;
  /** A small icon for the injury, before the detail; left out when null. */
  icon?: InjuryIconKind | null;
  /** "Day-to-day · back in ~2 days". */
  status: string;
  /**
   * The status's leading words to tint ("Injured reserve", "Day-to-day")
   * and their tone; the rest of the line stays plain. Left out for a plain
   * line.
   */
  statusTone?: { lead: string; tone: 'serious' | 'caution' } | null;
}

/** The status line, its leading status words tinted when the row has a tone. */
function StatusLine({ row }: { row: WhosBackRow }) {
  const toned = row.statusTone;
  if (!toned || !row.status.startsWith(toned.lead)) {
    return <span className={styles.status}>{row.status}</span>;
  }
  return (
    <span className={styles.status}>
      <span
        className={
          toned.tone === 'serious' ? styles.statusSerious : styles.statusCaution
        }
      >
        {toned.lead}
      </span>
      {row.status.slice(toned.lead.length)}
    </span>
  );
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
                <span className={styles.detail}>
                  {row.icon && (
                    <InjuryIcon kind={row.icon} className={styles.icon} />
                  )}
                  {row.detail}
                </span>
              )}
              <StatusLine row={row} />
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
