import { describe, expect, test } from 'vitest';
import { CERT_LAYOUT, CERT_UNSOLVED, certCaseName, certificateLabel, certificateModel } from '@/lib/certificate';
import { markWidth } from '@/lib/brand';

const model = (name: string | undefined, rejected = false) =>
  certificateModel({ title: 'The Mary Celeste', years: '1872 – 1873', rank: 'investigator', legends: 1, verdict: { title: 'Something unnatural', rejected }, name, date: '2026-11-25' });
const words = (m: ReturnType<typeof model>) => m.texts.map(text => text.text).join(' | ');

describe('the certificate never says the case was solved', () => {
  test('no "closed the case" anywhere; the investigation ended and the case remains unsolved', () => {
    for (const name of ['Ann Lee', '', undefined]) {
      const m = model(name);
      expect(words(m)).not.toMatch(/closed/i);
      expect(certificateLabel(m)).not.toMatch(/closed/i);
      expect(m.texts.find(text => text.key === 'unsolved')?.text).toBe(CERT_UNSOLVED);
      expect(m.texts.find(text => text.key === 'investigated')?.text).toBe('investigated the Mary Celeste and filed a verdict.');
      expect(m.texts.find(text => text.key === 'ended-on')?.text).toBe('Investigation ended 25 November 2026');
    }
  });

  test('the words for a screen reader read as one sentence about the case', () => {
    expect(certificateLabel(model('Ann Lee'))).toContain('This certifies that Ann Lee investigated the Mary Celeste and filed a verdict.');
    expect(certificateLabel(model(''))).toContain('This certifies that an unnamed investigator investigated the Mary Celeste');
    expect(certificateLabel(model('Ann Lee'))).toContain('The case remains unsolved.');
  });

  test('a case whose title has no "The" keeps its name', () => {
    expect(certCaseName('D. B. Cooper')).toBe('D. B. Cooper');
    expect(certCaseName('The Princes in the Tower')).toBe('the Princes in the Tower');
  });
});

describe('the mark is the first letter of HISTOR', () => {
  test('the typed line goes on with ISTOR, starting right after the mark', () => {
    const m = model('Ann Lee');
    const kicker = m.texts.find(text => text.key === 'kicker')!;
    expect(kicker.text.startsWith('ISTOR')).toBe(true);
    expect(kicker.text).not.toMatch(/^HISTOR/);
    expect(m.mark.x).toBe(CERT_LAYOUT.left);
    // The mark ends where the word begins: no more than a few pixels between them.
    const gap = kicker.x - (m.mark.x + markWidth(m.mark.height));
    expect(gap).toBeGreaterThanOrEqual(0);
    expect(gap).toBeLessThanOrEqual(4);
  });

  test('the mark stands on the same baseline as the capitals beside it, at the same cap height', () => {
    const m = model('Ann Lee');
    const kicker = m.texts.find(text => text.key === 'kicker')!;
    const K = CERT_LAYOUT.kicker;
    const foot = m.mark.top + m.mark.height * ((730 + 22) / 792);
    expect(Math.abs(foot - (kicker.top + kicker.size * K.baseline))).toBeLessThan(0.3);
    const capH = m.mark.height * ((730 - 18) / 792);
    expect(Math.abs(capH - kicker.size * K.capHeight)).toBeLessThan(0.5);
  });
});
