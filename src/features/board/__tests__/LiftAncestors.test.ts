// @vitest-environment jsdom
// A folder in the hand shows above everything: its parents are raised while it is carried, then put back.
import { expect, test } from 'vitest';
import { liftAncestors } from '@/features/board/use-desk-drag';

test('the parents up to the desk are raised and clip nothing, then restored', () => {
  document.body.innerHTML =
    '<div data-desk="fixed"><div id="row" style="position:relative;z-index:1;overflow:hidden"><div id="floor" style="position:relative"><i id="f"></i></div></div></div>';
  const row = document.getElementById('row') as HTMLElement;
  const restore = liftAncestors(document.getElementById('f') as Element);
  expect(row.style.zIndex).toBe('45');
  expect(row.style.overflow).toBe('visible');
  restore();
  expect(row.style.zIndex).toBe('1');
  expect(row.style.overflow).toBe('hidden');
});
