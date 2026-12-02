// @vitest-environment jsdom
// src/features/dread/__tests__/JumpScare.test.tsx
// The one jump scare (dread pass, 8): after closing the case having relied on a legend: a cut to black; at the sting,
// the grey face flashes in, close, for as long as the scare's lid takes; then the swarm of full-length sheet ghosts
// drops on threads, the pen writes "You trusted a legend.", then the reveal. Once per completion; not at all for a
// player who trusted no legend; under reduced motion no cut, no sting and no face, the line simply appears. The face
// is the jump scare's alone, and the verdict fetches it ahead when the scare may follow.
import { act, cleanup, render, screen } from '@testing-library/react';
import { readFileSync, readdirSync } from 'node:fs';
import { join, relative } from 'node:path';
import gsap from 'gsap';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import App from '@/App';
import maryCeleste from '@/cases/mary-celeste/case';
import JumpScare from '@/features/dread/JumpScare';
import { SWARM_LOOKS } from '@/lib/face-looks';
import { GHOST_SHEET, SCARE_FACE } from '@/lib/ghost-images';
import { forgetGhostPreloads } from '@/lib/ghost-preload';
import { JUMP_SCARE, takeJumpScare } from '@/lib/jump-scare';
import { MOTION } from '@/lib/motion';
import { continuePastGate, resetPhoneGate } from '@/lib/phone-gate';
import { SAMPLES } from '@/lib/sound/levels';
import { onStoryEvent, type StoryEvent } from '@/lib/story-events';
import { stubMatchMedia } from '@/test/match-media';

const CASE = maryCeleste;
const legend = CASE.evidence.find(evidence => evidence.status === 'legend')!;
const others = CASE.evidence.filter(evidence => evidence.id !== legend.id).slice(0, CASE.closeThreshold);

/** The investigation saved: the files opened, and the legend pinned to a theory (relied on) or not. */
function saveInvestigation(trusted: boolean, verdict: string | null) {
  continuePastGate();
  const pins = trusted ? { [legend.id]: CASE.theories[0].id } : {};
  localStorage.setItem(`histor:case:${CASE.id}`, JSON.stringify({ opened: [legend.id, ...others.map(e => e.id)], pins, verdict }));
}

function closeTheCase(trusted: boolean) {
  saveInvestigation(trusted, CASE.theories[0].id);
  window.history.pushState({ usr: { fresh: true }, key: `closing-${Math.random()}`, idx: 0 }, '', `/case/${CASE.id}/report`);
  return render(<App />);
}

