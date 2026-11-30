// @vitest-environment jsdom
// The moving highlight lights the word being spoken and dims the ones before it; ending it clears both.
import { afterEach, expect, test, vi } from 'vitest';
import { startVoiceHighlight, wordsOf } from '@/features/story/voice-highlight';
import type { Narrator } from '@/lib/sound/narration';

afterEach(() => vi.unstubAllGlobals());

test('the word being spoken is lit, the words before it are read, and ending clears both', () => {
  const store = new Map<string, unknown>();
  class FakeHighlight {
    readonly ranges: Range[];
    constructor(...ranges: Range[]) {
      this.ranges = ranges;
    }
  }
  vi.stubGlobal('CSS', { highlights: { set: (k: string, v: unknown) => store.set(k, v), delete: (k: string) => store.delete(k) } });
  vi.stubGlobal('Highlight', FakeHighlight);
  let frame: FrameRequestCallback = () => undefined;
  vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => ((frame = callback), 1));
  vi.stubGlobal('cancelAnimationFrame', () => undefined);

  document.body.innerHTML = '<div id="s"><span>She was not</span><span>a lucky ship.</span></div>';
  const container = document.getElementById('s') as HTMLElement;
  expect(wordsOf(container).map(word => word.text)).toEqual(['She', 'was', 'not', 'a', 'lucky', 'ship.']);

  let time = 0;
  const narrator = { progress: () => ({ time, duration: 6 }) } as unknown as Narrator;
  const stop = startVoiceHighlight(container, narrator);
  frame(0);
  expect((store.get('voice-now') as FakeHighlight).ranges[0].toString()).toBe('She');
  expect(store.has('voice-read')).toBe(false);

  time = 5.9;
  frame(0);
  expect((store.get('voice-now') as FakeHighlight).ranges[0].toString()).toBe('ship.');
  expect((store.get('voice-read') as FakeHighlight).ranges[0].toString()).toContain('lucky');

  stop();
  expect(store.size).toBe(0);
});
