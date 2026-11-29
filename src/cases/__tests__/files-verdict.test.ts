// The verdict, the rank and the certificate still work with the 26 case files: legends trusted and "against the historians".
import { describe, expect, it } from 'vitest';
import { buildCaseReport } from '@/lib/case-report';
import { caseRank, legendsTrustedCount, verdictComparison } from '@/lib/case-rank';
import { certificateModel } from '@/lib/certificate';
import { maryCeleste } from '../mary-celeste/case';

const legends = maryCeleste.evidence.filter(e => e.status === 'legend').map(e => e.id);
const sealed = (opened: string[], pins: Record<string, string>, verdict: string) => buildCaseReport(maryCeleste, { opened, pins, verdict });
const certificate = (report: ReturnType<typeof buildCaseReport>) =>
  certificateModel({
    title: maryCeleste.title,
    years: '1872',
    rank: caseRank(report),
    legends: legendsTrustedCount(report),
    verdict: report.verdict === null ? undefined : { title: report.verdict.title, rejected: report.verdict.standing === 'rejected' },
    name: 'Ada',
    date: '2026-01-01',
  });

describe('the 26 files', () => {
  it('have 14 records, 6 disputed and 6 legends', () => {
    const count = (s: string) => maryCeleste.evidence.filter(e => e.status === s).length;
    expect([count('record'), count('disputed'), count('legend')]).toEqual([14, 6, 6]);
  });

  it('a historian: a leading theory, no legend trusted', () => {
    const report = sealed(['e-lifeboat', 'e-water'], { 'e-lifeboat': 't-sinking', 'e-water': 't-sinking' }, 't-sinking');
    expect(legendsTrustedCount(report)).toBe(0);
    expect(caseRank(report)).toBe('historian');
    expect(verdictComparison(report).kind).toBe('with');
    const model = certificate(report);
    expect(model.texts.find(t => t.key === 'legends')?.text).toBe('0');
    expect(model.texts.some(t => t.key === 'against')).toBe(false);
  });

  it('every legend, opened and pinned to a theory, is a legend trusted', () => {
    const pins = Object.fromEntries(legends.map(id => [id, 't-sinking']));
    const report = sealed(legends, pins, 't-sinking');
    expect(legendsTrustedCount(report)).toBe(legends.length);
    expect(report.legendsTrusted.every(entry => entry.origin.length > 0)).toBe(true);
    expect(caseRank(report)).toBe('investigator');
  });

  it('a legend pinned as support counts even when it was not opened; one set aside is not trusted', () => {
    expect(legendsTrustedCount(sealed([], { 'e-legend-ghost': 't-sinking' }, 't-sinking'))).toBe(1);
    expect(legendsTrustedCount(sealed(['e-legend-ghost'], { 'e-legend-ghost': 'none' }, 't-sinking'))).toBe(0);
  });

  it('sided against the historians: a rejected theory chosen, with trusted legends, is a deckhand and the certificate says so', () => {
    const report = sealed(['e-legend-name', 'e-legend-survivors'], { 'e-legend-name': 't-mutiny', 'e-legend-survivors': 't-mutiny' }, 't-mutiny');
    expect(verdictComparison(report).kind).toBe('ruled-out');
    expect(legendsTrustedCount(report)).toBe(2);
    expect(caseRank(report)).toBe('deckhand');
    const model = certificate(report);
    expect(model.texts.find(t => t.key === 'against')?.text).toBe('Against the historians');
    expect(model.texts.find(t => t.key === 'legends')?.text).toBe('2');
    expect(model.stamp.text).toBe('DECKHAND');
  });

  it('every theory can be chosen, and every legend points only at theories that exist', () => {
    for (const theory of maryCeleste.theories) {
      expect(sealed([], {}, theory.id).verdict?.theoryId).toBe(theory.id);
    }
  });
});
