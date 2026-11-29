// src/test/hook-screen.ts
// Test helper: gets past the hook screen the way a visitor would.

import { act, fireEvent, screen } from '@testing-library/react';
import gsap from 'gsap';

/** Presses Skip, then lets the dissolve finish: the story is up and the play choice has opened. */
export function finishHook(): void {
  fireEvent.click(screen.getByRole('button', { name: 'Skip' }));
  act(() => {
    gsap.globalTimeline.getChildren(true, true, true).forEach(child => child.progress(1));
  });
}

/**
 * Enters a case the way a visitor does: the play modal first ("Read at my own pace"), then the hook (Skip), until the
 * story is up.
 */
export function enterCase(choice: 'Read at my own pace' | 'Play the story' = 'Read at my own pace'): void {
  fireEvent.click(screen.getByRole('button', { name: choice }));
  // The stamp press, then the modal's exit: two passes.
  for (let pass = 0; pass < 2; pass += 1) {
    act(() => {
      gsap.globalTimeline.getChildren(true, true, true).forEach(child => child.progress(1));
    });
  }
  finishHook();
}
