// @vitest-environment jsdom
// No ref markup ever reaches the screen outside the reader: refs read as their labels, summaries are one whole sentence.
import { cleanup, fireEvent, render } from '@testing-library/react';
import { afterEach, describe, expect, test } from 'vitest';
import App from '@/App';
import maryCeleste from '@/cases/mary-celeste/case';
import { summaryOf } from '@/features/board/HangingTab';
import { continuePastGate } from '@/lib/phone-gate';
import { firstSentence, plainText } from '@/lib/parse-refs';
import { stubMatchMedia } from '@/test/match-media';

afterEach(cleanup);

describe('plain text', () => {
  test('a ref reads as its label; the first sentence is whole', () => {
    expect(plainText('The {{ref:dei-gratia|Dei Gratia}}, under *Capt.* Morehouse.')).toBe('The Dei Gratia, under Capt. Morehouse.');
    expect(firstSentence('The {{ref:dei-gratia|Dei Gratia}} found her. She was empty.')).toBe('The Dei Gratia found her.');
    expect(firstSentence('Captain D. Morehouse of the {{ref:dei-gratia|Dei Gratia}} boarded. Then more.')).toBe('Captain D. Morehouse of the Dei Gratia boarded.');
  });

  test('no summary of any file holds "{{"', () => {
    for (const file of maryCeleste.evidence) {
      expect(summaryOf(file)).not.toContain('{{');
      expect(summaryOf(file)).not.toContain('}}');
    }
  });
});

describe('the rendered desk', () => {
  test('with every file pinned and every slip opened, no text anywhere contains "{{"', () => {
    stubMatchMedia({ desktop: true, reducedMotion: true });
    continuePastGate();
    localStorage.clear();
    localStorage.setItem('histor:desk-guide-off:mary-celeste', '1');
    localStorage.setItem(
      `histor:case:${maryCeleste.id}`,
      JSON.stringify({ opened: maryCeleste.evidence.map(file => file.id), pins: Object.fromEntries(maryCeleste.evidence.map(file => [file.id, maryCeleste.theories[0].id])), verdict: null }),
    );
    window.history.pushState({}, '', `/case/${maryCeleste.id}/files`);
    render(<App />);
    for (const tab of document.querySelectorAll<HTMLElement>('[data-board="tab"] button')) {
      fireEvent.click(tab);
    }
    expect(document.body.textContent).not.toContain('{{');
    expect(document.querySelectorAll('[data-board="summary"]').length).toBeGreaterThan(0);
  });
});
