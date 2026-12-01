// src/features/legends/flip-frame-loop.ts
// StPageFlip (npm "page-flip") starts a requestAnimationFrame loop when its pages load and has no way to stop it:
// `destroy()` removes the book's elements but the loop goes on asking for frames for as long as the page is open.
// This ends it from outside, without changing the library: see `stopFrameLoop`.

import type { PageFlip } from 'page-flip';

/**
 * Lets a destroyed book's frame loop lapse. The library's loop draws (`render`) and then asks for the next frame, with
 * nothing to stop it. Here, its next draw does nothing and the frame request that follows at once is let go, so the
 * loop ends on its next frame. Only that one request is taken: the next caller gets the real one again.
 */
export function stopFrameLoop(book: PageFlip): void {
  const render = book.getRender() as unknown as { render: (timer: number) => void } | undefined;
  if (render === undefined) {
    return;
  }
  render.render = () => {
    const real = globalThis.requestAnimationFrame;
    if (typeof real !== 'function') {
      return;
    }
    const swallow = () => {
      globalThis.requestAnimationFrame = real;
      return 0;
    };
    globalThis.requestAnimationFrame = swallow;
    // If, for any reason, nothing asks for a frame now, the real one is back after this task.
    queueMicrotask(() => {
      if (globalThis.requestAnimationFrame === swallow) {
        globalThis.requestAnimationFrame = real;
      }
    });
  };
}
