// @vitest-environment jsdom
// src/features/board/__tests__/ReaderMeasured.test.tsx
// With a layout (here faked: a page 600 by 200 px of content, text costing a pixel per 3 characters), the reader cuts its
// pages to what fits, the pin question and the links get sheets of their own, and nothing scrolls.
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
  test('the long file is cut into pages that each fit, and the page never scrolls', () => {
    window.history.pushState({}, '', `${BASE}/files/e-legend-survivors`);
    render(<App />);
    const pages = [...document.querySelectorAll<HTMLElement>('[data-reader-page]')];
    // Content pages, then the pin question's sheet and the links' sheet.
    expect(pages.length).toBeGreaterThanOrEqual(4);
    const notes = pages.filter(page => page.querySelector('[data-file="desk-notes"]') !== null);
    expect(notes).toHaveLength(2);
    expect(notes[0]?.textContent).toContain('Which theory does this point to?');
    expect(notes[1]?.textContent).toContain('Back to the board');
    for (const page of pages.filter(each => !notes.includes(each))) {
      const words = [...page.querySelectorAll('section:not([data-file="index-card"])')].map(section => section.textContent ?? '').join('');
      expect(words.length / 3 + 60).toBeLessThanOrEqual(ROOM_HEIGHT);
    }
    for (const paper of document.querySelectorAll<HTMLElement>('[data-file="grip"], [data-file="cover-inside"]')) {
      expect(paper.className).not.toMatch(/overflow-y-auto|thin-scroll/);
    }
    // The left page holds the file's own words only: the related files moved to the links' sheet.
    expect(document.querySelector('[data-page-side="left"] [data-file="related"]')).toBeNull();
  });
});
