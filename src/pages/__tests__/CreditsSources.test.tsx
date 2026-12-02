// @vitest-environment jsdom
// src/pages/__tests__/CreditsSources.test.tsx
// /credits and /sources (the fix list): every credit grouped by case, built from each case's data, with the app's own
// credits; each case's sources; the report's ⓘ links to the case's credits.
import { cleanup, render, screen, within } from '@testing-library/react';
import { existsSync, statSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, describe, expect, test } from 'vitest';
import App from '@/App';
import maryCeleste from '@/cases/mary-celeste/case';
import jackTheRipper from '@/cases/jack-the-ripper/case';
import { APP_CREDITS, caseCredits } from '@/lib/credits';
import { APP_PLAYLIST } from '@/lib/sound/app-music';
import { continuePastGate, resetPhoneGate } from '@/lib/phone-gate';
import { storyImageCredit } from '@/lib/image-credit';

function renderAt(path: string) {
  window.history.pushState({}, '', path);
  return render(<App />);
}

afterEach(() => {
  cleanup();
  resetPhoneGate();
  localStorage.clear();
  window.history.pushState({}, '', '/');
});

describe('/credits', () => {
  test('the case\'s credits from its own data, under its own anchor, then the app\'s', () => {
    renderAt('/credits');
    const group = document.getElementById(maryCeleste.id)!;
    expect(within(group).getByRole('heading', { name: maryCeleste.title })).toBeDefined();
    for (const section of maryCeleste.story) {
      if (section.image !== undefined) {
        expect(group.textContent).toContain(storyImageCredit(section.image));
      }
    }
    expect(group.textContent).toContain('Mixkit');
    const app = document.getElementById('histor')!;
    for (const { lines } of APP_CREDITS) {
      for (const line of lines) {
        expect(app.textContent).toContain(line.what);
      }
    }
    expect(app.textContent).toContain('Pixabay');
    expect(app.textContent).toContain('Special Elite');
    // The landing pictures: the sealed cases', and the Ripper's own, kept in its frame.
    for (const credit of [
      'John Tenniel, "The Nemesis of Neglect", Punch, 29 September 1888. Public domain, via Wikimedia Commons: https://commons.wikimedia.org/wiki/File:John_Tenniel_-_Punch_-_The_Nemesis_of_Neglect.jpg',
      'The ransom bills found in 1980, FBI photograph',
      'The Children of Edward, Paul Delaroche, 1830',
      'The Dancing Mania, engraving by Hendrik Hondius after Pieter Bruegel, 1642',
      'Amelia Earhart, NASA archive photograph',
    ]) {
      expect(app.textContent).toContain(credit);
    }
  });

  test('each image credit once; no case has music of its own, and every track of the app playlist is credited', () => {
    const credits = caseCredits(maryCeleste);
    const keys = credits.images.map(line => `${line.what}|${line.credit}`);
    expect(new Set(keys).size).toBe(keys.length);
    expect('music' in credits).toBe(false);
    renderAt('/credits');
    for (const track of APP_PLAYLIST) {
      expect(document.body.textContent).toContain(track.credit);
    }
  });
});

describe('/sources', () => {
  test.each([maryCeleste, jackTheRipper])('$id: the case\'s sources, grouped by case', (caseData) => {
    renderAt('/sources');
    const group = document.getElementById(caseData.id)!;
    expect(within(group).getAllByRole('listitem')).toHaveLength(caseData.sources.length);
    for (const source of caseData.sources) {
      expect(group.textContent).toContain(source.title);
    }
  });
  test('the two open cases, in archive order', () => {
    renderAt('/sources');
    expect([...document.querySelectorAll('[data-sources-case]')].map(each => each.getAttribute('data-sources-case'))).toEqual(['mary-celeste', 'jack-the-ripper']);
  });
});

describe('the report\'s ⓘ', () => {
  test('"Credits & sources" in the icon bar, linking to /credits#{caseId}', () => {
    continuePastGate();
    localStorage.setItem(
      `histor:case:${maryCeleste.id}`,
      JSON.stringify({ opened: maryCeleste.evidence.slice(0, maryCeleste.closeThreshold).map(e => e.id), pins: {}, verdict: maryCeleste.theories[0].id })
    );
    renderAt(`/case/${maryCeleste.id}/report`);
    const bar = screen.getByRole('toolbar', { name: 'Your result' });
    const link = within(bar).getByRole('link', { name: 'Credits & sources' });
    expect(link.getAttribute('href')).toBe(`/credits#${maryCeleste.id}`);
    expect(link.parentElement!.querySelector('[data-tooltip]')!.textContent).toBe('Credits & sources');
  });
});

describe('the header on /credits and /sources', () => {
  test.each(['/credits', '/sources'])('%s: the normal header, its wordmark linking to the landing, and the sound switch (the app\'s music carries on here)', path => {
    renderAt(path);
    const header = document.querySelector<HTMLElement>('[data-landing="header"]')!;
    const home = header.querySelector('a')!;
    expect(home.getAttribute('href')).toBe('/');
    expect(home.getAttribute('aria-label')).toBe('Histor, back to the archive');
    expect(home.querySelector('img')!.className).not.toContain('opacity-0');
    expect([...header.querySelectorAll('button')].map(button => button.getAttribute('data-landing'))).toEqual(['music']);
  });
});

describe('the textures (dreadful frames)', () => {
  test('/credits lists the six landing textures in their own group, each with its Pixabay author', () => {
    renderAt('/credits');
    const app = document.getElementById('histor')!;
    expect(app.textContent).toContain('Textures');
    for (const author of ['Gerd Altmann', 'BRRT', 'Clker-Free-Vector-Images', 'H G', 'OpenClipart-Vectors', 'Susann Mielke']) {
      expect(app.textContent).toContain(author);
    }
  });

  test('the textures are in the repo as sized WebP (under 200 KB) and the two SVGs; no originals', () => {
    const dir = resolve(__dirname, '../../landing/textures');
    for (const name of ['paper-old.webp', 'paper-burnt.webp', 'tear-line.webp', 'frame-torn.webp']) {
      expect(statSync(resolve(dir, name)).size, name).toBeLessThanOrEqual(200 * 1024);
    }
    for (const name of ['torn-edge.svg', 'torn-edge-landscape.svg', 'tape.svg']) {
      expect(existsSync(resolve(dir, name)), name).toBe(true);
    }
    for (const original of ['paper-old.jpg', 'paper-burnt.png', 'tear-line.png', 'frame-torn.png']) {
      expect(existsSync(resolve(dir, original)), original).toBe(false);
    }
  });
});
