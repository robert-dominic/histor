// @vitest-environment jsdom
// The closing modal: the Mary Celeste's text from docs/content/mary-celeste/story.md, one button, no second way out.
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import maryCeleste from '@/cases/mary-celeste/case';
import Fork from '@/features/fork/Fork';
import { stubMatchMedia } from '@/test/match-media';

beforeEach(() => stubMatchMedia({ reducedMotion: true }));
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

function Where() {
  return <output data-testid="where">{useLocation().pathname}</output>;
}

function renderFork(onClose = vi.fn(), legendsHref?: string) {
  render(
    <MemoryRouter>
      <Fork fork={maryCeleste.fork} caseNumber={maryCeleste.caseNumber} filesHref="/case/mary-celeste/files" legendsHref={legendsHref} open onClose={onClose} />
      <Where />
    </MemoryRouter>
  );
  return onClose;
}

describe('Fork: the closing modal', () => {
  test('shows the bold line and every line of the closing text', () => {
    renderFork();
    const dialog = screen.getByRole('dialog', { name: 'What next' });
    expect(within(dialog).getAllByText("The story ends here. The case doesn't.").length).toBeGreaterThan(0);
    for (const paragraph of maryCeleste.fork.body ?? []) {
      expect(dialog.textContent).toContain(paragraph.split('\n')[0]);
    }
  });

  test('has one stamp button, "Open the case files", which goes to the files', () => {
    renderFork();
    const dialog = screen.getByRole('dialog', { name: 'What next' });
    expect(within(dialog).getAllByRole('button')).toHaveLength(1);
    expect(within(dialog).queryAllByRole('link')).toHaveLength(0);
    expect(dialog.textContent).toContain(maryCeleste.caseNumber);
    fireEvent.click(within(dialog).getByRole('button', { name: 'Open the case files' }));
    expect(screen.getByTestId('where').textContent).toBe('/case/mary-celeste/files');
  });

  test('offers the plain legends link beneath the case-files stamp when the case has legends', () => {
    renderFork(vi.fn(), '/case/mary-celeste/legends');
    const link = screen.getByRole('link', { name: 'Or just read the legends' });
    expect(link.getAttribute('href')).toBe('/case/mary-celeste/legends');
  });

  test('Escape closes it', () => {
    const onClose = renderFork();
    const dialog = screen.getByRole('dialog', { name: 'What next' });
    dialog.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
