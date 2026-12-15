import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  APP_BAR_GAP_PX,
  holdInView,
  readTransitionMs,
  scrollIntoViewAndHold,
} from '@/lib/holdInView';

/** Where an element's `scroll-margin-top` puts it on screen in these tests. */
const LANDED_TOP = 100;

/** A page with a sticky app bar and one element, laid out by hand. */
function setUpPage({
  elementPageTop,
  scrollY,
  appBarBottom = 60,
}: {
  elementPageTop: number;
  scrollY: number;
  appBarBottom?: number | null;
}) {
  const page = { elementPageTop, scrollY };
  const rootDataset: DOMStringMap = {};
  const observers = new Set<() => void>();
  const body = {};
  const frames = new Map<number, FrameRequestCallback>();
  let nextFrame = 1;
  let now = 0;

  const scrollBy = vi.fn(({ top }: ScrollToOptions) => {
    page.scrollY += top ?? 0;
  });
  const fakeWindow = Object.assign(new EventTarget(), {
    scrollBy,
    setTimeout: (callback: () => void, delay: number) =>
      setTimeout(callback, delay),
    clearTimeout: (timer: number) => clearTimeout(timer),
  });
  Object.defineProperty(fakeWindow, 'scrollY', { get: () => page.scrollY });
  vi.stubGlobal('window', fakeWindow);
  vi.stubGlobal('document', {
    documentElement: { dataset: rootDataset },
    body,
    querySelector: () =>
      appBarBottom === null
        ? null
        : { getBoundingClientRect: () => ({ bottom: appBarBottom }) },
  });
  vi.stubGlobal(
    'ResizeObserver',
    class {
      private readonly onResize: () => void;
      constructor(onResize: () => void) {
        this.onResize = onResize;
      }
      observe() {
        observers.add(this.onResize);
      }
      disconnect() {
        observers.delete(this.onResize);
      }
    },
  );
  vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
    frames.set(nextFrame, callback);
    return nextFrame++;
  });
  vi.stubGlobal('cancelAnimationFrame', (frame: number) =>
    frames.delete(frame),
  );
  vi.spyOn(performance, 'now').mockImplementation(() => now);

  const contentAbove = { previousElementSibling: null };
  const element = {
    isConnected: true,
    parentElement: body,
    previousElementSibling: contentAbove,
    getBoundingClientRect: () => ({ top: page.elementPageTop - page.scrollY }),
    scrollIntoView: vi.fn(() => {
      page.scrollY = page.elementPageTop - LANDED_TOP;
      fakeWindow.dispatchEvent(new Event('scroll'));
    }),
  } as unknown as HTMLElement;

  return {
    page,
    element,
    /** Whether `<html>` is marked as holding, which turns scroll anchoring off. */
    isMarkedHolding: () => 'holdingView' in rootDataset,
    scrollBy,
    /** Sends a window event, such as the fan's wheel or `scrollend`. */
    dispatch: (type: string) => fakeWindow.dispatchEvent(new Event(type)),
    viewportTop: () => page.elementPageTop - page.scrollY,
    /** Moves the element in the page, as a layout change above it would. */
    shiftLayout(by: number) {
      page.elementPageTop += by;
      observers.forEach((onResize) => onResize());
    },
    runFrame(at: number) {
      now = at;
      const pending = [...frames.entries()];
      frames.clear();
      pending.forEach(([, callback]) => callback(at));
    },
    isWatching: () => observers.size > 0 || frames.size > 0,
  };
}

