// @vitest-environment jsdom
// src/features/legends/__tests__/LegendVolumeBook.test.tsx
// The volume with the real page-turner (StPageFlip), as far as jsdom can go: the library takes the leaves React draws
// into, marks the covers hard, opens past the cover on a press, and goes away cleanly with the page.
import { act, cleanup, fireEvent, render } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import gsap from 'gsap';
import { afterEach, describe, expect, test, vi } from 'vitest';
import LegendVolume from '@/features/legends/LegendVolume';
import { stubMatchMedia } from '@/test/match-media';

vi.mock('@/features/story/use-story-music', () => ({ useStoryMusic: vi.fn() }));

afterEach(() => {
  cleanup();
  gsap.globalTimeline.clear();
  vi.unstubAllGlobals();
});

describe('the volume with StPageFlip', () => {
  test('the library holds the drawn leaves, opens on a press, and leaves nothing behind', () => {
    stubMatchMedia();
    const errors = vi.spyOn(console, 'error');
    const { unmount } = render(
      <MemoryRouter initialEntries={['/case/mary-celeste/legends']}>
        <Routes>
          <Route path="/case/:id/legends" element={<LegendVolume />} />
        </Routes>
      </MemoryRouter>
    );
    const parent = document.querySelector('[data-volume-book="flip"] .stf__parent');
    expect(parent).not.toBeNull();
    const leaves = [...document.querySelectorAll<HTMLElement>('.stf__block .volume-leaf')];
    expect(leaves.length).toBeGreaterThan(10);
    expect(leaves[0].classList.contains('--hard')).toBe(true);
    expect(leaves[leaves.length - 1].classList.contains('--hard')).toBe(true);
    expect(leaves[0].textContent).toBe('The Legends of the Mary Celeste');
    expect(leaves[1].textContent).toContain('Bound for the Histor archive');

    act(() => fireEvent.pointerDown(document.body));
    expect(document.querySelector('[data-volume-label]')?.textContent).toMatch(/^Page/);

    unmount();
    expect(document.querySelector('.stf__parent')).toBeNull();
    expect(errors).not.toHaveBeenCalled();
  });
});
