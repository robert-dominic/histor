// @vitest-environment jsdom
// src/features/story/__tests__/PlayChoiceSound.test.tsx
// The play modal's Sound switch takes effect at once, and always shows the same state as the header's button.
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import CaseHeader from '@/components/CaseHeader';
import PlayChoice from '@/features/story/PlayChoice';
import { sound } from '@/lib/sound';
import { FakeAudioContext } from '@/test/fake-audio';

beforeEach(() => {
  localStorage.clear();
  vi.stubGlobal('AudioContext', FakeAudioContext);
  window.AudioContext = FakeAudioContext as unknown as typeof AudioContext;
});
afterEach(() => {
  cleanup();
  sound.setOn('effects', true);
  localStorage.clear();
  vi.unstubAllGlobals();
});

function renderBoth() {
  render(
    <MemoryRouter>
      <CaseHeader caseId="test-case" title="Test Case" years="1900" />
      <PlayChoice title="Test Case" caseNumber="CASE No. 0000-XX" onChoose={vi.fn()} />
    </MemoryRouter>
  );
  return {
    modal: screen.getByRole('switch', { name: 'Sound' }) as HTMLInputElement,
    header: screen.getByRole('button', { name: 'Sound' }),
  };
}

describe('the Sound switch on the play modal', () => {
  test('switched off: nothing can play from the next click on (the stamp included), and the header agrees', () => {
    act(() => {
      sound.setOn('effects', true);
      sound.unlock();
    });
    const { modal, header } = renderBoth();
    expect(sound.bus('effects')).not.toBeNull();
    fireEvent.click(modal);
    expect(modal.checked).toBe(false);
    expect(header.getAttribute('aria-pressed')).toBe('false');
    expect(sound.isOn('effects')).toBe(false);
    expect(sound.bus('effects')).toBeNull();
  });

  test('switched on: the toggle click itself unlocks the audio, so the next click can sound', () => {
    act(() => sound.setOn('effects', false));
    const { modal, header } = renderBoth();
    expect(modal.checked).toBe(false);
    expect(header.getAttribute('aria-pressed')).toBe('false');
    fireEvent.click(modal);
    expect(modal.checked).toBe(true);
    expect(header.getAttribute('aria-pressed')).toBe('true');
    expect(sound.isOn('effects')).toBe(true);
    expect(sound.running).toBe(true);
    expect(sound.bus('effects')).not.toBeNull();
  });

  test('the header button moves the modal switch the same way', () => {
    act(() => sound.setOn('effects', true));
    const { modal, header } = renderBoth();
    fireEvent.click(header);
    expect(header.getAttribute('aria-pressed')).toBe(String(sound.isOn('effects')));
    expect(modal.checked).toBe(sound.isOn('effects'));
  });
});
