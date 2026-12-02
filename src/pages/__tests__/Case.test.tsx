// @vitest-environment jsdom
// src/pages/__tests__/Case.test.tsx
// Task 7.2: the case page handles a missing case, a sealed case and an open case.
// An open case is its hook screen, then its story.
import gsap from 'gsap';
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { registry } from '@/cases';
import { formatCaseYears } from '@/lib/case-years';
import { STORY_MODE_KEY } from '@/lib/story-mode';
import { validateCase } from '@/lib/validate-case';
import Case from '@/pages/Case';
import { enterCase, finishHook } from '@/test/hook-screen';
import { stubMatchMedia } from '@/test/match-media';
import type { RegistryEntry } from '@/types/case';
import { beginLoading, resetLoading } from '@/lib/loading';

// Keep the real validator, but let single tests replace its result.
vi.mock('@/lib/validate-case', async importOriginal => {
  const original = await importOriginal<typeof import('@/lib/validate-case')>();
  return { ...original, validateCase: vi.fn(original.validateCase) };
});

// These tests render the whole case page, intro and story, and several take 4 to 5 seconds under load.
// A longer timeout for this file only; what they assert is unchanged.
vi.setConfig({ testTimeout: 15_000 });

type OpenEntry = Extract<RegistryEntry, { sealed: false }>;
type SealedEntry = Extract<RegistryEntry, { sealed: true }>;

const openEntry = registry.find((entry): entry is OpenEntry => !entry.sealed) as OpenEntry;
const sealedEntry = registry.find((entry): entry is SealedEntry => entry.sealed) as SealedEntry;

function renderCasePage(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/" element={<p>home page</p>} />
        <Route path="/case/:id" element={<Case />} />
      </Routes>
    </MemoryRouter>
  );
}

function expectHomeLink() {
  const link = screen.getByRole('link', { name: 'Return to home' });
  expect(link.getAttribute('href')).toBe('/');
}

beforeEach(() => {
  localStorage.clear();
  stubMatchMedia();
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  vi.mocked(validateCase).mockClear();
});

describe('Case page: case not found', () => {
  test('shows "Case not found" and a "Return to home" link for an id that is not in the registry', () => {
    renderCasePage('/case/no-such-case');

    expect(screen.getByText('Case not found')).toBeDefined();
    expectHomeLink();
  });

  test('does not validate anything when the case is not found', () => {
    renderCasePage('/case/no-such-case');

    expect(validateCase).not.toHaveBeenCalled();
  });
});

describe('Case page: sealed case', () => {
  test('shows its sealed page, not the bare "This case is sealed."', () => {
    renderCasePage(`/case/${sealedEntry.id}`);

    expect(screen.queryByText('This case is sealed.')).toBeNull();
    expect(document.querySelector('[data-sealed-case]')).not.toBeNull();
  });

  test('has no case header', () => {
    renderCasePage(`/case/${sealedEntry.id}`);

    expect(document.querySelector('[data-case-header="bar"]')).toBeNull();
  });

  test('shows no case content and reads no saved investigation', () => {
    const getItem = vi.spyOn(Storage.prototype, 'getItem');

    renderCasePage(`/case/${sealedEntry.id}`);

    // Only its title, on the sealed page: no story, no files.
    expect(document.querySelector('[data-story="root"]')).toBeNull();
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(getItem.mock.calls.some(([key]) => String(key).startsWith('histor:case:'))).toBe(false);
    expect(validateCase).not.toHaveBeenCalled();
  });
});

