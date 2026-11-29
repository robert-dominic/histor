// The desk in the landing's evidence style: the same textures, the stain kept faint, nothing animated.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const css = readFileSync('src/styles/effects.css', 'utf8');
const section = css.slice(css.indexOf('/* ---- The desk in the landing\'s evidence style'));
const rule = (selector: string) => {
  const at = section.indexOf(`${selector} {`);
  return at === -1 ? '' : section.slice(at, section.indexOf('}', at));
};

describe('the evidence look on the desk', () => {
  it('reuses the landing textures: paper-old, paper-burnt, tape and tear-line', () => {
    for (const texture of ['paper-old.webp', 'paper-burnt.webp', 'tape.svg', 'tear-line.webp']) {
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
