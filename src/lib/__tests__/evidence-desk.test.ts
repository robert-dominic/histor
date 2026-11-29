// The desk in the landing's evidence style: the same textures, the stain kept faint, nothing animated.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const css = readFileSync('src/styles/effects.css', 'utf8');
const section = css.slice(css.indexOf('/* ---- The desk in the landing\'s evidence style'));
const rule = (selector: string) => {
  const at = section.indexOf(`${selector} {`);
  return at === -1 ? '' : section.slice(at, section.indexOf('}', at));
};

describe('the reader\'s pages and book', () => {
  it('has whole sheets of old paper on a dark old folder: no torn edge, no burnt border, no tear', () => {
    const folder = css.slice(css.indexOf('.reader-folder {'), css.indexOf('}', css.indexOf('.reader-folder {')));
    expect(folder).toContain('costume/textures/folder-old.webp');
    const paper = css.slice(css.indexOf('.reader-paper[data-paper="plain"] {'), css.indexOf('}', css.indexOf('.reader-paper[data-paper="plain"] {')));
    expect(paper).toContain('landing/textures/paper-old.webp');
    for (const text of [folder, paper]) {
      expect(text).not.toMatch(/paper-burnt|tear-line|torn-edge|mask/);
    }
    expect(css).not.toContain('evidence-mount');
    expect(css).not.toMatch(/\[data-file="sheet"\]\[data-status="legend"\]::after/);
  });
});

describe('the evidence look on the desk', () => {
  it('reuses the landing textures: paper-old and tape', () => {
    for (const texture of ['paper-old.webp', 'tape.svg']) {
      expect(section).toContain(`landing/textures/${texture}`);
    }
  });
  it('keeps the stain faint (at most 10%), so text stays readable', () => {
    for (const selector of ['.evidence-aged::after', '[data-paper="plain"]::after']) {
      const opacity = Number(/opacity:\s*([\d.]+)/.exec(rule(selector))?.[1]);
      expect(opacity, selector).toBeGreaterThan(0);
      expect(opacity, selector).toBeLessThanOrEqual(0.1);
    }
  });
  it('is CSS only: no animation or transition in it', () => {
    expect(section).not.toMatch(/animation|transition|@keyframes/);
  });
  it('never takes a click', () => {
    for (const selector of ['.evidence-aged::after', '.evidence-scorched::before', '.evidence-taped::before']) {
      expect(rule(selector), selector).toContain('pointer-events: none');
    }
  });
});
