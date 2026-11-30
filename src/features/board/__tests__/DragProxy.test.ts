// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { createDragProxy } from '@/features/board/use-desk-drag';

describe('the dragged copy', () => {
  it('is a child of the body, above everything, while the original hides in place', () => {
    const board = document.createElement('div');
    const tab = document.createElement('a');
    tab.id = 'tab';
    board.appendChild(tab);
    document.body.appendChild(board);

    const proxy = createDragProxy(tab);
    expect(proxy.element.parentElement).toBe(document.body);
    expect(proxy.element.style.position).toBe('fixed');
    expect(Number(proxy.element.style.zIndex)).toBeGreaterThan(1000000);
    expect(proxy.element.id).toBe('');
    expect(tab.style.visibility).toBe('hidden');
    expect(tab.parentElement).toBe(board);

    proxy.remove();
    expect(proxy.element.isConnected).toBe(false);
    expect(tab.style.visibility).toBe('');
    board.remove();
  });
});
