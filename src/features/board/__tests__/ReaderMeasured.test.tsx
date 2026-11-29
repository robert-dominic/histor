// @vitest-environment jsdom
// src/features/board/__tests__/ReaderMeasured.test.tsx
// With a layout (here faked: a page 600 by 200 px of content, text costing a pixel per 3 characters), the reader cuts its
// pages to what fits, and nothing scrolls.
import { cleanup, render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import App from '@/App';
import maryCeleste from '@/cases/mary-celeste/case';
import { forgetShownThisLoad } from '@/features/board/hints';
import { continuePastGate, resetPhoneGate } from '@/lib/phone-gate';

vi.setConfig({ testTimeout: 15_000 });
const BASE = `/case/${maryCeleste.id}`;
const ROOM_HEIGHT = 200;

beforeEach(() => {
  continuePastGate();
  localStorage.clear();
  localStorage.setItem('histor:desk-guide-off:mary-celeste', '1');
  localStorage.setItem(`histor:desk-hints:${maryCeleste.id}`, '1');
  forgetShownThisLoad();
  vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockImplementation(() => 600);
  vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockImplementation(() => ROOM_HEIGHT);
  // A measuring article is as tall as its text: 60px of padding and a pixel per three characters.
  vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockImplementation(function (this: HTMLElement) {
    return this.tagName === 'ARTICLE' ? 60 + Math.ceil((this.textContent ?? '').length / 3) : 0;
  });
});
afterEach(() => {
  resetPhoneGate();
  cleanup();
  vi.restoreAllMocks();
  window.history.pushState({}, '', '/');
});

describe('the reader, measured', () => {
  test('the long file is cut into sheets that each fit, and the left page holds everything else', () => {
    window.history.pushState({}, '', `${BASE}/files/e-legend-survivors`);
    render(<App />);
    const pages = [...document.querySelectorAll<HTMLElement>('[data-reader-page]')];
    expect(pages.length).toBeGreaterThanOrEqual(2);
    for (const page of pages) {
      const words = [...page.querySelectorAll('section')].map(section => section.textContent ?? '').join('');
      expect(words.length / 3 + 60).toBeLessThanOrEqual(ROOM_HEIGHT);
      expect(page.className).toContain('overflow-hidden');
    }
    // The pin, the related files and the sources are on the left page; the sheets hold only the content.
    const left = document.querySelector('[data-page-side="left"]')!;
    expect(left.querySelector('#pin-question')).not.toBeNull();
    expect(left.querySelector('[data-file="related"]')).toBeNull();
    expect(left.querySelector('nav[aria-label="Case files"]')).not.toBeNull();
    const last = pages[pages.length - 1]!;
    expect(last.querySelector('[data-file="related"]')).not.toBeNull();
    expect(left.querySelector('[data-file="index-card"]')).not.toBeNull();
    expect(document.querySelector('[data-reader-page] #pin-question')).toBeNull();
  });
});
