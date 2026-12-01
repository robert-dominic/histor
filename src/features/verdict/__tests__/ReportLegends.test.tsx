// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { InvestigationProvider } from '@/app/InvestigationProvider';
import maryCeleste from '@/cases/mary-celeste/case';
import Report from '@/features/verdict/Report';
import { stubMatchMedia } from '@/test/match-media';

vi.mock('@/features/story/use-story-music', () => ({ useStoryMusic: vi.fn() }));

function Where() {
  return <output data-testid="where">{useLocation().pathname}</output>;
}

beforeEach(() => {
  stubMatchMedia({ reducedMotion: true });
  localStorage.setItem(
    `histor:case:${maryCeleste.id}`,
    JSON.stringify({ opened: maryCeleste.evidence.slice(0, maryCeleste.closeThreshold).map(evidence => evidence.id), pins: {}, verdict: maryCeleste.theories[0].id })
  );
});

afterEach(() => {
  cleanup();
  localStorage.clear();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('the report legend entry', () => {
  test('offers the reading room after the report and sends the reader there', () => {
    render(
      <MemoryRouter initialEntries={[`/case/${maryCeleste.id}/report`]}>
        <InvestigationProvider caseData={maryCeleste}>
          <Report />
          <Where />
        </InvestigationProvider>
      </MemoryRouter>
    );
    expect(screen.getByText("You've weighed the record. Now hear what people told instead.")).toBeDefined();
    fireEvent.click(screen.getByRole('button', { name: 'Read the legends' }));
    expect(screen.getByTestId('where').textContent).toBe(`/case/${maryCeleste.id}/legends`);
  });
});
