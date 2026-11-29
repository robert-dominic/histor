// @vitest-environment jsdom
import { afterEach, describe, expect, test } from 'vitest';
import { clearCaseLive, isCaseReload, loadPosition, markCaseLive, savePosition } from '@/lib/story-position';

afterEach(() => sessionStorage.clear());

describe('story position', () => {
  test('a reload is a reload of a live case; anything else is an entry', () => {
    expect(isCaseReload('c', true)).toBe(false);
    markCaseLive('c');
    expect(isCaseReload('c', true)).toBe(true);
    expect(isCaseReload('c', false)).toBe(false);
    clearCaseLive('c');
    expect(isCaseReload('c', true)).toBe(false);
  });

  test('the place is saved, read back and cleared with the live mark; a broken entry is none', () => {
    savePosition('c', { chapter: 3, fraction: 0.25 });
    expect(loadPosition('c')).toEqual({ chapter: 3, fraction: 0.25 });
    sessionStorage.setItem('histor:story-position:c', '{"chapter":"x"}');
    expect(loadPosition('c')).toBeNull();
    savePosition('c', { chapter: 1, fraction: 2 });
    expect(loadPosition('c')?.fraction).toBe(1);
    clearCaseLive('c');
    expect(loadPosition('c')).toBeNull();
  });
});
