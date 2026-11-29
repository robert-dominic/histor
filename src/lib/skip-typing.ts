// src/lib/skip-typing.ts
// A click or tap anywhere on a modal finishes all of its typing at once. The timeline is moved to its end without
// firing its callbacks, so no pile of typewriter sounds plays; every tween lands on its final values.

interface Seekable {
  progress: () => number;
  seek: (position: number) => unknown;
  duration: () => number;
}

/** Finish `timeline` when `target` is pressed. Returns the function that removes the listener. */
export function finishOnPress(target: HTMLElement | null, timeline: Seekable): () => void {
  if (target === null) {
    return () => undefined;
  }
  const finish = () => {
    if (timeline.progress() < 1) {
      timeline.seek(timeline.duration());
    }
  };
  target.addEventListener('pointerdown', finish);
  return () => target.removeEventListener('pointerdown', finish);
}
