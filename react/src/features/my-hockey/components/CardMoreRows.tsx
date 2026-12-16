import {
  Fragment,
  useId,
  useState,
  type MouseEvent,
  type ReactNode,
} from 'react';
import { holdInView } from '@/lib/holdInView';
import rowStyles from '@/features/my-hockey/components/CardPlayerRows.module.css';
import styles from '@/features/my-hockey/components/CardMoreRows.module.css';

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
  /**
   * Whether the rows are a ranked list that continues the shown rows' count
   * (prospects, young core); injuries are a plain list. Defaults to true.
   */
  isNumbered?: boolean;
}

/**
 * A card section's "+N more": drops the other rows open in place under the
 * shown ones (top prospects, young core, injuries), in the same row style, and "Show fewer" closes them, keeping
 * its button where it was on screen. The rows slide in, or just appear with
 * reduced motion. Nothing without items.
 */
export default function CardMoreRows<Item>({
  items,
  shownCount,
  moreLabel,
  getKey,
  renderItem,
  isNumbered = true,
}: CardMoreRowsProps<Item>) {
  const listId = useId();
  const [isExpanded, setIsExpanded] = useState(false);
  if (items.length === 0) return null;
  const MoreList = isNumbered ? 'ol' : 'ul';

  // The rows above the button go at once on "Show fewer"; the button stays put.
  const toggleRows = (event: MouseEvent<HTMLButtonElement>) => {
    if (isExpanded) holdInView(event.currentTarget, 0);
    setIsExpanded(!isExpanded);
  };
  return (
    <>
      {isExpanded && (
        <MoreList
          id={listId}
          start={isNumbered ? shownCount + 1 : undefined}
          className={`${rowStyles.prospectList} ${styles.moreRowsList}`}
        >
          {items.map((item) => (
            <Fragment key={getKey(item)}>{renderItem(item)}</Fragment>
          ))}
        </MoreList>
      )}
      <button
        type="button"
        className={styles.moreRowsToggle}
        aria-expanded={isExpanded}
        aria-controls={listId}
        onClick={toggleRows}
      >
        {isExpanded ? 'Show fewer' : moreLabel}
      </button>
    </>
  );
}