describe('holdInView', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('scrolls by the layout drift so the element stays put on screen', () => {
    const page = setUpPage({ elementPageTop: 1200, scrollY: 1000 });
    holdInView(page.element, 250);
    expect(page.viewportTop()).toBe(200);

    page.shiftLayout(-300);
    expect(page.scrollBy).toHaveBeenLastCalledWith({
      top: -300,
      behavior: 'instant',
    });
    expect(page.viewportTop()).toBe(200);

    page.shiftLayout(40);
    page.runFrame(16);
    expect(page.viewportTop()).toBe(200);
  });

  it('leaves the fan’s own scrolling alone and skips sub-pixel drift', () => {
    const page = setUpPage({ elementPageTop: 1200, scrollY: 1000 });
    holdInView(page.element, 250);
    page.page.scrollY += 50;
    page.shiftLayout(0.2);
    page.runFrame(16);
    expect(page.scrollBy).not.toHaveBeenCalled();
  });

  it('marks the page as holding (scroll anchoring off) and clears it after', () => {
    const page = setUpPage({ elementPageTop: 1200, scrollY: 1000 });
    holdInView(page.element, 250);
    expect(page.isMarkedHolding()).toBe(true);

    page.runFrame(200);
    expect(page.isWatching()).toBe(true);
    page.runFrame(360);
    expect(page.isWatching()).toBe(false);
    expect(page.isMarkedHolding()).toBe(false);
  });

  it('stops following once cancelled', () => {
    const page = setUpPage({ elementPageTop: 1200, scrollY: 1000 });
    const cancel = holdInView(page.element, 250);
    cancel();
    page.shiftLayout(-300);
    page.runFrame(16);
    expect(page.scrollBy).not.toHaveBeenCalled();
    expect(page.isMarkedHolding()).toBe(false);
    expect(page.isWatching()).toBe(false);
  });

  it('ends the previous hold when a new one starts', () => {
    const page = setUpPage({ elementPageTop: 1200, scrollY: 1000 });
    const firstCancel = holdInView(page.element, 250);
    holdInView(page.element, 250);
    firstCancel();
    expect(page.isMarkedHolding()).toBe(true);
    page.shiftLayout(-100);
    expect(page.scrollBy).toHaveBeenCalledTimes(1);
  });

  it('brings an element under the sticky app bar just below it', () => {
    const page = setUpPage({ elementPageTop: 1020, scrollY: 1000 });
    holdInView(page.element, 250);
    expect(page.viewportTop()).toBe(60 + APP_BAR_GAP_PX);

    page.shiftLayout(-300);
    expect(page.viewportTop()).toBe(60 + APP_BAR_GAP_PX);
  });

  it('keeps an element already below the app bar where it is, and works without one', () => {
    const page = setUpPage({
      elementPageTop: 1004,
      scrollY: 1000,
      appBarBottom: null,
    });
    holdInView(page.element, 0);
    expect(page.viewportTop()).toBe(APP_BAR_GAP_PX);
    page.shiftLayout(-50);
    expect(page.viewportTop()).toBe(APP_BAR_GAP_PX);
  });

  it('ends once the element has left the page', () => {
    const page = setUpPage({ elementPageTop: 1200, scrollY: 1000 });
    holdInView(page.element, 250);
    Object.assign(page.element, { isConnected: false });
    page.shiftLayout(-300);
    expect(page.scrollBy).not.toHaveBeenCalled();
    expect(page.isWatching()).toBe(false);
    expect(page.isMarkedHolding()).toBe(false);
  });

  it('does nothing where the browser has no ResizeObserver', () => {
    const page = setUpPage({ elementPageTop: 1200, scrollY: 1000 });
    vi.stubGlobal('ResizeObserver', undefined);
    const cancel = holdInView(page.element, 250);
    expect(page.isMarkedHolding()).toBe(false);
    expect(cancel).not.toThrow();
  });
});

