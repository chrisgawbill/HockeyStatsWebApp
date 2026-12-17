import { KeyboardEvent, useEffect, useId, useRef, useState } from 'react';
import styles from '@/components/ListboxSelect.module.css';

/** Down chevron for the listbox button. */
function ChevronIcon() {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <polyline points="6 9 12 15 18 9" />
    </svg>
  );
}

interface ListboxOption<T extends string> {
  label: string;
  value: T;
}

/**
 * How the control looks: `pill`, the bordered pill with its caption shown;
 * `title`, a faint borderless dropdown sized by the heading beside it, its
 * caption kept for screen readers only. Both behave the same.
 */
export type ListboxSelectVariant = 'pill' | 'title';

/** The host class for each look. */
const VARIANT_CLASSES: Record<ListboxSelectVariant, string> = {
  pill: styles['season-bar'],
  title: `${styles['season-bar']} ${styles['season-bar--title']}`,
};

interface ListboxSelectProps<T extends string> {
  /** Visible caption and accessible name of the control, such as "Season". */
  label: string;
  options: ListboxOption<T>[];
  value: T;
  onChange: (value: T) => void;
  /** Optional class for host-page spacing and theme overrides. */
  className?: string;
  /** The control's look; `pill` by default. */
  variant?: ListboxSelectVariant;
}

/**
 * Custom listbox button over `options`, generic over the value type. Used for
 * the season picker and the phone league picker.
 *
 * A native `<select>`'s open dropdown is rendered by the OS/browser and
 * can't be themed — it broke the app's dark/Aero styling with a plain
 * white popup. This renders its own listbox panel instead (styled with the
 * shared elevated-surface tier) and follows the ARIA "listbox button"
 * pattern: focus stays on the trigger button the whole time, keyboard
 * navigation moves a visual `aria-activedescendant` highlight rather than
 * DOM focus.
 */
export default function ListboxSelect<T extends string>({
  label,
  options,
  value,
  onChange,
  className,
  variant = 'pill',
}: ListboxSelectProps<T>) {
  const selectedIndex = options.findIndex((option) => option.value === value);
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(() =>
    Math.max(0, selectedIndex),
  );
  const containerRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const optionRefs = useRef<(HTMLLIElement | null)[]>([]);
  const listboxId = useId();
  const optionId = (optionIndex: number) =>
    `${listboxId}-option-${optionIndex}`;

  useEffect(() => {
    if (!open) return;
    function onPointerDown(event: PointerEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    }
    document.addEventListener('pointerdown', onPointerDown);
    return () => document.removeEventListener('pointerdown', onPointerDown);
  }, [open]);

  useEffect(() => {
    if (open) {
      optionRefs.current[activeIndex]?.scrollIntoView({ block: 'nearest' });
    }
  }, [open, activeIndex]);

  function openAt(index: number) {
    setActiveIndex(Math.max(0, Math.min(options.length - 1, index)));
    setOpen(true);
  }

  function selectOption(optionValue: T) {
    onChange(optionValue);
    setOpen(false);
    buttonRef.current?.focus();
  }

  function onButtonKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    if (!open) {
      if (
        event.key === 'ArrowDown' ||
        event.key === 'ArrowUp' ||
        event.key === 'Enter' ||
        event.key === ' '
      ) {
        event.preventDefault();
        openAt(Math.max(0, selectedIndex));
      }
      return;
    }

    switch (event.key) {
      case 'ArrowDown':
        event.preventDefault();
        setActiveIndex((currentIndex) =>
          Math.min(options.length - 1, currentIndex + 1),
        );
        break;
      case 'ArrowUp':
        event.preventDefault();
        setActiveIndex((currentIndex) => Math.max(0, currentIndex - 1));
        break;
      case 'Home':
        event.preventDefault();
        setActiveIndex(0);
        break;
      case 'End':
        event.preventDefault();
        setActiveIndex(options.length - 1);
        break;
      case 'Enter':
      case ' ':
        event.preventDefault();
        selectOption(options[activeIndex].value);
        break;
      case 'Escape':
        event.preventDefault();
        setOpen(false);
        break;
      case 'Tab':
        setOpen(false);
        break;
    }
  }

  return (
    <div
      className={
        className
          ? `${VARIANT_CLASSES[variant]} ${className}`
          : VARIANT_CLASSES[variant]
      }
      ref={containerRef}
    >
      <div className={styles['season-field']}>
        <span className={styles['season-field__label']}>{label}</span>
        <span className={styles['season-field__control']}>
          <button
            type="button"
            ref={buttonRef}
            className={styles['season-field__button']}
            aria-haspopup="listbox"
            aria-expanded={open}
            aria-controls={listboxId}
            aria-activedescendant={open ? optionId(activeIndex) : undefined}
            onClick={() => (open ? setOpen(false) : openAt(selectedIndex))}
            onKeyDown={onButtonKeyDown}
          >
            {options[selectedIndex]?.label}
          </button>
          <span className={styles['season-field__chevron']} aria-hidden="true">
            <ChevronIcon />
          </span>
        </span>
        {open && (
          <ul
            id={listboxId}
            role="listbox"
            aria-label={`Select ${label.toLowerCase()}`}
            className={`${styles['season-field__listbox']} ds-aero-surface`}
          >
            {options.map((option, optionIndex) => (
              <li
                key={option.value}
                id={optionId(optionIndex)}
                role="option"
                aria-selected={option.value === value}
                ref={(optionElement) => {
                  optionRefs.current[optionIndex] = optionElement;
                }}
                className={`${styles['season-field__option']} ${
                  optionIndex === activeIndex
                    ? styles['season-field__option--active']
                    : ''
                } ${option.value === value ? styles['season-field__option--selected'] : ''}`}
                onMouseEnter={() => setActiveIndex(optionIndex)}
                onClick={() => selectOption(option.value)}
              >
                {option.label}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
