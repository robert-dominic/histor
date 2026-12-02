// @vitest-environment jsdom
// src/pages/__tests__/RipperCase.test.tsx
// The second open case through the same components: its hook over its own picture, and a chapter whose picture changes
// at one of its steps (the last line over the darkened street), documents shown whole. Nothing here is new UI: the
// case's data drives it.
import gsap from 'gsap';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import jackTheRipper from '@/cases/jack-the-ripper/case';
import { validateCase } from '@/lib/validate-case';
import Case from '@/pages/Case';
import { enterCase } from '@/test/hook-screen';
import { stubMatchMedia } from '@/test/match-media';

vi.setConfig({ testTimeout: 15_000 });

function renderCase() {
  return render(
    <MemoryRouter initialEntries={[`/case/${jackTheRipper.id}`]}>
      <Routes>
        <Route path="/case/:id" element={<Case />} />
      </Routes>
    </MemoryRouter>
  );
}

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  stubMatchMedia();
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe('Jack the Ripper, on the case page', () => {
  test('the hook shows over its own picture, Dorset Street, not the first chapter\'s', () => {
    renderCase();
    fireEvent.click(screen.getByRole('button', { name: 'Read at my own pace' }));
    // The stamp press, then the modal's exit: two passes.
    for (let pass = 0; pass < 2; pass += 1) {
      act(() => {
        gsap.globalTimeline.getChildren(true, true, true).forEach(child => child.progress(1));
      });
    }
    const img = document.querySelector<HTMLImageElement>('[data-hook="image"]');
    expect(img).not.toBeNull();
    expect(img!.getAttribute('src')).toBe(jackTheRipper.hook.image!.src);
    expect(img!.getAttribute('src')).not.toBe(jackTheRipper.story[0].image!.src);
  });

  test('every chapter picture, and each later one from its step: documents whole, the last line darker', () => {
    renderCase();
    enterCase();
    const pictures = [...document.querySelectorAll<HTMLElement>('[data-story="picture"]')];
    const expected = jackTheRipper.story.flatMap((section, chapter) => [
      { chapter, step: 0, src: section.image!.src, fit: section.image!.fit ?? 'cover', darker: false },
      ...(section.laterImages ?? []).map(change => ({ chapter, step: change.fromStep, src: change.image.src, fit: change.image.fit ?? 'cover', darker: change.darker === true })),
    ]);
    expect(
      pictures.map(picture => ({
        chapter: Number(picture.dataset.chapter),
        step: Number(picture.dataset.fromStep),
        src: picture.querySelector('img')!.getAttribute('src'),
        fit: picture.dataset.fit,
        darker: picture.querySelector('[data-story="darker"]') !== null,
      }))
    ).toEqual(expected);
    // Chapter 1 changes to the street photograph at its second step; chapter 3 to "From hell" at its third; the last
    // line of chapter 5 is over the darkened Dorset Street.
    expect(expected.filter(each => each.step > 0).map(each => [each.chapter, each.step, each.darker])).toEqual([[0, 1, false], [2, 2, false], [4, 5, true]]);
    expect(jackTheRipper.story[4].body[5]).toBe('Very few asked who they were.');
    // Each step carries its number, for the change to find.
    const steps = document.querySelectorAll('[data-story="chapter"][data-index="4"] [data-story-step]');
    expect(steps).toHaveLength(jackTheRipper.story[4].body.length);
  });

  test('the question screen: "So who was Jack the Ripper?"', () => {
    renderCase();
    enterCase();
    const question = document.querySelector('[data-story="question-screen"]')!;
    expect(question.textContent).toContain('So who was Jack the Ripper?');
  });

  test('a later picture must start at a step of its chapter, after the one before', () => {
    const [first, ...rest] = jackTheRipper.story;
    const broken = { ...jackTheRipper, story: [{ ...first, laterImages: [{ fromStep: 9, image: first.image! }] }, ...rest] };
    expect(validateCase(broken).some(error => error.includes('laterImages[0].fromStep'))).toBe(true);
    expect(validateCase(jackTheRipper)).toEqual([]);
  });
});