describe('scrollIntoViewAndHold', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('holds only once the scroll has ended, then keeps the element where it landed', () => {
    const page = setUpPage({ elementPageTop: 2000, scrollY: 0 });
    scrollIntoViewAndHold(page.element, 4000);
    expect(page.viewportTop()).toBe(LANDED_TOP);

    // Content above loads while the scroll is still going: not corrected yet.
    page.shiftLayout(150);
    expect(page.scrollBy).not.toHaveBeenCalled();

    // Once it ends it lands exactly, then follows later loads.
    page.dispatch('scrollend');
    expect(page.element.scrollIntoView).toHaveBeenLastCalledWith({
      block: 'start',
      behavior: 'instant',
    });
    expect(page.viewportTop()).toBe(LANDED_TOP);
    page.shiftLayout(180);
    expect(page.viewportTop()).toBe(LANDED_TOP);
  });

  it('starts holding after a quiet moment where scrollend never comes', () => {
    const page = setUpPage({ elementPageTop: 2000, scrollY: 0 });
    scrollIntoViewAndHold(page.element, 4000);
    vi.advanceTimersByTime(200);
    page.shiftLayout(180);
    expect(page.viewportTop()).toBe(LANDED_TOP);
  });

  it.each(['wheel', 'touchstart', 'pointerdown', 'keydown'])(
    'lets go at the fan’s %s, during the scroll or the hold',
    (inputType) => {
      const page = setUpPage({ elementPageTop: 2000, scrollY: 0 });
      scrollIntoViewAndHold(page.element, 4000);
      page.dispatch('scrollend');
      page.dispatch(inputType);
      page.shiftLayout(180);
      expect(page.viewportTop()).toBe(LANDED_TOP + 180);
      expect(page.isMarkedHolding()).toBe(false);

      const nextPage = setUpPage({ elementPageTop: 2000, scrollY: 0 });
      scrollIntoViewAndHold(nextPage.element, 4000);
      nextPage.dispatch(inputType);
      nextPage.dispatch('scrollend');
      vi.advanceTimersByTime(200);
      expect(nextPage.element.scrollIntoView).toHaveBeenCalledTimes(1);
      expect(nextPage.isWatching()).toBe(false);
    },
  );

  it('tells once when it ends: after the hold time, at the fan’s input or when replaced', () => {
    const page = setUpPage({ elementPageTop: 2000, scrollY: 0 });
    const endedByTime = vi.fn();
    scrollIntoViewAndHold(page.element, 4000, endedByTime);
    page.dispatch('scrollend');
    vi.advanceTimersByTime(4200);
    expect(endedByTime).toHaveBeenCalledTimes(1);

    const endedByInput = vi.fn();
    const cancel = scrollIntoViewAndHold(page.element, 4000, endedByInput);
    page.dispatch('wheel');
    cancel();
    expect(endedByInput).toHaveBeenCalledTimes(1);

    const replaced = vi.fn();
    scrollIntoViewAndHold(page.element, 4000, replaced);
    scrollIntoViewAndHold(page.element, 4000);
    expect(replaced).toHaveBeenCalledTimes(1);
  });

  it('ends after the hold time, and a new landing replaces the last', () => {
    const page = setUpPage({ elementPageTop: 2000, scrollY: 0 });
    scrollIntoViewAndHold(page.element, 4000);
    const cancelFirst = scrollIntoViewAndHold(page.element, 4000);
    page.dispatch('scrollend');
    expect(page.element.scrollIntoView).toHaveBeenCalledTimes(3);
    cancelFirst();

    const cancelLast = scrollIntoViewAndHold(page.element, 4000);
    page.dispatch('scrollend');
    vi.advanceTimersByTime(4200);
    page.runFrame(4200);
    expect(page.isWatching()).toBe(false);
    page.shiftLayout(180);
    expect(page.viewportTop()).toBe(LANDED_TOP + 180);
    expect(cancelLast).not.toThrow();
  });
});

describe('readTransitionMs', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('reads the longest transition in milliseconds', () => {
    const durations: Record<string, string> = {
      medium: '0.25s',
      several: '100ms, 0.3s',
      none: '0s',
    };
    vi.stubGlobal('getComputedStyle', (element: { name: string }) => ({
      transitionDuration: durations[element.name],
    }));
    const elementNamed = (name: string) => ({ name }) as unknown as Element;
    expect(readTransitionMs(elementNamed('medium'))).toBe(250);
    expect(readTransitionMs(elementNamed('several'))).toBe(300);
    expect(readTransitionMs(elementNamed('none'))).toBe(0);
    expect(readTransitionMs(null)).toBe(0);
  });
});
