// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import gsap from 'gsap';
import { Flip } from 'gsap/Flip';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import maryCeleste from '@/cases/mary-celeste/case';
import LegendRoom from '@/features/legends/LegendRoom';
import { stubMatchMedia } from '@/test/match-media';

vi.mock('@/features/story/use-story-music', () => ({ useStoryMusic: vi.fn() }));

function renderRoom({ reducedMotion = false } = {}) {
  stubMatchMedia({ reducedMotion });
  return render(
    <MemoryRouter initialEntries={['/case/mary-celeste/legends']}>
      <Routes>
        <Route path="/case/:id/legends" element={<LegendRoom />} />
        <Route path="/case/:id" element={<p>Back at the case</p>} />
      </Routes>
    </MemoryRouter>
  );
}

function Where() {
  return <output data-testid="where">{useLocation().pathname}</output>;
}

beforeEach(() => {
  localStorage.clear();
});

afterEach(() => {
  cleanup();
  gsap.globalTimeline.clear();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('the legends route and reading room', () => {
  test('opens the case reading room at the legends route', () => {
    renderRoom();
    expect(screen.getByRole('heading', { name: 'What people told instead' })).toBeDefined();
    expect(screen.getByRole('button', { name: /The warm meal on the table/ })).toBeDefined();
  });

  test('a case without legends returns to its case route', () => {
    const noLegends = { ...maryCeleste, id: 'no-legends', legends: undefined };
    render(
      <MemoryRouter initialEntries={['/case/no-legends/legends']}>
        <Routes>
          <Route path="/case/:id/legends" element={<LegendRoom caseData={noLegends} />} />
          <Route path="/case/:id" element={<Where />} />
        </Routes>
      </MemoryRouter>
    );
    expect(screen.getByTestId('where').textContent).toBe('/case/no-legends');
  });

  test('opens a paper as a dialog, closes on Escape, and returns focus to its paper', () => {
    renderRoom();
    const paper = screen.getByRole('button', { name: /The warm meal on the table/ });
    fireEvent.click(paper);
    const dialog = screen.getByRole('dialog', { name: 'The warm meal on the table' });
    expect(within(dialog).getByText('THE LEGEND')).toBeDefined();
    fireEvent.keyDown(dialog, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(document.activeElement).toBe(screen.getByRole('button', { name: /The warm meal on the table/ }));
  });

  test('moves to the next and previous legend without closing the dialog', () => {
    renderRoom();
    fireEvent.click(screen.getByRole('button', { name: /The warm meal on the table/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Next legend →' }));
    expect(screen.getByRole('dialog', { name: 'The "Marie Celeste"' })).toBeDefined();
    fireEvent.click(screen.getByRole('button', { name: '← Previous legend' }));
    expect(screen.getByRole('dialog', { name: 'The warm meal on the table' })).toBeDefined();
  });

  test('uses the reduced-motion fade path instead of a Flip travel', () => {
    const flip = vi.spyOn(Flip, 'from');
    renderRoom({ reducedMotion: true });
    fireEvent.click(screen.getByRole('button', { name: /The warm meal on the table/ }));
    expect(screen.getByRole('dialog')).toBeDefined();
    expect(flip).not.toHaveBeenCalled();
  });

  test('uses the invented masthead, never a publication name', () => {
    renderRoom();
    const mastheads = [...document.querySelectorAll<HTMLElement>('[data-legend-masthead="true"]')];
    expect(mastheads.length).toBeGreaterThan(0);
    mastheads.forEach(masthead => expect(masthead.textContent).toBe('THE LEGEND'));
    expect(document.querySelector('[data-legend-masthead="true"]')?.textContent).not.toContain('Los Angeles Times');
  });
});
