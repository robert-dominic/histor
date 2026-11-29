// src/lib/__tests__/voyage-chart.test.ts
import { describe, expect, test } from 'vitest';
import maryCeleste from '@/cases/mary-celeste/case';
import { CHART_HEIGHT, CHART_WIDTH, COAST_PATHS, buildRoute, inInsetArea, layoutLabels, placeLabels, project, routeUpTo, segmentHits, type Rect } from '@/lib/voyage-chart';

const route = buildRoute(maryCeleste.voyage, maryCeleste.story);

describe('voyage chart', () => {
  test('west is left, north is up, and the route lies inside the chart', () => {
    expect(project(-74, 40).x).toBeLessThan(project(-5, 36).x);
    expect(project(-20, 44).y).toBeLessThan(project(-20, 36).y);
    for (const point of route.points) {
      expect(point.x).toBeGreaterThan(0);
      expect(point.x).toBeLessThan(CHART_WIDTH);
      expect(point.y).toBeGreaterThan(0);
      expect(point.y).toBeLessThan(CHART_HEIGHT);
    }
  });

  test('the coastline data is small and every ring is a closed path', () => {
    expect(COAST_PATHS.length).toBeGreaterThan(5);
    expect(COAST_PATHS.join('').length).toBeLessThan(30_000);
    expect(COAST_PATHS.every(path => path.startsWith('M') && path.endsWith('Z'))).toBe(true);
  });

  test('the route runs New York, the last written position, found, Gibraltar; Genoa is never reached', () => {
    expect(route.segments.map(segment => segment.to.id)).toEqual(['last-written', 'found', 'gibraltar']);
    expect(route.unreached.map(point => point.id)).toEqual(['genoa']);
  });

  test('only the stretch that ends where she was found is ghostly', () => {
    expect(route.segments.map(segment => segment.ghostly)).toEqual([false, true, false]);
  });

  test('the last written position has all of its chapter\'s time to itself', () => {
    const chapterTwo = route.segments.filter(segment => segment.to.chapterIndex === 1);
    expect(chapterTwo.map(segment => [segment.slot, segment.slots])).toEqual([[0, 1]]);
  });

  test('at the end of each chapter, the ship is at the last point reached', () => {
    expect(routeUpTo(route, 0).ship?.id).toBe('new-york');
    expect(routeUpTo(route, 1).ship?.id).toBe('last-written');
    expect(routeUpTo(route, 2).ship?.id).toBe('found');
    expect(routeUpTo(route, 4).ship?.id).toBe('gibraltar');
    expect(routeUpTo(route, 4).drawn).toHaveLength(3);
  });

  test('no voyage, no route', () => {
    expect(buildRoute(undefined, maryCeleste.story)).toMatchObject({ points: [], segments: [], unreached: [], inset: null });
  });

  test('the Azores inset: its box sits inside the chart, clear of its own area and of the route', () => {
    const inset = route.inset!;
    expect(inset).not.toBeNull();
    const { box, area } = inset;
    expect(box.x).toBeGreaterThan(0);
    expect(box.y).toBeGreaterThan(0);
    expect(box.x + box.w).toBeLessThan(route.width);
    expect(box.y + box.h).toBeLessThan(route.height);
    const apart = (a: Rect, b: Rect) => a.x + a.w <= b.x || b.x + b.w <= a.x || a.y + a.h <= b.y || b.y + b.h <= a.y;
    expect(apart(box, area)).toBe(true);
    for (const segment of route.segments) {
      expect(segmentHits(box, segment.from.x, segment.from.y, segment.to.x, segment.to.y)).toBe(false);
    }
    // The two close points are in it; the ports are not.
    const inside = route.points.filter(point => inInsetArea(inset, point)).map(point => point.id);
    expect(inside).toEqual(['last-written', 'found']);
  });

  test.each(['new-york', 'last-written', 'found', 'gibraltar', undefined])('labels never overlap each other, a point, the compass or the inset (active: %s)', active => {
    const labels = layoutLabels(route, active);
    const all = [...labels.main, ...labels.inset];
    expect(all.map(label => label.id).sort()).toEqual(route.points.map(point => point.id).sort());
    const hit = (a: Rect, b: Rect) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
    all.forEach((label, index) => {
      all.slice(index + 1).forEach(other => expect(hit(label.box, other.box), `${label.id} and ${other.id}`).toBe(false));
    });
    for (const label of labels.main) {
      expect(label.box.x).toBeGreaterThanOrEqual(0);
      expect(label.box.x + label.box.w).toBeLessThanOrEqual(route.width);
      expect(label.box.y).toBeGreaterThanOrEqual(0);
      expect(label.box.y + label.box.h).toBeLessThanOrEqual(route.height);
      expect(hit(label.box, route.inset!.box)).toBe(false);
      expect(hit(label.box, route.key!.box), `${label.id} over the key`).toBe(false);
      for (const point of route.points) {
        expect(hit(label.box, { x: point.x - 2, y: point.y - 2, w: 4, h: 4 }), `${label.id} over ${point.id}`).toBe(false);
      }
    }
    for (const label of labels.inset) {
      const box = route.inset!.box;
      expect(label.box.x).toBeGreaterThanOrEqual(box.x);
      expect(label.box.x + label.box.w).toBeLessThanOrEqual(box.x + box.w);
      expect(label.box.y).toBeGreaterThanOrEqual(box.y);
      expect(label.box.y + label.box.h).toBeLessThanOrEqual(box.y + box.h);
    }
  });

  test('one point for each event, and a key with one line for each kind of point', () => {
    expect(route.points.map(point => point.kind)).toEqual(['start', 'last-written', 'found', 'taken-to', 'never-reached']);
    expect(route.points.find(point => point.id === 'last-written')?.label).toBe('Last written position, 25 Nov');
    expect(route.key?.rows.map(row => row.kind)).toEqual(['start', 'last-written', 'found', 'taken-to', 'never-reached']);
  });

  test('the key sits inside the chart, clear of the compass, the inset and every point', () => {
    const box = route.key!.box;
    const hit = (a: Rect, b: Rect) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.y + box.h).toBeLessThanOrEqual(route.height);
    expect(hit(box, route.inset!.box)).toBe(false);
    const { x, y, r } = route.compass;
    expect(hit(box, { x: x - r, y: y - r, w: 2 * r, h: 2 * r })).toBe(false);
    for (const point of route.points) {
      expect(hit(box, { x: point.x - 3, y: point.y - 3, w: 6, h: 6 }), point.id).toBe(false);
    }
  });

  test('only the active point is at full size', () => {
    const labels = layoutLabels(route, 'found');
    const sizes = new Map([...labels.main, ...labels.inset].map(label => [label.id, label.size]));
    expect(sizes.get('found')).toBeGreaterThan(sizes.get('last-written')!);
    expect(new Set(['gibraltar', 'new-york', 'genoa'].map(id => sizes.get(id))).size).toBe(1);
    expect(sizes.get('gibraltar')).toBeLessThan(layoutLabels(route, 'gibraltar').main.find(label => label.id === 'gibraltar')!.size);
  });

  test('a label that has to stand off from its point gets a leader line', () => {
    const placed = placeLabels(
      Array.from({ length: 10 }, (_, index) => ({ id: `p${index}`, text: `Place number ${index}`, x: 100 + index, y: 50, size: 6 })),
      { bounds: { x: 0, y: 0, w: 200, h: 100 }, blocks: [], lines: [] }
    );
    expect(placed.some(label => label.leader !== null)).toBe(true);
  });

  test('a case can set its own view, and its chart follows it', () => {
    const own = buildRoute({ view: { west: -10, east: 10, south: 40, north: 50 }, points: [{ id: 'p', label: 'P', lat: 45, lon: 0, chapter: maryCeleste.story[0].id, kind: 'taken-to' }] }, maryCeleste.story);
    expect(own.view).toEqual({ west: -10, east: 10, south: 40, north: 50 });
    expect(own.height).toBe(40);
    expect(own.points[0].x).toBeCloseTo(own.width / 2, 0);
  });
});
