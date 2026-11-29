// @vitest-environment jsdom
// src/pages/__tests__/SharedResult.test.tsx
// A shared link opens that person's certificate, with a stamp into the case; never the landing page.
import { cleanup, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, expect, test } from 'vitest';
import SharedResult from '@/pages/SharedResult';

afterEach(cleanup);
const open = (url: string) =>
  render(
    <MemoryRouter initialEntries={[url]}>
      <Routes>
        <Route path="/result/:caseId" element={<SharedResult />} />
        <Route path="/" element={<p>landing</p>} />
      </Routes>
    </MemoryRouter>
  );

test('shows the certificate read from the link, with the stamp to the case', () => {
  open('/result/mary-celeste?n=Ann+Lee&r=deckhand&l=3&t=t-mutiny&d=2026-05-01&a=1');
  const card = screen.getByRole('img');
  expect(card.getAttribute('aria-label')).toContain('Ann Lee');
  expect(card.getAttribute('aria-label')).toContain('Mary Celeste');
  expect(screen.getByRole('button', { name: /investigate this case yourself/i })).not.toBeNull();
  expect(screen.queryByText('landing')).toBeNull();
});

test('a link with nothing valid says so', () => {
  open('/result/mary-celeste?r=admiral');
  expect(screen.getByText(/does not hold a certificate/i)).not.toBeNull();
});
