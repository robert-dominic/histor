// @vitest-environment jsdom
// The question screen's "Continue": there as soon as the question shows, a ring that fills, pressable at any time.
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, test, vi } from 'vitest';
import QuestionContinue from '@/features/story/QuestionContinue';

afterEach(cleanup);
const ring = () => document.querySelector('rect[pathLength]')!;

describe('Continue on the question screen', () => {
  test('hidden before the question shows; dimmed with an empty ring once it does; pressable before the ring is full', () => {
    const onContinue = vi.fn();
    const { rerender } = render(<QuestionContinue active={false} ready={false} clip={null} reducedMotion={false} onContinue={onContinue} />);
    expect(screen.getByRole('button', { name: 'Continue' }).className).toContain('opacity-0');
    rerender(<QuestionContinue active ready={false} clip={null} reducedMotion={false} onContinue={onContinue} />);
    const button = screen.getByRole('button', { name: 'Continue' });
    expect(button.dataset.ready).toBe('false');
    expect(button.className).toContain('opacity-60');
    expect(button.className).not.toContain('animate-pulse');
    fireEvent.click(button);
    expect(onContinue).toHaveBeenCalledTimes(1);
  });

  test('when ready the ring is full and the button pulses (not under reduced motion)', () => {
    render(<QuestionContinue active ready clip={null} reducedMotion={false} onContinue={() => {}} />);
    expect(ring().getAttribute('stroke-dashoffset')).toBe('0');
    const button = screen.getByRole('button', { name: 'Continue' });
    expect(button.className).toContain('animate-pulse');
    expect(button.className).toContain('motion-reduce:animate-none');
  });

  test('reduced motion: the ring stays empty until ready, then simply shows full', () => {
    const { rerender } = render(<QuestionContinue active ready={false} clip={null} reducedMotion onContinue={() => {}} />);
    expect(ring().getAttribute('stroke-dashoffset')).toBe('100');
    rerender(<QuestionContinue active ready clip={null} reducedMotion onContinue={() => {}} />);
    expect(ring().getAttribute('stroke-dashoffset')).toBe('0');
  });
});