const opacity = (element: Element) => Number(gsap.getProperty(element, 'opacity'));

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
  test('relied on a legend: black; at the sting the grey face flashes in, close; then the swarm takes over and the pen writes; the reveal waits', () => {
    stubMatchMedia();
    closeTheCase(true);
    const scare = document.querySelector<HTMLElement>('[data-scare]')!;
    expect(scare).not.toBeNull();
    expect(scare.className).toContain('bg-black');
    // The face: the scare's own grey picture, a square as tall as the screen allows, decorative.
    const face = scare.querySelector<HTMLImageElement>('[data-scare="face"]')!;
    expect(face.getAttribute('src')).toBe(SCARE_FACE.flash.src);
    expect(face.getAttribute('alt')).toBe('');
    expect(face.closest('[aria-hidden="true"]')).not.toBeNull();
    expect(face.className).toContain('h-[min(94svh,120vw)]');
    expect(screen.getByRole('status').textContent).toBe(JUMP_SCARE.line);
    // The reveal waits.
    expect(document.querySelector('[data-reveal="root"]')).toBeNull();

    // The face comes in at the sting and holds for the lid; the swarm starts to drop only as it goes.
    const blink = MOTION['dread.blink'].duration;
    const stingAt = MOTION['dread.cut'].duration + JUMP_SCARE.beat;
    const swarmAt = stingAt + blink + MOTION['dread.lid'].duration;
    const [faceIn, faceOut] = gsap.getTweensOf(face).sort((a, b) => a.startTime() - b.startTime());
    expect(faceIn.startTime()).toBeCloseTo(stingAt, 6);
    expect(faceOut.startTime()).toBeCloseTo(swarmAt, 6);
    const items = [...scare.querySelectorAll<HTMLElement>('[data-swarm="item"]')];
    expect(Math.min(...items.flatMap(item => gsap.getTweensOf(item).map(each => each.startTime())))).toBeCloseTo(swarmAt, 6);

    // Played through: the sting with the face, the eye's breath with the swarm.
    const timeline = gsap.getTweensOf(scare)[0].parent as gsap.core.Timeline;
    act(() => {
      timeline.pause(0);
    });
    const heard: StoryEvent['type'][] = [];
    const stop = onStoryEvent(event => heard.push(event.type));
    const seek = (at: number) =>
      act(() => {
        timeline.seek(at, false);
      });
    seek(stingAt - 0.01);
    expect(heard).not.toContain('jump-sting');
    expect(opacity(face)).toBe(0);
    seek(stingAt + blink + 0.5);
    expect(heard).toContain('jump-sting');
    expect(opacity(face)).toBe(1);
    expect(heard).not.toContain('eye');
    seek(swarmAt + blink + 0.01);
    expect(opacity(face)).toBe(0);
    expect(heard).toContain('eye');
    act(() => {
      timeline.progress(1);
    });
    expect(heard).toContain('pen');
    expect(heard.filter(type => type === 'jump-sting')).toHaveLength(1);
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

  test('reduced motion: no cut, no sting and no face; the line simply appears', () => {
    stubMatchMedia({ reducedMotion: true });
    const heard: StoryEvent['type'][] = [];
    const stop = onStoryEvent(event => heard.push(event.type));
    const done = vi.fn();
    render(<JumpScare onDone={done} />);
    const scare = document.querySelector<HTMLElement>('[data-scare]')!;
    expect(scare.querySelector('[data-scare="face"]')).toBeNull();
    expect(document.querySelector(`img[src="${SCARE_FACE.flash.src}"]`)).toBeNull();
    const timeline = gsap.getTweensOf(scare)[0].parent as gsap.core.Timeline;
    act(() => {
      timeline.progress(1);
    });
    expect(heard).not.toContain('jump-sting');
    expect(done).toHaveBeenCalledTimes(1);
    stop();
  });

  test('the swarm: 6 to 10 full-length sheet ghosts in faint cold tints on threads, one eye sound for all', () => {
    stubMatchMedia();
    const heard: StoryEvent['type'][] = [];
    const stop = onStoryEvent(event => heard.push(event.type));
    render(<JumpScare onDone={vi.fn()} />);
    const scare = document.querySelector<HTMLElement>('[data-scare]')!;
    const items = [...scare.querySelectorAll<HTMLElement>('[data-swarm="item"]')];
    expect(items.length).toBeGreaterThanOrEqual(6);
    expect(items.length).toBeLessThanOrEqual(10);
    const tinted = SWARM_LOOKS.map(look => look.id);
    expect(items.every(item => tinted.includes(item.dataset.look ?? ''))).toBe(true);
    expect(items.every(item => item.querySelector('div.w-px') !== null)).toBe(true);
    // Each hangs the whole sheet in its own look, its eyes' points of light over the holes.
    for (const item of items) {
      const ghost = item.querySelector<HTMLElement>('[data-ghost="sheet"]')!;
      expect(ghost.dataset.ghostVersion).toBe('full');
      expect(ghost.dataset.ghostLook).toBe(item.dataset.look);
      expect(ghost.querySelector('img')!.getAttribute('src')).toBe(GHOST_SHEET.full.src);
      expect(ghost.querySelector('[data-ghost="tint"]')).not.toBeNull();
      expect(ghost.querySelectorAll('[data-ghost="point"]')).toHaveLength(2);
    }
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
    expect(items.every(item => item.querySelector('[data-ghost="sheet"]') !== null)).toBe(true);
    expect(heard.filter(type => type === 'eye').length).toBe(1);
    stop();
  });

  test('the sting is the loudest file, still capped', () => {
    const loudest = Math.max(...Object.values(SAMPLES).map(sample => sample.level));
    expect(SAMPLES['jump-sting'].level).toBe(loudest);
    expect(SAMPLES['jump-sting'].level).toBeLessThanOrEqual(1);
  });
});

describe('the face is the jump scare\'s alone', () => {
  const ROOT = process.cwd();
  const sources = (dir: string): string[] =>
    readdirSync(dir, { withFileTypes: true }).flatMap(entry => {
      const path = join(dir, entry.name);
      if (entry.isDirectory()) {
        return entry.name === '__tests__' || entry.name === 'test' ? [] : sources(path);
      }
      return /\.(ts|tsx)$/.test(entry.name) ? [path] : [];
    });

  test('no other part of the app shows it: only the jump scare, its definition, its preload and its credit name it', () => {
    const naming = sources(join(ROOT, 'src'))
      .filter(path => /SCARE_FACE|face-flash/.test(readFileSync(path, 'utf8')))
      .map(path => relative(ROOT, path))
      .sort();
    expect(naming).toEqual(['src/features/dread/JumpScare.tsx', 'src/lib/credits.ts', 'src/lib/ghost-images.ts', 'src/lib/ghost-preload.ts']);
  });

  test('the verdict fetches the scare\'s pictures ahead when a legend is relied on (the face only where it flashes)', () => {
    const asked: string[] = [];
    vi.stubGlobal(
      'Image',
      class {
        decoding = 'auto';
        set src(value: string) {
          asked.push(value);
        }
      }
    );
    for (const [trusted, reducedMotion, expected] of [
      [true, false, [GHOST_SHEET.full.src, SCARE_FACE.flash.src]],
      [true, true, [GHOST_SHEET.full.src]],
      [false, false, []],
    ] as const) {
      forgetGhostPreloads();
      asked.length = 0;
      stubMatchMedia({ reducedMotion, desktop: true });
      saveInvestigation(trusted, null);
      window.history.pushState({}, '', `/case/${CASE.id}/verdict`);
      render(<App />);
      expect(screen.getByText('Which theory do you believe?')).toBeDefined();
      expect(asked.filter(src => src.startsWith('/ghost/')), `trusted ${trusted}, reduced ${reducedMotion}`).toEqual(expected);
      cleanup();
      localStorage.clear();
    }
  });
});
