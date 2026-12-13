import { Fragment, useId, useState, type ReactNode } from 'react';
import styles from '@/features/my-hockey/components/FavoriteTeamCard.module.css';

export interface CardMoreRowsProps<Item> {
  /** The rows past the first ones, in order. */
  items: Item[];
  /** Number of rows already shown, so the list continues its count. */
  shownCount: number;
  /** "+2 more on the roster". */
  moreLabel: string;
  getKey: (item: Item) => number | string;
  /** The row's `<li>`. */
  renderItem: (item: Item) => ReactNode;
}

/**
 * A card section's "+N more": drops the other rows open in place under the
 * shown ones, in the same row style, and "Show fewer" closes them. The rows
 * slide in, or just appear with reduced motion. Nothing without items.
 */
export default function CardMoreRows<Item>({
  items,
  shownCount,
  moreLabel,
  getKey,
  renderItem,
}: CardMoreRowsProps<Item>) {
  const listId = useId();
  const [isExpanded, setIsExpanded] = useState(false);
  if (items.length === 0) return null;
  return (
    <>
      {isExpanded && (
        <ol
          id={listId}
          start={shownCount + 1}
          className={`${styles.prospectList} ${styles.moreRowsList}`}
        >
          {items.map((item) => (
            <Fragment key={getKey(item)}>{renderItem(item)}</Fragment>
          ))}
        </ol>
      )}
      <button
        type="button"
        className={styles.moreRowsToggle}
        aria-expanded={isExpanded}
        aria-controls={listId}
        onClick={() => setIsExpanded((expanded) => !expanded)}
      >
        {isExpanded ? 'Show fewer' : moreLabel}
      </button>
    </>
  );
}
