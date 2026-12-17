import { Link } from 'react-router-dom';
import shared from '@/styles/shared.module.css';
import styles from '@/components/InvitePanel.module.css';

export interface InvitePanelProps {
  /** One short line saying what to do and what it gives. */
  message: string;
  /** The button's label, such as "Go to Leagues". */
  actionLabel: string;
  /** The page the button opens. */
  actionPath: string;
}

/** A short invitation in place of empty content: a line of text and one button that opens a page. */
export default function InvitePanel({
  message,
  actionLabel,
  actionPath,
}: InvitePanelProps) {
  return (
    <section className={`${shared.surface} ${styles.panel}`}>
      <p className={styles.message}>{message}</p>
      <Link
        to={actionPath}
        className={`ds-button ds-button-tonal ${styles.action}`}
      >
        {actionLabel}
      </Link>
    </section>
  );
}
