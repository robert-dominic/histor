// src/features/story/ScrollPlayControl.tsx
// The one play control of the scrolling story: a small round play/pause button at the bottom right, above the voyage
// chart's inset, on a laptop and a phone alike, never over the text. Space plays and pauses (not while a modal, a text
// field, a button or a link has the focus: Space belongs to them).
import { useEffect } from 'react';
import type { ScrollPlayer } from '@/features/story/use-scroll-player';

/** True when Space belongs to something else: a text field, a button or link (Space presses it), or a modal. */
function spaceIsTaken(target: EventTarget | null): boolean {
  if (document.querySelector('[role="dialog"][aria-modal="true"]') !== null) {
    return true;
  }
  const element = target instanceof Element ? target : null;
  return (
    element !== null &&
    element.closest('input, textarea, select, [contenteditable=""], [contenteditable="true"], button, a[href], [role="button"]') !== null
  );
}

export default function ScrollPlayControl({ player, hidden }: { player: ScrollPlayer; hidden: boolean }) {
  const { toggle, playing } = player;

  useEffect(() => {
    if (hidden) {
      return;
    }
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== ' ' || event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || spaceIsTaken(event.target)) {
        return;
      }
      event.preventDefault();
      toggle();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [toggle, hidden]);

  return (
    <button
      type="button"
      data-story-control=""
      data-story="play-control"
      data-visible={String(!hidden)}
      aria-label={playing ? 'Pause the story' : 'Play the story'}
      aria-pressed={playing}
      title={playing ? 'Pause (Space)' : 'Play the story (Space)'}
      onClick={toggle}
      // Above the chart's inset (110px wide, about 45px tall; 160px and 65px from 640px up), at the same right edge.
      className="fixed right-3 bottom-[calc(max(1rem,env(safe-area-inset-bottom))+3.75rem)] z-30 grid size-10 place-items-center rounded-full border border-night-ink/30 bg-night/80 text-brass transition-[opacity,visibility] duration-200 ease-out data-[visible=false]:invisible data-[visible=false]:opacity-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brass sm:right-5 sm:bottom-[calc(max(1.5rem,env(safe-area-inset-bottom))+4.75rem)]"
    >
      <span aria-hidden="true" className="font-voice text-[0.8125rem] leading-none">
        {playing ? '❚❚' : '▶'}
      </span>
    </button>
  );
}
