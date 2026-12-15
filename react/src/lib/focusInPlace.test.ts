import { describe, expect, it, vi } from 'vitest';
import { focusInPlace } from '@/lib/focusInPlace';

/** An element with attributes and focus, enough for `focusInPlace`. */
function buildElement(attributes: Record<string, string> = {}) {
  const target = new EventTarget();
  const attributeMap = new Map(Object.entries(attributes));
  return Object.assign(target, {
    hasAttribute: (name: string) => attributeMap.has(name),
    getAttribute: (name: string) => attributeMap.get(name) ?? null,
    setAttribute: (name: string, value: string) =>
      attributeMap.set(name, value),
    removeAttribute: (name: string) => attributeMap.delete(name),
    focus: vi.fn(),
    blur: () => target.dispatchEvent(new Event('blur')),
  });
}

describe('focusInPlace', () => {
  it('focuses without scrolling and is focusable only until it loses focus', () => {
    const section = buildElement();
    focusInPlace(section as unknown as HTMLElement);
    expect(section.getAttribute('tabindex')).toBe('-1');
    expect(section.focus).toHaveBeenCalledWith({ preventScroll: true });

    section.blur();
    expect(section.hasAttribute('tabindex')).toBe(false);
  });

  it('leaves an element’s own tabindex alone', () => {
    const link = buildElement({ tabindex: '0' });
    focusInPlace(link as unknown as HTMLElement);
    link.blur();
    expect(link.getAttribute('tabindex')).toBe('0');
  });

  it('does nothing without an element', () => {
    expect(() => focusInPlace(null)).not.toThrow();
  });
});
