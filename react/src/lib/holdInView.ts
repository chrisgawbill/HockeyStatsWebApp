/** Space kept between the sticky app bar and an element brought below it. */
export const APP_BAR_GAP_PX = 8;

/**
 * How long a hold keeps watching after the transition, so a change that
 * commits a frame or two late (a reduced-motion swap) is still caught.
 */
const SETTLE_MS = 100;

/** Layout drift smaller than this is left alone. */
const MIN_DRIFT_PX = 0.5;

let cancelCurrentHold: (() => void) | null = null;

/**
 * The viewport y of the sticky app bar's bottom edge, or 0 without an app
 * bar, so content scrolled to the top of the page is not hidden under it.
 */
export function findStickyAppBarBottom(): number {
  const appBar = document.querySelector('.ds-app-bar');
  return appBar ? Math.max(0, appBar.getBoundingClientRect().bottom) : 0;
}

/**
 * The longest transition on the element, in milliseconds ("0.25s" → 250);
 * 0 without one or under reduced motion's `transition: none`.
 */
export function readTransitionMs(element: Element | null): number {
  if (!element) return 0;
  const durations = getComputedStyle(element)
    .transitionDuration.split(',')
    .map((duration) => {
      const seconds = parseFloat(duration);
      if (Number.isNaN(seconds)) return 0;
      return duration.trim().endsWith('ms') ? seconds : seconds * 1000;
    });
  return Math.max(0, ...durations);
}

/**
 * Watches every element laid out before this one (the earlier siblings of it
 * and of each ancestor), since only their sizes move it down the page.
 */
function observeContentAbove(element: HTMLElement, observer: ResizeObserver) {
  for (
    let node: Element | null = element;
    node && node !== document.body;
    node = node.parentElement
  ) {
    for (
      let sibling = node.previousElementSibling;
      sibling;
      sibling = sibling.previousElementSibling
    ) {
      observer.observe(sibling);
    }
  }
}

/** The element's top edge from the top of the page. */
function readPageTop(element: HTMLElement): number {
  return element.getBoundingClientRect().top + window.scrollY;
}

/**
 * Keeps the element where it is on screen while the layout around it
 * changes for `durationMs` (content above it growing or shrinking), by
 * scrolling the window as much as the element moved in the page. Scrolls the
 * user does meanwhile are kept. An element partly under the sticky app bar
 * is first brought just below it. Browser scroll anchoring is off while
 * holding (`data-holding-view` on `<html>`, styled in index.css), so it does
 * not correct the same shift twice. Starting a hold
 * ends the one before, and it ends once the element leaves the page; returns
 * a function that ends this one.
 */
export function holdInView(
  element: HTMLElement,
  durationMs: number,
): () => void {
  cancelCurrentHold?.();
  if (
    typeof ResizeObserver === 'undefined' ||
    typeof requestAnimationFrame === 'undefined'
  ) {
    return () => {};
  }

  document.documentElement.dataset.holdingView = '';

  const lowestAllowedTop = findStickyAppBarBottom() + APP_BAR_GAP_PX;
  const viewportTop = element.getBoundingClientRect().top;
  if (viewportTop < lowestAllowedTop) {
    window.scrollBy({
      top: viewportTop - lowestAllowedTop,
      behavior: 'instant',
    });
  }
  let lastPageTop = readPageTop(element);

  const followElement = () => {
    // The page it was on is gone (such as after Back); nothing to hold.
    if (!element.isConnected) {
      cancel();
      return;
    }
    const pageTop = readPageTop(element);
    const drift = pageTop - lastPageTop;
    if (Math.abs(drift) < MIN_DRIFT_PX) return;
    lastPageTop = pageTop;
    window.scrollBy({ top: drift, behavior: 'instant' });
  };

  // ResizeObserver runs after layout and before paint, so the shift never
  // shows; the frame loop catches a move no watched size change explains.
  const layoutObserver = new ResizeObserver(followElement);
  observeContentAbove(element, layoutObserver);
  const endsAt = performance.now() + durationMs + SETTLE_MS;
  let frame = 0;
  let isHolding = true;
  const followEachFrame = (now: number) => {
    followElement();
    if (now >= endsAt) cancel();
    else frame = requestAnimationFrame(followEachFrame);
  };
  frame = requestAnimationFrame(followEachFrame);

  function cancel() {
    if (!isHolding) return;
    isHolding = false;
    layoutObserver.disconnect();
    cancelAnimationFrame(frame);
    delete document.documentElement.dataset.holdingView;
    if (cancelCurrentHold === cancel) cancelCurrentHold = null;
  }
  cancelCurrentHold = cancel;
  return cancel;
}

/** What the fan does to take over the scroll. */
const USER_INPUT_EVENTS = ['wheel', 'touchstart', 'pointerdown', 'keydown'];

/** No scroll event for this long means a scroll has finished. */
const SCROLL_IDLE_MS = 150;

let cancelCurrentLanding: (() => void) | null = null;

/**
 * Scrolls the element to its `scroll-margin-top` position (smoothly where
 * the page scrolls smoothly), then holds it there for `holdMs` while content
 * above it finishes loading. The fan scrolling, tapping, clicking or pressing
 * a key ends it at any point, so their own scrolling is never fought. A new
 * landing replaces the one before. `onEnd` runs once when it ends, however
 * it ends; returns a function that ends it.
 */
export function scrollIntoViewAndHold(
  element: HTMLElement,
  holdMs: number,
  onEnd?: () => void,
): () => void {
  cancelCurrentLanding?.();
  let isLanding = true;
  const listening = new AbortController();
  let cancelHold = () => {};
  let timer = 0;

  // A smooth scroll is never cut short: the hold starts once it has ended
  // (`scrollend`, or no scroll event for a moment where that is missing).
  const waitForScrollEnd = () => {
    window.clearTimeout(timer);
    timer = window.setTimeout(holdLanded, SCROLL_IDLE_MS);
  };
  const scrollListening = new AbortController();
  const listenOptions = { passive: true, signal: scrollListening.signal };
  window.addEventListener('scroll', waitForScrollEnd, listenOptions);
  window.addEventListener('scrollend', holdLanded, listenOptions);
  for (const type of USER_INPUT_EVENTS) {
    window.addEventListener(type, cancel, {
      capture: true,
      passive: true,
      signal: listening.signal,
    });
  }

  function holdLanded() {
    scrollListening.abort();
    window.clearTimeout(timer);
    // Content that loaded during a smooth scroll moved the element; land on
    // it exactly before holding it there.
    element.scrollIntoView({ block: 'start', behavior: 'instant' });
    cancelHold = holdInView(element, holdMs);
    timer = window.setTimeout(cancel, holdMs + SETTLE_MS);
  }

  function cancel() {
    if (!isLanding) return;
    isLanding = false;
    scrollListening.abort();
    listening.abort();
    window.clearTimeout(timer);
    cancelHold();
    if (cancelCurrentLanding === cancel) cancelCurrentLanding = null;
    onEnd?.();
  }

  cancelCurrentLanding = cancel;
  element.scrollIntoView({ block: 'start' });
  waitForScrollEnd();
  return cancel;
}
