// @vitest-environment jsdom
// src/features/dread/__tests__/JumpScare.test.tsx
// The one jump scare (dread pass, 8): after closing the case having relied on a legend: a cut to black, the ghost large
// in the centre with its "o" mouth open, the sting, the pen writing "You trusted a legend.", then the reveal. Once per completion; not at all
// for a player who trusted no legend; under reduced motion no cut and no sting, the line simply appears.
import { act, cleanup, render, screen } from '@testing-library/react';
import gsap from 'gsap';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import App from '@/App';
import maryCeleste from '@/cases/mary-celeste/case';
import JumpScare from '@/features/dread/JumpScare';
import { JUMP_SCARE, takeJumpScare } from '@/lib/jump-scare';
import { continuePastGate, resetPhoneGate } from '@/lib/phone-gate';
import { SAMPLES } from '@/lib/sound/levels';
import { onStoryEvent, type StoryEvent } from '@/lib/story-events';
import { stubMatchMedia } from '@/test/match-media';

const CASE = maryCeleste;
const legend = CASE.evidence.find(evidence => evidence.status === 'legend')!;
const others = CASE.evidence.filter(evidence => evidence.id !== legend.id).slice(0, CASE.closeThreshold);

function closeTheCase(trusted: boolean) {
  continuePastGate();
  const pins = trusted ? { [legend.id]: CASE.theories[0].id } : {};
  localStorage.setItem(`histor:case:${CASE.id}`, JSON.stringify({ opened: [legend.id, ...others.map(e => e.id)], pins, verdict: CASE.theories[0].id }));
  window.history.pushState({ usr: { fresh: true }, key: `closing-${Math.random()}`, idx: 0 }, '', `/case/${CASE.id}/report`);
  return render(<App />);
}

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
});
afterEach(() => {
  cleanup();
  resetPhoneGate();
  vi.unstubAllGlobals();
  window.history.pushState({}, '', '/');
});

describe('the jump scare', () => {
  test('relied on a legend: black, the ghost and its "o", the sting, the pen writes the line; the reveal waits for it', () => {
    stubMatchMedia();
    const heard: StoryEvent['type'][] = [];
    const stop = onStoryEvent(event => heard.push(event.type));
    closeTheCase(true);
    const scare = document.querySelector<HTMLElement>('[data-scare]')!;
    expect(scare).not.toBeNull();
    expect(scare.className).toContain('bg-black');
    // The ghost, about 30% of the screen tall, and its small dark "o" (the only place it has a mouth).
    const ghost = scare.querySelector('[data-face="svg"]')!;
    expect(ghost.getAttribute('class')).toContain('h-[30svh]');
    expect(ghost.querySelector('[data-face="mouth"]')).not.toBeNull();
    expect(gsap.getTweensOf(ghost.querySelector('[data-face="mouth"]')).length).toBeGreaterThan(0);
    expect(screen.getByRole('status').textContent).toBe(JUMP_SCARE.line);
    // The reveal waits.
    expect(document.querySelector('[data-reveal="root"]')).toBeNull();
    const timeline = gsap.getTweensOf(scare)[0].parent as gsap.core.Timeline;
    act(() => {
      timeline.progress(1);
    });
    expect(heard).toContain('jump-sting');
    expect(heard).toContain('pen');
    expect(document.querySelector('[data-scare]')).toBeNull();
    expect(document.querySelector('[data-reveal="root"]')).not.toBeNull();
    stop();
  });

  test('trusted no legend: no scare, they earned the quiet', () => {
    stubMatchMedia();
    closeTheCase(false);
    expect(document.querySelector('[data-scare]')).toBeNull();
    expect(document.querySelector('[data-reveal="root"]')).not.toBeNull();
  });

  test('once per completion: the same closing does not play it twice', () => {
    expect(takeJumpScare('closing-a')).toBe(true);
    expect(takeJumpScare('closing-a')).toBe(false);
    expect(takeJumpScare('closing-b')).toBe(true);
  });

  test('reduced motion: no cut and no sting; the line simply appears', () => {
    stubMatchMedia({ reducedMotion: true });
    const heard: StoryEvent['type'][] = [];
    const stop = onStoryEvent(event => heard.push(event.type));
    const done = vi.fn();
    render(<JumpScare onDone={done} />);
    const scare = document.querySelector<HTMLElement>('[data-scare]')!;
    const timeline = gsap.getTweensOf(scare)[0].parent as gsap.core.Timeline;
    act(() => {
      timeline.progress(1);
    });
    expect(heard).not.toContain('jump-sting');
    expect(done).toHaveBeenCalledTimes(1);
    stop();
  });

  test('the swarm: 6 to 10 tinted ghosts on threads, one eye sound for all, they rise away at the end', () => {
    stubMatchMedia();
    const heard: StoryEvent['type'][] = [];
    const stop = onStoryEvent(event => heard.push(event.type));
    render(<JumpScare onDone={vi.fn()} />);
    const scare = document.querySelector<HTMLElement>('[data-scare]')!;
    const items = [...scare.querySelectorAll<HTMLElement>('[data-swarm="item"]')];
    expect(items.length).toBeGreaterThanOrEqual(6);
    expect(items.length).toBeLessThanOrEqual(10);
    expect(items.every(item => ['sickly-green', 'dim-rust', 'cold-blue'].includes(item.dataset.look ?? ''))).toBe(true);
    expect(items.every(item => item.querySelector('div.w-px') !== null)).toBe(true);
    // Each hangs a ghost in its own look; only the centre one opens its "o".
    expect(items.every(item => item.querySelector('[data-face="svg"]')?.getAttribute('data-ghost-look') === item.dataset.look)).toBe(true);
    expect(items.every(item => item.querySelector('[data-face="mouth"]') === null)).toBe(true);
    const timeline = gsap.getTweensOf(scare)[0].parent as gsap.core.Timeline;
    act(() => {
      timeline.progress(1);
    });
    expect(heard.filter(type => type === 'eye').length).toBe(1);
    stop();
  });

  test('reduced motion: the swarm hangs still, no drop and no sway, and one eye sound', () => {
    stubMatchMedia({ reducedMotion: true });
    const heard: StoryEvent['type'][] = [];
    const stop = onStoryEvent(event => heard.push(event.type));
    render(<JumpScare onDone={vi.fn()} />);
    const items = [...document.querySelectorAll<HTMLElement>('[data-swarm="item"]')];
    expect(items.length).toBeGreaterThanOrEqual(6);
    expect(items.every(item => gsap.getTweensOf(item).length === 0)).toBe(true);
    expect(heard.filter(type => type === 'eye').length).toBe(1);
    stop();
  });

  test('the sting is the loudest file, still capped', () => {
    const loudest = Math.max(...Object.values(SAMPLES).map(sample => sample.level));
    expect(SAMPLES['jump-sting'].level).toBe(loudest);
    expect(SAMPLES['jump-sting'].level).toBeLessThanOrEqual(1);
  });
});
