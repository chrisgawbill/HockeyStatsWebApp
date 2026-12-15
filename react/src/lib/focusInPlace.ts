/**
 * Moves keyboard and screen-reader focus to an element that takes no focus
 * of its own (a section the page just scrolled to, a card that just opened)
 * without scrolling. It is focusable only until it loses focus, so a later
 * click on its plain content does not focus it.
 */
export function focusInPlace(element: HTMLElement | null) {
  if (!element) return;
  if (!element.hasAttribute('tabindex')) {
    element.setAttribute('tabindex', '-1');
    element.addEventListener(
      'blur',
      () => element.removeAttribute('tabindex'),
      { once: true },
    );
  }
  element.focus({ preventScroll: true });
}
