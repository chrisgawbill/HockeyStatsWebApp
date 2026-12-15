import { useEffect, useRef, useState, type ReactNode } from 'react';
import styles from '@/features/my-hockey/components/FavoriteTeamCard.module.css';

export interface CardCollapseProps {
  open: boolean;
  /** Whether it is open on its first render; otherwise it opens with the animation. */
  startsOpen: boolean;
  /** Called once each time it has opened (not when it starts open). */
  onOpened?: () => void;
  children: ReactNode;
}

/**
 * Grows its content to full height when open and shrinks it to nothing when
 * closed (no motion with reduced motion). Closed content stays mounted but
 * is inert and hidden from assistive technology.
 */
export default function CardCollapse({
  open,
  startsOpen,
  onOpened,
  children,
}: CardCollapseProps) {
  const collapseRef = useRef<HTMLDivElement>(null);
  const [isOpen, setIsOpen] = useState(startsOpen);

  // One frame after mounting closed, so a newly mounted card animates open.
  useEffect(() => {
    if (open === isOpen) return;
    const frame = requestAnimationFrame(() => setIsOpen(open));
    return () => cancelAnimationFrame(frame);
  }, [open, isOpen]);

  // React 18 has no `inert` prop; set it on the element, then report an
  // opening once its content can take focus.
  const wasOpenRef = useRef(startsOpen);
  useEffect(() => {
    if (collapseRef.current) collapseRef.current.inert = !isOpen;
    if (isOpen && !wasOpenRef.current) onOpened?.();
    wasOpenRef.current = isOpen;
  }, [isOpen, onOpened]);

  return (
    <div
      ref={collapseRef}
      className={styles.collapse}
      data-open={isOpen}
      aria-hidden={!isOpen}
    >
      <div className={styles.collapseInner}>{children}</div>
    </div>
  );
}
