// @vitest-environment jsdom
// src/features/verdict/__tests__/VerdictStraight.test.tsx
// The verdict and the report: every card sits straight (the theory notes, the rank card, the certificate preview, the
// report itself). Only the small rubber stamps keep their slight tilt.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { cleanup, render, screen } from '@testing-library/react';
import gsap from 'gsap';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import App from '@/App';
import maryCeleste from '@/cases/mary-celeste/case';
import { continuePastGate, resetPhoneGate } from '@/lib/phone-gate';
import { stubMatchMedia } from '@/test/match-media';
import type { InvestigationState } from '@/types/case';

vi.setConfig({ testTimeout: 15_000 });
const BASE = `/case/${maryCeleste.id}`;
const opened = maryCeleste.evidence.slice(0, maryCeleste.closeThreshold).map(evidence => evidence.id);

/** A rubber stamp: the shared Stamp, a `.rubber-stamp`, or the header's UNSOLVED tag. */
const isStamp = (element: Element) => element.closest('[data-stamp], .rubber-stamp, header') !== null;

function tilted(root: ParentNode): string[] {
  return [...root.querySelectorAll<HTMLElement>('*')]
    .filter(element => !isStamp(element))
    .filter(element => {
      const style = element.getAttribute('style') ?? '';
      const classes = typeof element.className === 'string' ? element.className : '';
      return /rotate(?!\s*:\s*0deg)|skew/.test(style) || /(^|\s)(md:|lg:)?-?\[?rotate|tilt/.test(classes);
    })
    .map(element => `${element.tagName} ${element.className}`);
}

beforeEach(() => {
  continuePastGate();
  localStorage.clear();
  stubMatchMedia({ reducedMotion: true, desktop: true });
  const state: InvestigationState = { opened, pins: {}, verdict: maryCeleste.theories[0].id };
  localStorage.setItem(`histor:case:${maryCeleste.id}`, JSON.stringify(state));
});
afterEach(() => {
  resetPhoneGate();
  cleanup();
  gsap.globalTimeline.clear();
  localStorage.clear();
  vi.unstubAllGlobals();
  window.history.pushState({}, '', '/');
});

describe('the verdict and the report sit straight', () => {
  test('the theory notes on the verdict page', async () => {
    window.history.pushState({}, '', `${BASE}/verdict`);
    render(<App />);
    const notes = await screen.findAllByRole('button', { pressed: false });
    expect(document.querySelectorAll('[data-verdict="note"]').length).toBe(maryCeleste.theories.length);
    expect(notes.length).toBeGreaterThan(0);
    expect(tilted(document.body)).toEqual([]);
  });

  test('the rank card, the certificate preview and the report', async () => {
    window.history.pushState({}, '', `${BASE}/report`);
    render(<App />);
    await screen.findByText('Your rank');
    expect(document.querySelector('[data-reveal="rank"]')).not.toBeNull();
    expect(document.querySelector('[data-reveal="preview"]')).not.toBeNull();
    expect(tilted(document.body)).toEqual([]);
  });

  test('no verdict or report source tilts a card', () => {
    for (const file of ['Verdict.tsx', 'VerdictReveal.tsx', 'Report.tsx', 'ReportSection.tsx', 'CardSignature.tsx']) {
      const source = readFileSync(join(process.cwd(), 'src/features/verdict', file), 'utf8');
      expect(source, file).not.toMatch(/scatter\(|--note-rotate|\[rotate:|\brotate-\d/);
    }
  });
});