describe('Case page: open case', () => {
  afterEach(() => {
    sessionStorage.clear();
    resetLoading();
    vi.restoreAllMocks();
  });

  test('the play modal is the first thing shown: the title, and two choices; no hook and no story yet', () => {
    renderCasePage(`/case/${openEntry.id}`);

    const dialog = screen.getByRole('dialog', { name: openEntry.data.title });
    expect(within(dialog).getByRole('button', { name: 'Play the story' })).toBeDefined();
    expect(within(dialog).getByRole('button', { name: 'Read at my own pace' })).toBeDefined();
    expect(screen.queryByRole('region', { name: 'The hook' })).toBeNull();
    expect(screen.queryByRole('region', { name: 'The story' })).toBeNull();
    expect(screen.queryByText('Case not found')).toBeNull();
  });

  test('it shows on every entry, and highlights the last choice', () => {
    localStorage.setItem(STORY_MODE_KEY, JSON.stringify({ mode: 'read', sound: true }));
    renderCasePage(`/case/${openEntry.id}`);
    expect(screen.getByRole('button', { name: 'Read at my own pace' }).getAttribute('data-last')).toBe('true');
    expect(screen.getByRole('button', { name: 'Play the story' }).getAttribute('data-last')).toBe('false');
  });

  test('choosing opens the hook, with its lines and dateline and a Skip; the story is under it only once it dissolves', () => {
    renderCasePage(`/case/${openEntry.id}`);
    fireEvent.click(screen.getByRole('button', { name: 'Read at my own pace' }));
    for (let pass = 0; pass < 2; pass += 1) {
      act(() => {
        gsap.globalTimeline.getChildren(true, true, true).forEach(child => child.progress(1));
      });
    }

    const { lines, dateline } = openEntry.data.hook;
    const hook = screen.getByRole('region', { name: 'The hook' });
    for (const line of lines) {
      expect(hook.textContent).toContain(line);
    }
    expect(hook.textContent).toContain(dateline);
    expect(within(hook).getByRole('button', { name: 'Skip' })).toBeDefined();
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(screen.queryByRole('region', { name: 'The story' })).toBeNull();
    finishHook();
    expect(screen.getByRole('region', { name: 'The story' })).toBeDefined();
    expect(screen.queryByRole('region', { name: 'The hook' })).toBeNull();
  });

  test('the story has every chapter of the case on one scrolling page, then the question', () => {
    renderCasePage(`/case/${openEntry.id}`);
    enterCase();

    const story = screen.getByRole('region', { name: 'The story' });
    expect(story.getAttribute('data-mode')).toBe('scroll');
    expect(story.querySelectorAll('[data-story="chapter"]')).toHaveLength(openEntry.data.story.length);
    for (const section of openEntry.data.story) {
      expect(screen.getByRole('heading', { level: 2, name: section.heading })).toBeDefined();
    }
    expect(story.querySelector('[data-story="question-screen"]')?.textContent).toContain(openEntry.data.centralQuestion);
  });

  test('scrolling, swiping and keys on the question screen before the question has been on screen never open the closing modal', () => {
    renderCasePage(`/case/${openEntry.id}`);
    enterCase();
    const question = screen.getByRole('region', { name: 'The story' }).querySelector('[data-story="question-screen"]') as HTMLElement;
    const modal = () => document.querySelector('[role="dialog"][aria-modal="true"]');
    act(() => {
      fireEvent.wheel(window, { deltaY: 400 });
      fireEvent.touchStart(window, { touches: [{ clientY: 400 }] });
      fireEvent.touchMove(window, { touches: [{ clientY: 100 }] });
      fireEvent.keyDown(window, { key: 'PageDown' });
      fireEvent.keyDown(window, { key: 'ArrowDown' });
      fireEvent.keyDown(window, { key: ' ' });
      fireEvent.scroll(window);
    });
    expect(modal()).toBeNull();
    expect(question.querySelector('button')).toBeNull();
  });

  test('the case title is the page heading in a header that stays, with the years', () => {
    renderCasePage(`/case/${openEntry.id}`);

    const header = document.querySelector('[data-case-header="bar"]') as HTMLElement;
    expect(within(header).getByRole('heading', { level: 1, name: openEntry.data.title })).toBeDefined();
    expect(header.textContent).toContain(formatCaseYears(openEntry.data.year, openEntry.data.yearEnd));
    expect(header.className).toContain('fixed');
  });

  test('there is no "Click anywhere for sound" hint in the story', () => {
    renderCasePage(`/case/${openEntry.id}`);
    enterCase();
    expect(document.querySelector('[data-sound="hint"]')?.getAttribute('data-shown')).not.toBe('true');
  });

  test('while a loader shows, nothing runs: no modal, no hook, no story; they start once it has gone', () => {
    const end = beginLoading();
    renderCasePage(`/case/${openEntry.id}`);
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(screen.queryByRole('region', { name: 'The hook' })).toBeNull();
    expect(screen.queryByRole('region', { name: 'The story' })).toBeNull();
    act(() => end());
    expect(screen.getByRole('dialog')).toBeDefined();
  });

  test('a reload skips the modal and the hook: the story is up at once', () => {
    vi.spyOn(performance, 'getEntriesByType').mockReturnValue([{ type: 'reload' } as PerformanceNavigationTiming]);
    sessionStorage.setItem(`histor:story-live:${openEntry.id}`, '1');
    sessionStorage.setItem(`histor:story-position:${openEntry.id}`, JSON.stringify({ chapter: 2, fraction: 0.4 }));
    renderCasePage(`/case/${openEntry.id}`);

    expect(screen.queryByRole('dialog')).toBeNull();
    expect(screen.queryByRole('region', { name: 'The hook' })).toBeNull();
    expect(screen.getByRole('region', { name: 'The story' })).toBeDefined();
  });

  test('without a reload, a live mark alone does not skip the entry', () => {
    sessionStorage.setItem(`histor:story-live:${openEntry.id}`, '1');
    renderCasePage(`/case/${openEntry.id}`);
    expect(screen.getByRole('dialog')).toBeDefined();
  });

  test('leaving the page clears the live mark: coming back is an entry', () => {
    const view = renderCasePage(`/case/${openEntry.id}`);
    expect(sessionStorage.getItem(`histor:story-live:${openEntry.id}`)).toBe('1');
    view.unmount();
    expect(sessionStorage.getItem(`histor:story-live:${openEntry.id}`)).toBeNull();
  });

  test('logs the validation errors in development, and still shows the case', () => {
    const errors = ['Field title: Must be a non-empty string', 'Field year: Must be a positive integer'];
    vi.mocked(validateCase).mockReturnValue(errors);
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});

    renderCasePage(`/case/${openEntry.id}`);

    expect(consoleError).toHaveBeenCalledTimes(1);
    expect(consoleError.mock.calls[0][1]).toEqual(errors);
    enterCase();
    expect(screen.getByRole('heading', { level: 1, name: openEntry.data.title })).toBeDefined();
  });
});

describe('Case page: case could not be loaded', () => {
  test('shows "Case could not be loaded" and a home link when an open entry has no data', () => {
    const broken = { id: 'broken-case', title: 'Broken', year: 1900, teaser: 'Broken', sealed: false } as RegistryEntry;
    registry.push(broken);
    try {
      renderCasePage('/case/broken-case');

      expect(screen.getByText('Case could not be loaded')).toBeDefined();
      expectHomeLink();
    } finally {
      registry.pop();
    }
  });
});
