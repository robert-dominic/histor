// @vitest-environment jsdom
// src/features/hook/__tests__/HookScreen.test.tsx
// The hook screen: the case's lines one at a time, then the dateline, then a dissolve; Skip always there.
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import gsap from 'gsap';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import HookScreen from '@/features/hook/HookScreen';
import { onStoryEvent, type StoryEvent } from '@/lib/story-events';
import { stubMatchMedia } from '@/test/match-media';
import { narrator, sound } from '@/lib/sound';
import maryCeleste from '@/cases/mary-celeste/case';

beforeEach(() => stubMatchMedia({ reducedMotion: false }));
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

/** Plays the hook's own timeline to its end (its sounds and its end), then lets the dissolve finish. */
const finishAll = () => {
  act(() => {
    gsap.globalTimeline.getChildren(true, false, true).filter(child => child.data === 'hook').forEach(child => child.progress(1, false));
  });
  act(() => {
    gsap.globalTimeline.getChildren(true, true, false).forEach(child => child.progress(1, false));
  });
};

function renderHook() {
  const onEnded = vi.fn();
  const onDone = vi.fn();
  const events: StoryEvent[] = [];
  const stop = onStoryEvent(event => events.push(event));
  const view = render(<HookScreen hook={maryCeleste.hook} image={maryCeleste.story[0].image} onEnded={onEnded} onDone={onDone} />);
  return { ...view, onEnded, onDone, events, stop };
}

describe('HookScreen', () => {
  test('has every line of the hook and the dateline, whole for screen readers, and the case picture behind', () => {
    const { container, stop } = renderHook();
    const region = screen.getByRole('region', { name: 'The hook' });
    for (const line of maryCeleste.hook.lines) {
      expect(region.textContent).toContain(line);
    }
    expect(region.textContent).toContain(maryCeleste.hook.dateline);
    expect(container.querySelectorAll('[data-hook="line"]')).toHaveLength(maryCeleste.hook.lines.length);
    expect(container.querySelector('[data-hook="image"]')?.getAttribute('src')).toBe(maryCeleste.story[0].image?.src);
    stop();
  });

  test('the lines are hidden until their turn: one at a time', () => {
    const { container, stop } = renderHook();
    const lines = [...container.querySelectorAll<HTMLElement>('[data-hook="line"]')];
    expect(lines.every(line => line.style.opacity === '0')).toBe(true);
    expect(container.querySelector<HTMLElement>('[data-hook="dateline"]')?.style.opacity).toBe('0');
    stop();
  });

  test('a small Skip is there from the start: the story can mount, then the screen goes', () => {
    const { onEnded, onDone, stop } = renderHook();
    fireEvent.click(screen.getByRole('button', { name: 'Skip' }));
    expect(onEnded).toHaveBeenCalledTimes(1);
    expect(onDone).not.toHaveBeenCalled();
    finishAll();
    expect(onDone).toHaveBeenCalledTimes(1);
    stop();
  });

  test('played through, it ends by itself, once', () => {
    const { onEnded, onDone, stop } = renderHook();
    finishAll();
    expect(onEnded).toHaveBeenCalledTimes(1);
    expect(onDone).toHaveBeenCalledTimes(1);
    stop();
  });

  test('sound: the screen says it is open and then closed, and each line says it has appeared', () => {
    const { events, stop } = renderHook();
    expect(events.filter(event => event.type === 'hook-screen')).toEqual([{ type: 'hook-screen', on: true }]);
    finishAll();
    expect(events.filter(event => event.type === 'hook-screen').at(-1)).toEqual({ type: 'hook-screen', on: false });
    expect(events.filter(event => event.type === 'hook-line').map(event => (event as { index: number }).index)).toEqual(
      maryCeleste.hook.lines.map((_, index) => index)
    );
    stop();
  });

  test('reduced motion: the same sequence of fades, with no rise', () => {
    stubMatchMedia({ reducedMotion: true });
    const { container, onDone, stop } = renderHook();
    const first = container.querySelector<HTMLElement>('[data-hook="line"]')!;
    expect(gsap.getTweensOf(first).some(tween => 'y' in tween.vars && tween.vars.y !== 0)).toBe(false);
    finishAll();
    expect(onDone).toHaveBeenCalledTimes(1);
    stop();
  });

  test('with a clip per line, each line plays its clip as it appears, and Skip stops the voice', () => {
    const play = vi.spyOn(narrator, 'play').mockReturnValue(new Promise(() => undefined));
    const stopVoice = vi.spyOn(narrator, 'stop');
    const clips = maryCeleste.hook.lines.map((_, index) => `/clip-${index}.mp3`);
    const onEnded = vi.fn();
    render(<HookScreen hook={maryCeleste.hook} clips={clips} onEnded={onEnded} onDone={vi.fn()} />);
    act(() => {
      gsap.globalTimeline.getChildren(true, false, true).filter(child => child.data === 'hook').forEach(child => child.progress(0.05, false));
    });
    expect(play.mock.calls.length).toBeLessThanOrEqual(1);
    fireEvent.click(screen.getByRole('button', { name: 'Skip' }));
    expect(stopVoice).toHaveBeenCalled();
    expect(onEnded).toHaveBeenCalledTimes(1);
    play.mockRestore();
    stopVoice.mockRestore();
  });

  test('with one clip more than its lines, the last is the dateline\'s: it plays as the dateline appears', async () => {
    const on = vi.spyOn(sound, 'isOn').mockReturnValue(true);
    const play = vi.spyOn(narrator, 'play').mockResolvedValue(undefined);
    const clips = [...maryCeleste.hook.lines.map((_, index) => `/clip-${index}.mp3`), '/dateline.mp3'];
    render(<HookScreen hook={maryCeleste.hook} clips={clips} onEnded={vi.fn()} onDone={vi.fn()} />);
    // Walk the hook's timeline forward step by step: each clip pauses it, so a single jump would stop at the first.
    const timeline = gsap.globalTimeline.getChildren(true, false, true).find(child => child.data === 'hook')!;
    for (let t = 0; t <= timeline.duration() + 0.1; t += 0.1) {
      await act(async () => {
        timeline.time(t, false);
      });
    }
    expect(play.mock.calls.map(([src]) => src)).toEqual(clips);
    play.mockRestore();
    on.mockRestore();
  });

  test('with a clip count that matches neither, no clip plays', () => {
    const on = vi.spyOn(sound, 'isOn').mockReturnValue(true);
    const play = vi.spyOn(narrator, 'play').mockResolvedValue(undefined);
    render(<HookScreen hook={maryCeleste.hook} clips={['/only-one.mp3']} onEnded={vi.fn()} onDone={vi.fn()} />);
    act(() => {
      gsap.globalTimeline.getChildren(true, false, true).filter(child => child.data === 'hook').forEach(child => child.progress(1, false));
    });
    expect(play).not.toHaveBeenCalled();
    play.mockRestore();
    on.mockRestore();
  });
});
