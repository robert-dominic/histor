// @vitest-environment jsdom
// src/features/verdict/__tests__/LegendTrap.test.tsx
// The legend trap, the whole way: pin legend files with the real reducer, choose a verdict on the verdict page, close the
// case, and see "You trusted a legend." (with the sting) and then the certificate's "Legends trusted" and "Against the
// historians". A legend pinned as support counts whether the player opened its file or pinned it from the floor unread.
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import App from '@/App';
import { createEmptyInvestigationState, investigationReducer, type CaseAction } from '@/app/InvestigationProvider';
import maryCeleste from '@/cases/mary-celeste/case';
import { continuePastGate, resetPhoneGate } from '@/lib/phone-gate';
import { onStoryEvent, type StoryEvent } from '@/lib/story-events';
import { stubMatchMedia } from '@/test/match-media';
import gsap from 'gsap';

vi.setConfig({ testTimeout: 20_000 });
const CASE = maryCeleste;
const legends = CASE.evidence.filter(evidence => evidence.status === 'legend');
const records = CASE.evidence.filter(evidence => evidence.status === 'record');
/** A theory the historians ruled out: choosing it is "against the historians". */
const ruledOut = CASE.theories.find(theory => theory.standing === 'rejected')!;
const supported = CASE.theories.find(theory => theory.standing === 'leading')!;

/** Plays the actions of a player through the real reducer and saves what it leaves, as the app does. */
function play(actions: CaseAction[]) {
  const state = actions.reduce((current, action) => investigationReducer(current, action, CASE), createEmptyInvestigationState());
  localStorage.setItem(`histor:case:${CASE.id}`, JSON.stringify(state));
  return state;
}
const open = (...ids: string[]): CaseAction[] => ids.map(evidenceId => ({ type: 'OPEN_EVIDENCE', evidenceId }));
const pin = (target: string, ...ids: string[]): CaseAction[] => ids.map(evidenceId => ({ type: 'PIN_EVIDENCE', evidenceId, target }));

/** The verdict page: choose a theory and close the case. */
function chooseAndClose(theoryId: string) {
  window.history.pushState({}, '', `/case/${CASE.id}/verdict`);
  render(<App />);
  fireEvent.click(document.querySelector<HTMLElement>(`[data-verdict="note"][data-theory-id="${theoryId}"]`)!);
  fireEvent.click(screen.getByRole('button', { name: 'Close the case' }));
  // The chosen note is stamped and rests a moment before the report: let the clock run it out.
  act(() => gsap.globalTimeline.getChildren(true, true, false).forEach(item => item.progress(1)));
}
/** Runs the scare's timeline to its end, as the clock would. */
function endTheScare() {
  const scare = document.querySelector<HTMLElement>('[data-scare]')!;
  const timeline = gsap.getTweensOf(scare)[0].parent as gsap.core.Timeline;
  act(() => {
    timeline.progress(1);
  });
}
const certificate = () => document.querySelector('[aria-label^="Histor case file"]')?.getAttribute('aria-label') ?? '';

beforeEach(() => {
  continuePastGate();
  localStorage.clear();
  sessionStorage.clear();
  stubMatchMedia({ reducedMotion: true });
});
afterEach(() => {
  cleanup();
  resetPhoneGate();
  vi.unstubAllGlobals();
  window.history.pushState({}, '', '/');
});

describe('the legend trap, from the pins to the certificate', () => {
  test.each([
    ['read (opened) legends', true],
    ['legends pinned from the floor, unread', false],
  ])('%s: the moment plays, then the certificate counts them and says "against the historians"', (_name, readThem) => {
    const files = records.slice(0, CASE.closeThreshold).map(file => file.id);
    const pinned = legends.slice(0, 2).map(file => file.id);
    play([...open(...files, ...(readThem ? pinned : [])), ...pin(ruledOut.id, ...pinned)]);
    const heard: StoryEvent['type'][] = [];
    const stop = onStoryEvent(event => heard.push(event.type));
    chooseAndClose(ruledOut.id);
    // The moment: "You trusted a legend."
    expect(screen.getByRole('status').textContent).toBe('You trusted a legend.');
    expect(document.querySelector('[data-reveal="root"]')).toBeNull();
    endTheScare();
    // The certificate.
    expect(certificate()).toContain('Legends trusted: 2.');
    expect(certificate()).toContain('against the historians');
    stop();
  });

  test('the sting plays with full motion', () => {
    stubMatchMedia({ reducedMotion: false });
    const files = records.slice(0, CASE.closeThreshold).map(file => file.id);
    const pinned = legends[0].id;
    localStorage.setItem(
      `histor:case:${CASE.id}`,
      JSON.stringify({ opened: [...files, pinned], pins: { [pinned]: supported.id }, verdict: supported.id })
    );
    const heard: StoryEvent['type'][] = [];
    const stop = onStoryEvent(event => heard.push(event.type));
    window.history.pushState({ usr: { fresh: true }, key: 'closing-sting', idx: 0 }, '', `/case/${CASE.id}/report`);
    render(<App />);
    const scare = document.querySelector<HTMLElement>('[data-scare]')!;
    act(() => {
      (gsap.getTweensOf(scare)[0].parent as gsap.core.Timeline).progress(1);
    });
    expect(heard).toContain('jump-sting');
    expect(certificate()).toContain('Legends trusted: 1.');
    stop();
  });

  test('a legend pinned to "None of them" is not trusted, so there is no moment', () => {
    const files = records.slice(0, CASE.closeThreshold).map(file => file.id);
    play([...open(...files), ...pin('none', legends[0].id)]);
    chooseAndClose(supported.id);
    expect(document.querySelector('[data-scare]')).toBeNull();
    expect(certificate()).toContain('Legends trusted: 0.');
  });
});
