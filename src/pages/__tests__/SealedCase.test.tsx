// @vitest-environment jsdom
// src/pages/__tests__/SealedCase.test.tsx
// /case/<id> for every sealed case: the 404's dark page and header, the case's real title and years under a red SEALED
// stamp, the one line, a stamp button back to the archive, and the ghost peeking in once.
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import gsap from 'gsap';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { exhibits } from '@/cases';
import Case from '@/pages/Case';
import { PEEK_AFTER } from '@/features/dread/GhostPeekOnce';
import { SEALED_LINE } from '@/pages/SealedCase';
import { onStoryEvent, type StoryEvent } from '@/lib/story-events';
import { stubMatchMedia } from '@/test/match-media';

const sealed = exhibits.filter(exhibit => exhibit.status === 'sealed');

function renderSealed(id: string) {
  return render(
    <MemoryRouter initialEntries={[`/case/${id}`]}>
      <Routes>
        <Route path="/" element={<p>the archive</p>} />
        <Route path="/case/:id" element={<Case />} />
      </Routes>
    </MemoryRouter>
  );
}

beforeEach(() => {
  vi.useFakeTimers();
  stubMatchMedia();
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('the sealed-case page', () => {
  test('there are sealed cases to check: D. B. Cooper, the Princes, the Dancing Plague and Amelia Earhart', () => {
    expect(sealed.map(exhibit => exhibit.id)).toEqual(['db-cooper', 'princes-in-the-tower', 'dancing-plague', 'amelia-earhart']);
  });

  test.each(sealed.map(exhibit => [exhibit.id, exhibit] as const))('%s: its title and years under a red SEALED stamp, the line, and the way back', (id, exhibit) => {
    renderSealed(id);
    const page = document.querySelector<HTMLElement>('[data-sealed-case]')!;
    expect(page).not.toBeNull();
    // The 404's dark page and its header.
    expect(page.className).toContain('bg-night');
    expect(page.getAttribute('data-page')).toBe('case');
    expect(document.querySelector('[data-landing="header"]')).not.toBeNull();
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe(`${exhibit.title}, sealed`);
    expect(page.querySelector('[data-sealed="years"]')!.textContent).toBe(exhibit.years);
    const stamp = page.querySelector<HTMLElement>('[data-stamp="sealed-case"]')!;
    expect(stamp.textContent).toBe('Sealed');
    expect(stamp.className).toContain('text-rust');
    expect(stamp.className).toContain('uppercase');
    expect(page.textContent).toContain(SEALED_LINE);
    expect(SEALED_LINE).toBe("This case hasn't been opened yet. Its files are still being gathered.");
    expect(screen.queryByText('This case is sealed.')).toBeNull();
    expect(screen.queryByText('Return to home')).toBeNull();
    // The stamp button goes back to the archive.
    fireEvent.click(screen.getByRole('button', { name: 'BACK TO THE ARCHIVE' }));
    act(() => {
      vi.advanceTimersByTime(2000);
      gsap.globalTimeline.getChildren(true, true, true).forEach(child => child.progress(1));
    });
    expect(screen.getByText('the archive')).toBeDefined();
  });

  test.each(sealed.map(exhibit => exhibit.id))('%s: the ghost peeks in once, with the eye sound', id => {
    const heard: StoryEvent['type'][] = [];
    const stop = onStoryEvent(event => heard.push(event.type));
    renderSealed(id);
    expect(document.querySelector('[data-eye-showing]')).toBeNull();
    act(() => {
      vi.advanceTimersByTime(PEEK_AFTER + 100);
    });
    expect(document.querySelector('[data-eye-showing]')).not.toBeNull();
    expect(heard.filter(type => type === 'eye')).toHaveLength(1);
    stop();
  });

  test('no ghost under reduced motion', () => {
    vi.unstubAllGlobals();
    stubMatchMedia({ reducedMotion: true });
    renderSealed(sealed[0].id);
    act(() => {
      vi.advanceTimersByTime(PEEK_AFTER * 3);
    });
    expect(document.querySelector('[data-eye-showing]')).toBeNull();
  });
});
