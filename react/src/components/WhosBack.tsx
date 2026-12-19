import InjuryIcon from '@/components/InjuryIcon';
import type { InjuryIconKind } from '@/domain/injuryIcon';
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

/** One injured player's row: name, detail with its icon, and status. */
export function WhosBackRowItem({ row }: { row: WhosBackRow }) {
  return (
    <li className={styles.row}>
      <span className={styles.name}>{row.name}</span>
      {row.detail && (
        <span className={styles.detail}>
          {row.icon && <InjuryIcon kind={row.icon} className={styles.icon} />}
          {row.detail}
        </span>
      )}
      <StatusLine row={row} />
    </li>
  );
}

/**
 * The injured players with their status and expected return, soonest back
 * first; "No injuries" when the list is empty. Under the favorite team
 * card's "Injuries" heading (its first rows) and the team page's.
 */
export function WhosBackList({ rows }: { rows: WhosBackRow[] }) {
  if (rows.length === 0) return <p className={styles.empty}>No injuries</p>;
  return (
    <ul className={styles.list}>
      {rows.map((row) => (
        <WhosBackRowItem key={row.key} row={row} />
      ))}
    </ul>
  );
}
