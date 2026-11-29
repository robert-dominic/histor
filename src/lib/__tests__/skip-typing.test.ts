// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import gsap from 'gsap';
import { finishOnPress } from '@/lib/skip-typing';

describe('finishOnPress', () => {
  it('moves the timeline to its end on a press, once, and stops listening on cleanup', () => {
    const el = document.createElement('div');
    const timeline = gsap.timeline({ paused: true });
    timeline.to({}, { duration: 5 });
    const stop = finishOnPress(el, timeline);
    el.dispatchEvent(new Event('pointerdown'));
    expect(timeline.progress()).toBe(1);
    const again = gsap.timeline({ paused: true });
    again.to({}, { duration: 5 });
    const stop2 = finishOnPress(el, again);
    stop();
    stop2();
    el.dispatchEvent(new Event('pointerdown'));
    expect(again.progress()).toBe(0);
  });
});
