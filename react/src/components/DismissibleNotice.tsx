import { useId } from 'react';
import shared from '@/styles/shared.module.css';
import styles from '@/components/DismissibleNotice.module.css';

export interface DismissibleNoticeProps {
  /** Names the notice for assistive technology, such as "NHL teams trimmed". */
  label: string;
  /** The note itself, one or two short sentences. */
  message: string;
  /** The dismiss button's label, such as "Got it". */
  dismissLabel: string;
  onDismiss: () => void;
}

/** A one-time note with a single dismiss button; the host decides when it shows. */
export default function DismissibleNotice({
  label,
  message,
  dismissLabel,
  onDismiss,
}: DismissibleNoticeProps) {
  const messageId = useId();
  return (
    <section
      className={`${shared.surface} ${styles.notice}`}
      aria-label={label}
    >
      <p id={messageId} className={styles.message}>
        {message}
      </p>
      <button
        type="button"
        className={`ds-button ds-button-tonal ${styles.dismiss}`}
        aria-describedby={messageId}
        onClick={onDismiss}
      >
        {dismissLabel}
      </button>
    </section>
  );
}
