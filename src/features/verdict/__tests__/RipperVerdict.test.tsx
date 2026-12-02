// @vitest-environment jsdom
// src/features/verdict/__tests__/RipperVerdict.test.tsx
// The verdict and the certificate work for the second case through the same components: its own theories on the
// verdict, its own name on the certificate and in the shared words, and its own theory on the share link's preview
// (api/og, api/r), drawn from the share catalogue.
import { cleanup, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import App from '@/App';
import jackTheRipper from '@/cases/jack-the-ripper/case';
import { certificateInput, readOgRequest } from '../../../../api/og';
import { sharePage } from '../../../../api/r';
import { certificateModel } from '@/lib/certificate';
import { certificateFromShare } from '@/lib/certificate-from-share';
import { continuePastGate, resetPhoneGate } from '@/lib/phone-gate';
import { shareCardText } from '@/lib/share-card';
import { readShareLink, shareCopy, shareLink } from '@/lib/share-link';
import { REVEAL_COPY } from '@/lib/ui-copy';
import { stubMatchMedia } from '@/test/match-media';
import type { InvestigationState } from '@/types/case';

vi.setConfig({ testTimeout: 15_000 });
const CASE = jackTheRipper;
const BASE = `/case/${CASE.id}`;
const opened = CASE.evidence.slice(0, CASE.closeThreshold).map(evidence => evidence.id);

function renderAt(path: string, verdict: string | null) {
  const state: InvestigationState = { opened, pins: {}, verdict };
  localStorage.setItem(`histor:case:${CASE.id}`, JSON.stringify(state));
  localStorage.setItem(`histor:closed-on:${CASE.id}`, '2026-12-02');
  window.history.pushState({}, '', path);
  return render(<App />);
}
const reveal = () => document.querySelector<HTMLElement>('[data-reveal="root"]')!;

beforeEach(() => {
  continuePastGate();
  localStorage.clear();
  stubMatchMedia();
});
afterEach(() => {
  resetPhoneGate();
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  window.history.pushState({}, '', '/');
});

describe('the Ripper\'s verdict', () => {
  test('the verdict offers the case\'s six theories', () => {
    renderAt(`${BASE}/verdict`, null);
    for (const theory of CASE.theories) {
      expect(document.body.textContent, theory.id).toContain(theory.title);
    }
  });

  test('the report: historians lean toward a local man nobody noticed; a reader who chose him stands with them', () => {
    renderAt(`${BASE}/report`, 't-local');
    expect([...reveal().querySelectorAll('[data-reveal="leading"]')].map(item => item.textContent)).toEqual(['A local man nobody noticed']);
    expect(reveal().querySelector('[data-reveal="compare"]')!.textContent).toBe(REVEAL_COPY.withHistorians);
  });

  test('a ruled-out theory (the royal cover-up): its standing reason', () => {
    renderAt(`${BASE}/report`, 't-royal');
    expect(reveal().querySelector('[data-reveal="compare"]')!.textContent).toBe(REVEAL_COPY.ruledOut);
    expect(reveal().querySelector('[data-reveal="reason"]')!.textContent).toBe('Built on a story its own source admitted was a hoax.');
  });

  test('the certificate on the report names the case, and says it remains unsolved', () => {
    renderAt(`${BASE}/report`, 't-local');
    const label = reveal().querySelector('canvas')!.getAttribute('aria-label')!;
    expect(label).toContain('investigated Jack the Ripper and filed a verdict.');
    expect(label).not.toMatch(/solved it|closed the case/i);
    expect(within(document.body).queryByText(/Mary Celeste/)).toBeNull();
    expect(screen.getByRole('heading', { name: 'Case report' })).toBeDefined();
  });
});

describe('the Ripper\'s certificate and its share link', () => {
  const result = { caseId: CASE.id, name: 'Ann Lee', rank: 'historian' as const, legends: 1, theory: 't-local', date: '2026-12-02' };

  test('the certificate model: the case\'s name, its year, and "The case remains unsolved."', () => {
    const model = certificateModel({ title: CASE.title, years: '1888', rank: 'historian', legends: 1, verdict: { title: 'A local man nobody noticed', rejected: false }, name: 'Ann Lee', date: '2026-12-02' });
    const text = model.texts.map(piece => piece.text).join('\n');
    expect(text).toContain('investigated Jack the Ripper and filed a verdict.');
    expect(text).toContain('The case remains unsolved.');
    expect(text).toContain('A local man nobody noticed');
  });

  test('the shared words: "I investigated the Jack the Ripper case", never "Jack The Ripper"', () => {
    expect(shareCardText({ title: CASE.title, years: '1888', rank: 'historian', legends: 1 })).toMatch(/^I investigated the Jack the Ripper case on Histor\./);
    expect(shareCopy(result).title).toBe('Ann Lee investigated the Jack the Ripper case on Histor.');
    expect(shareCopy(result).description).toContain('The case is still unsolved.');
  });

  test('the link carries the theory and reads back', () => {
    const link = new URL(shareLink(result));
    expect(link.pathname).toBe('/r/jack-the-ripper');
    expect(readShareLink(CASE.id, link.searchParams)).toMatchObject({ caseId: CASE.id, theory: 't-local', date: '2026-12-02' });
  });

  test('the preview image (api/og) draws the Ripper\'s title, year and theory; a theory historians ruled out is marked', () => {
    const og = (theory: string) => readOgRequest(`https://histor.space/api/og?c=jack-the-ripper&n=Ann%20Lee&r=historian&l=1&t=${theory}&d=2026-12-02`)!;
    expect(certificateInput(og('t-local'))).toMatchObject({ title: 'Jack the Ripper', years: '1888', verdict: { title: 'A local man nobody noticed', rejected: false } });
    expect(certificateInput(og('t-sickert')).verdict).toEqual({ title: "The painter's secret", rejected: true });
    // The shared result page draws the same certificate.
    expect(certificateFromShare(og('t-local'))).toEqual(certificateInput(og('t-local')));
  });

  test('the shared link\'s page (api/r): its preview title and image are the Ripper\'s', () => {
    const page = sharePage(`https://histor.space/r/jack-the-ripper?n=Ann%20Lee&r=historian&l=1&t=t-local&d=2026-12-02`);
    expect(page).toContain('<meta property="og:title" content="Ann Lee investigated the Jack the Ripper case on Histor." />');
    expect(page).toMatch(/og:image" content="https:\/\/histor\.space\/api\/og\?c=jack-the-ripper&amp;[^"]*t=t-local/);
    expect(page).toContain('/result/jack-the-ripper?');
  });
});
