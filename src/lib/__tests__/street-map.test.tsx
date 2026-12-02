// @vitest-environment jsdom
// The case-driven chart: a case can supply an old street map instead of a sea chart. The Ripper's Whitechapel: its
// streets, its six marked places (five dots, one cross for the apron), each named with a note, no route and no ship;
// labels never overlap. The Mary Celeste's sea chart is untouched.
import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, test } from 'vitest';
import VoyageChart from '@/features/story/VoyageChart';
import jackTheRipper from '@/cases/jack-the-ripper/case';
import maryCeleste from '@/cases/mary-celeste/case';
import { validateCase } from '@/lib/validate-case';
import { DEFAULT_CHART_TITLE, STREET_MAP_WIDTH, buildRoute, layoutLabels, type Rect } from '@/lib/voyage-chart';

afterEach(cleanup);

const overlap = (a: Rect, b: Rect) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

describe('the Ripper\'s street map (geometry)', () => {
  const route = buildRoute(jackTheRipper.voyage, jackTheRipper.story);

  test('a street map: streets, no coasts, no grid, no route', () => {
    expect(route.style).toBe('streets');
    expect(route.title).toBe('Map of Whitechapel, 1888');
    expect(route.width).toBe(STREET_MAP_WIDTH);
    expect(route.streets.length).toBe(jackTheRipper.voyage!.streets!.length);
    expect(route.coast).toEqual([]);
    expect(route.grid).toEqual({ meridians: [], parallels: [] });
    expect(route.segments).toEqual([]);
  });

  test('the six places, each with its label, note and chapter, all on the map', () => {
    expect(route.points.map(point => [point.label, point.note, point.kind, jackTheRipper.story[point.chapterIndex].id])).toEqual([
      ["Buck's Row", 'Polly Nichols, 31 Aug', 'killed', 's-terror'],
      ['Hanbury Street', 'Annie Chapman, 8 Sep', 'killed', 's-terror'],
      ['Berner Street', 'Elizabeth Stride, 30 Sep', 'killed', 's-name'],
      ['Mitre Square', 'Catherine Eddowes, 30 Sep', 'killed', 's-name'],
      ['Goulston Street', 'The apron, 30 Sep', 'trace', 's-name'],
      ["Dorset Street, Miller's Court", 'Mary Jane Kelly, 9 Nov', 'killed', 's-last'],
    ]);
    for (const point of route.points) {
      expect(point.x, point.id).toBeGreaterThan(0);
      expect(point.x, point.id).toBeLessThan(route.width);
      expect(point.y, point.id).toBeGreaterThan(0);
      expect(point.y, point.id).toBeLessThan(route.height);
    }
    // The key names both kinds of mark.
    expect(route.key!.rows.map(row => row.kind)).toEqual(['killed', 'trace']);
  });

  test('where the places lie: Mitre Square west of Goulston Street, Berner Street and Buck\'s Row to the east, Dorset Street north of Goulston Street', () => {
    const at = Object.fromEntries(route.points.map(point => [point.id, point]));
    expect(at['mitre-square'].x).toBeLessThan(at['goulston-street'].x);
    expect(at['berner-street'].x).toBeGreaterThan(at['goulston-street'].x);
    expect(at['bucks-row'].x).toBeGreaterThan(at['berner-street'].x);
    expect(at['dorset-street'].y).toBeLessThan(at['goulston-street'].y);
    expect(at['hanbury-street'].y).toBeLessThan(at['dorset-street'].y);
  });

  test.each([undefined, 'dorset-street', 'mitre-square'])('labels (active: %s) never overlap each other, the key or the compass, and stay on the map', active => {
    const { main } = layoutLabels(route, active);
    expect(main).toHaveLength(6);
    const compass = { x: route.compass.x - route.compass.r, y: route.compass.y - route.compass.r, w: route.compass.r * 2, h: route.compass.r * 2 };
    main.forEach((label, index) => {
      expect(label.box.x).toBeGreaterThanOrEqual(0);
      expect(label.box.y).toBeGreaterThanOrEqual(0);
      expect(label.box.x + label.box.w).toBeLessThanOrEqual(route.width);
      expect(label.box.y + label.box.h).toBeLessThanOrEqual(route.height);
      expect(overlap(label.box, route.key!.box), label.id).toBe(false);
      expect(overlap(label.box, compass), label.id).toBe(false);
      main.slice(index + 1).forEach(other => expect(overlap(label.box, other.box), `${label.id} / ${other.id}`).toBe(false));
      expect(label.sub).toBeDefined();
    });
  });
});

describe('the chart component, driven by the case', () => {
  test('the street map draws streets, names them, marks the apron with a cross and the rest with dots; no ship', () => {
    const route = buildRoute(jackTheRipper.voyage, jackTheRipper.story);
    const { container } = render(<VoyageChart route={route} variant="still" upTo={jackTheRipper.story.length - 1} />);
    expect(container.querySelectorAll('[data-chart="street"]')).toHaveLength(route.streets.length);
    expect([...container.querySelectorAll('[data-chart="street-name"]')].map(text => text.textContent)).toContain('Commercial Street');
    expect(container.querySelector('[data-chart="point"][data-id="goulston-street"]')!.tagName.toLowerCase()).toBe('path');
    expect(container.querySelector('[data-chart="point"][data-id="mitre-square"]')!.tagName.toLowerCase()).toBe('circle');
    expect(container.querySelector('[data-chart="ship"]')).toBeNull();
    expect([...container.querySelectorAll('[data-chart="label-note"]')].map(text => text.textContent)).toContain('Mary Jane Kelly, 9 Nov');
    expect(container.querySelector('figcaption')!.textContent).toBe('Map of Whitechapel, 1888');
  });

  test('a place is marked only once the story reaches its chapter', () => {
    const route = buildRoute(jackTheRipper.voyage, jackTheRipper.story);
    const { container } = render(<VoyageChart route={route} variant="still" upTo={1} />);
    const shown = (id: string) => (container.querySelector<SVGElement>(`[data-chart="point"][data-id="${id}"]`)!.style.opacity === '1');
    expect(shown('bucks-row')).toBe(true);
    expect(shown('mitre-square')).toBe(false);
    expect(shown('dorset-street')).toBe(false);
  });

  test('the Mary Celeste keeps its sea chart: coasts, the route, the ship, its own name; no streets', () => {
    const route = buildRoute(maryCeleste.voyage, maryCeleste.story);
    expect(route.style).toBe('sea');
    expect(route.title).toBe(DEFAULT_CHART_TITLE);
    expect(route.segments.length).toBeGreaterThan(0);
    const { container } = render(<VoyageChart route={route} variant="still" upTo={2} />);
    expect(container.querySelector('[data-chart="streets"]')).toBeNull();
    expect(container.querySelector('[data-chart="ship"]')).not.toBeNull();
    expect(container.querySelector('[data-chart="label-note"]')).toBeNull();
  });

  test('a street map with no streets, or a street with one point, does not validate', () => {
    const voyage = jackTheRipper.voyage!;
    expect(validateCase({ ...jackTheRipper, voyage: { ...voyage, streets: [] } }).some(error => error.includes('voyage.streets'))).toBe(true);
    expect(validateCase({ ...jackTheRipper, voyage: { ...voyage, streets: [{ path: [[51.5, -0.07]] }] } }).some(error => error.includes('streets[0].path'))).toBe(true);
  });
});
