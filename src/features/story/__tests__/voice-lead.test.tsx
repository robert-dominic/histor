// @vitest-environment jsdom
// The voice leads "Play the story": each step's clip plays when the page has scrolled to it, the next step comes when
// the clip ends, and pausing silences the voice.
import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { useScrollPlayer, type VoiceLead } from '@/features/story/use-scroll-player';

vi.mock('@/lib/smooth-scroll', () => ({
  jumpToY: vi.fn(),
  scrollToY: (_y: number, options: { onComplete?: () => void }) => options.onComplete?.(),
}));

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

function fakeLead() {
  const ends = new Map<string, () => void>();
  const played: string[] = [];
  const narrator = {
    play: (src: string) => {
      played.push(src);
      return new Promise<void>(resolve => ends.set(src, resolve));
    },
    current: (src: string) => (ends.has(src) ? Promise.resolve() : null),
    progress: () => null,
    stop: vi.fn(() => ends.forEach(end => end())),
  };
  const unit = (src: string, top: number) => {
    const element = document.createElement('div');
    element.getBoundingClientRect = () => ({ top }) as DOMRect;
    return { element, src, highlight: false };
  };
  const lead = { narrator, units: () => [unit('a', 500), unit('b', 900)] } as unknown as VoiceLead;
  return { lead, played, ends, narrator };
}

test('the next step plays only when the clip before it has ended', async () => {
  const { lead, played, ends } = fakeLead();
  const { result } = renderHook(() => useScrollPlayer(true, () => 5000, () => undefined, lead));
  act(() => result.current.play());
  await act(() => vi.advanceTimersByTimeAsync(10));
  expect(played).toEqual(['a']);
  await act(() => vi.advanceTimersByTimeAsync(5000));
  expect(played).toEqual(['a']);
  ends.get('a')?.();
  await act(() => vi.advanceTimersByTimeAsync(2000));
  expect(played).toEqual(['a', 'b']);
});

test('pausing stops the voice and ends the run', async () => {
  const { lead, played, narrator } = fakeLead();
  const { result } = renderHook(() => useScrollPlayer(true, () => 5000, () => undefined, lead));
  act(() => result.current.play());
  await act(() => vi.advanceTimersByTimeAsync(10));
  act(() => result.current.pause());
  expect(narrator.stop).toHaveBeenCalled();
  await act(() => vi.advanceTimersByTimeAsync(5000));
  expect(played).toEqual(['a']);
});
