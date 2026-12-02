// @vitest-environment jsdom
// src/__tests__/App.test.tsx
// Task 7.3: the app routes "/" to the home page and "/case/:id" to the case page.
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import gsap from 'gsap';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import App from '@/App';
import { registry } from '@/cases';
import { enterCase } from '@/test/hook-screen';
import { stubMatchMedia } from '@/test/match-media';
import type { RegistryEntry } from '@/types/case';

// Two tests render the whole case page, intro and story, which takes several seconds under load.
// A longer timeout for this file only; what they assert is unchanged.
vi.setConfig({ testTimeout: 15_000 });

type OpenEntry = Extract<RegistryEntry, { sealed: false }>;
type SealedEntry = Extract<RegistryEntry, { sealed: true }>;

const openEntry = registry.find((entry): entry is OpenEntry => !entry.sealed) as OpenEntry;
const sealedEntry = registry.find((entry): entry is SealedEntry => entry.sealed) as SealedEntry;

/** Renders the whole app as if the browser had been opened at `path`. */
function renderAppAt(path: string) {
  window.history.pushState({}, '', path);
  return render(<App />);
}

beforeEach(() => {
  localStorage.clear();
  stubMatchMedia();
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  window.history.pushState({}, '', '/');
});

describe('App routing', () => {
  test('"/" renders the landing page with every registry entry', () => {
    renderAppAt('/');

    expect(within(screen.getByRole('list', { name: 'The cases' })).getAllByRole('listitem', { hidden: true })).toHaveLength(registry.length);
    for (const entry of registry) {
      expect(screen.getAllByText(entry.title, { exact: false }).length).toBeGreaterThan(0);
    }
  });

  test('"/case/<open id>" renders the case page for that case', () => {
    renderAppAt(`/case/${openEntry.id}`);

    // An open case starts with its play modal, then the hook screen; the case page proper follows.
    expect(screen.getByRole('dialog')).toBeDefined();
    enterCase();
    expect(screen.getByRole('heading', { level: 1, name: openEntry.data.title })).toBeDefined();
  });

  test('"/case/<sealed id>" shows the sealed page: its title, and the way back to the archive', () => {
    renderAppAt(`/case/${sealedEntry.id}`);

    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe(`${sealedEntry.title}, sealed`);
    expect(screen.getByText("This case hasn't been opened yet. Its files are still being gathered.")).toBeDefined();
    expect(screen.getByRole('button', { name: 'BACK TO THE ARCHIVE' })).toBeDefined();
  });

  test('"/case/<unknown id>" shows "Case not found" with a link home', () => {
    renderAppAt('/case/no-such-case');

    expect(screen.getByText('Case not found')).toBeDefined();
    expect(screen.getByRole('link', { name: 'Return to home' }).getAttribute('href')).toBe('/');
  });

  test('clicking an open case on the home page navigates to its case page', () => {
    renderAppAt('/');

    fireEvent.click(screen.getByRole('link', { name: `Open the case: ${openEntry.title}` }));
    // The frame's short transition (landing brief, 4), then the case.
    act(() => gsap.globalTimeline.getChildren(false, false, true).filter(child => child.data === 'landing-enter').forEach(child => child.progress(1)));

    expect(window.location.pathname).toBe(`/case/${openEntry.id}`);
    enterCase();
    expect(screen.getByRole('heading', { level: 1, name: openEntry.data.title })).toBeDefined();
  });

  test('"Return to home" on a case page navigates back to the home page', () => {
    renderAppAt('/case/no-such-case');

    fireEvent.click(screen.getByRole('link', { name: 'Return to home' }));

    expect(window.location.pathname).toBe('/');
    expect(within(screen.getByRole('list', { name: 'The cases' })).getAllByRole('listitem', { hidden: true })).toHaveLength(registry.length);
  });

  test.each(['/about', '/case', '/case/mary-celeste/extra', '/cases/mary-celeste'])(
    'any other address shows the not-found card with a way home: %s',
    path => {
      renderAppAt(path);

      expect(screen.getByText('Nothing on record.')).toBeDefined();
      expect(screen.getByText('CASE No. 404')).toBeDefined();
      expect(screen.getByRole('button', { name: 'RETURN TO THE ARCHIVE' })).toBeDefined();
    }
  );

  test('"Return to the archive" on the not-found page navigates to the home page', () => {
    renderAppAt('/about');

    fireEvent.click(screen.getByRole('button', { name: 'RETURN TO THE ARCHIVE' }));
    // The stamp presses in, then continues.
    act(() => gsap.globalTimeline.getChildren(false, false, true).forEach(child => child.progress(1)));

    expect(window.location.pathname).toBe('/');
    expect(screen.queryByText('Nothing on record.')).toBeNull();
    expect(within(screen.getByRole('list', { name: 'The cases' })).getAllByRole('listitem', { hidden: true })).toHaveLength(registry.length);
  });

  test('none of the Vite starter content is left', () => {
    renderAppAt('/');

    expect(screen.queryByText('Get started')).toBeNull();
    expect(screen.queryByText('Vite + React')).toBeNull();
  });
});
