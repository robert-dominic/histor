// src/lib/voyage-chart.ts
// Geometry for the story's chart: an old-chart projection of the North Atlantic, the coastlines,
// a latitude and longitude grid, and the route through a case's voyage points; or, for a case whose chart is a street
// map (`Voyage.style: 'streets'`), its streets and its marked points, with no route between them. Pure: no DOM.

import { COASTLINE } from '@/lib/chart-coastline';
import type { ChartArea, MapStreet, StorySection, Voyage, VoyagePoint } from '@/types/case';

/** The part of the world the chart shows by default, in degrees: the North Atlantic. A case can set its own (`Voyage.view`). */
export const CHART_VIEW: ChartArea = { west: -82, east: 16, south: 24, north: 54 };

/** Units per degree of latitude, in the chart's viewBox (a sea chart). */
const SCALE = 4;
/** A street map's width in viewBox units: its scale is set so the few streets it shows fill it. */
export const STREET_MAP_WIDTH = 400;

const lonFactorOf = (view: ChartArea) => Math.cos((((view.south + view.north) / 2) * Math.PI) / 180);

/** The scale of a chart of `view`: a sea chart's fixed one, or a street map's, which fills its width. */
function scaleOf(view: ChartArea, style: Voyage['style']): number {
  return style === 'streets' ? STREET_MAP_WIDTH / ((view.east - view.west) * lonFactorOf(view)) : SCALE;
}

/** The size of a chart of `view`: longitude is narrowed by the cosine of the middle latitude, so nothing is stretched sideways. */
function chartSize(view: ChartArea, scale = SCALE): { width: number; height: number; lonFactor: number } {
  const lonFactor = lonFactorOf(view);
  return { width: Math.round((view.east - view.west) * lonFactor * scale), height: Math.round((view.north - view.south) * scale * 10) / 10, lonFactor };
}

/** A projection from degrees (east and north positive) to the chart's viewBox units, for `view`. */
export function projector(view: ChartArea, scale = SCALE): (lon: number, lat: number) => { x: number; y: number } {
  const lonFactor = lonFactorOf(view);
  return (lon, lat) => ({
    x: Math.round((lon - view.west) * lonFactor * scale * 10) / 10,
    y: Math.round((view.north - lat) * scale * 10) / 10,
  });
}

export const CHART_WIDTH = chartSize(CHART_VIEW).width;
export const CHART_HEIGHT = chartSize(CHART_VIEW).height;

/** A position on the default chart, in viewBox units, from degrees (east and north positive). */
export const project = projector(CHART_VIEW);

/** The coastlines of `view` as SVG path data, one closed ring each. */
function coastPaths(view: ChartArea): string[] {
  const at = projector(view);
  return COASTLINE.map(ring => {
    const points = ring.split(' ').map(pair => {
      const [lon, lat] = pair.split(',').map(Number);
      return at(lon, lat);
    });
    return `M${points.map(point => `${point.x} ${point.y}`).join('L')}Z`;
  });
}

/** The default chart's coastlines. Built once. */
export const COAST_PATHS: readonly string[] = coastPaths(CHART_VIEW);

/** Faint grid lines every 10 degrees, for `view`. */
function gridOf(view: ChartArea): { meridians: number[]; parallels: number[] } {
  const at = projector(view);
  const range = (from: number, to: number) => {
    const out: number[] = [];
    for (let value = Math.ceil(from / 10) * 10; value <= to; value += 10) {
      out.push(value);
    }
    return out;
  };
  return {
    meridians: range(view.west, view.east).map(lon => at(lon, view.north).x),
    parallels: range(view.south, view.north).map(lat => at(view.west, lat).y),
  };
}

export const GRID = gridOf(CHART_VIEW);

export interface ChartPoint extends VoyagePoint {
  x: number;
  y: number;
  /** The chapter's place in the story, from 0. */
  chapterIndex: number;
}

export interface ChartSegment {
  /** The point the segment starts from. */
  from: ChartPoint;
  /** The point the segment ends at. */
  to: ChartPoint;
  /** SVG path data, from the previous reached point to `to`. */
  d: string;
  /** True for the stretch she sailed alone: the segment that ends where she was found. */
  ghostly: boolean;
  /** Within its chapter: this is segment `slot` of `slots` drawn there, from 0. */
  slot: number;
  slots: number;
}

/** What each kind of point is called in the chart's key. */
export const KEY_TEXT: Record<VoyagePoint['kind'], string> = {
  start: 'Set out from',
  'last-written': 'Last written position',
  found: 'Found adrift',
  'taken-to': 'Taken to',
  'never-reached': 'Never reached',
  killed: 'Where a woman was killed',
  trace: 'Where a trace was found',
};
const KEY_ORDER: VoyagePoint['kind'][] = ['start', 'last-written', 'found', 'taken-to', 'never-reached', 'killed', 'trace'];
export const KEY_TYPE = 6;
export const KEY_ROW = 9;

export interface ChartKey {
  box: Rect;
  rows: { kind: VoyagePoint['kind']; text: string; x: number; y: number }[];
}

/** The key's box at the bottom left, as wide as its longest line needs and one row for each kind present. */
function buildKey(points: ChartPoint[], height: number): ChartKey | null {
  const kinds = KEY_ORDER.filter(kind => points.some(point => point.kind === kind));
  if (kinds.length === 0) {
    return null;
  }
  const widest = Math.max(...kinds.map(kind => labelWidth(KEY_TEXT[kind], KEY_TYPE)));
  const w = Math.round(widest + 24);
  const h = kinds.length * KEY_ROW + 6;
  const box = { x: 4, y: height - h - 4, w, h };
  return { box, rows: kinds.map((kind, row) => ({ kind, text: KEY_TEXT[kind], x: box.x + 17, y: box.y + 3 + row * KEY_ROW + KEY_ROW / 2 })) };
}

/** A street of a street map, drawn: its line, and where its name is written (along its longest stretch). */
export interface ChartStreet {
  d: string;
  main: boolean;
  name: { text: string; x: number; y: number; angle: number } | null;
}

export interface ChartRoute {
  /** A sea chart (coasts, grid, route and ship) or a street map (streets and marked points). */
  style: 'sea' | 'streets';
  /** The chart's name, for its button and screen readers. */
  title: string;
  /** A street map's streets (none on a sea chart). */
  streets: ChartStreet[];
  /** The chart's size in viewBox units, and the part of the world it shows. */
  width: number;
  height: number;
  view: ChartArea;
  /** The coasts and the grid for that view. */
  coast: readonly string[];
  grid: { meridians: number[]; parallels: number[] };
  /** The magnified box, the compass rose: where they sit, in viewBox units. Null when the case has no inset. */
  inset: ChartInset | null;
  compass: { x: number; y: number; r: number };
  points: ChartPoint[];
  /** The reached points' route, in order. The first reached point is where she set out. */
  segments: ChartSegment[];
  /** Destinations she never reached. */
  unreached: ChartPoint[];
  /** The key: one line for each kind of point the chart shows, in a box at the bottom left. Null with no points. */
  key: ChartKey | null;
}

/** The chart's name when a case gives none. */
export const DEFAULT_CHART_TITLE = 'Chart of the voyage';

/** A street drawn in `at`'s space, its name laid along its longest stretch, never upside down. */
function drawStreet(street: MapStreet, at: (lon: number, lat: number) => { x: number; y: number }): ChartStreet {
  const points = street.path.map(([lat, lon]) => at(lon, lat));
  let best = 0;
  let longest = -1;
  points.slice(1).forEach((point, index) => {
    const length = Math.hypot(point.x - points[index].x, point.y - points[index].y);
    if (length > longest) {
      longest = length;
      best = index;
    }
  });
  const a = points[best];
  const b = points[best + 1];
  let angle = (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI;
  if (angle > 90) {
    angle -= 180;
  } else if (angle < -90) {
    angle += 180;
  }
  const round = (value: number) => Math.round(value * 10) / 10;
  return {
    d: `M${points.map(point => `${point.x} ${point.y}`).join('L')}`,
    main: street.main === true,
    name: street.name === undefined ? null : { text: street.name, x: round((a.x + b.x) / 2), y: round((a.y + b.y) / 2), angle: round(angle) },
  };
}

/** The route through a voyage. Points whose chapter is not in the story are left out. */
export function buildRoute(voyage: Voyage | undefined, story: StorySection[]): ChartRoute {
  const view = voyage?.view ?? CHART_VIEW;
  const style = voyage?.style ?? 'sea';
  const scale = scaleOf(view, style);
  const { width, height } = chartSize(view, scale);
  const at = projector(view, scale);
  const chapterIndex = new Map(story.map((section, index) => [section.id, index]));
  const points: ChartPoint[] = (voyage?.points ?? []).flatMap(point => {
    const index = chapterIndex.get(point.chapter);
    return index === undefined ? [] : [{ ...point, ...at(point.lon, point.lat), chapterIndex: index }];
  });
  // A street map's points are marked one by one, with no route between them.
  const reached = style === 'streets' ? [] : points.filter(point => point.unreached !== true);

  const segments: ChartSegment[] = reached.slice(1).map((to, index) => {
    const from = reached[index];
    return { from, to, d: `M${from.x} ${from.y}L${to.x} ${to.y}`, ghostly: to.kind === 'found', slot: 0, slots: 1 };
  });
  // Segments that end in the same chapter share its time, one after another.
  const byChapter = new Map<number, ChartSegment[]>();
  for (const segment of segments) {
    const list = byChapter.get(segment.to.chapterIndex) ?? [];
    list.push(segment);
    byChapter.set(segment.to.chapterIndex, list);
  }
  for (const list of byChapter.values()) {
    list.forEach((segment, slot) => {
      segment.slot = slot;
      segment.slots = list.length;
    });
  }

  const compassAt = voyage?.compass ?? { x: 0.9, y: 0.85 };
  const streets = style === 'streets';
  return {
    style,
    title: voyage?.title ?? DEFAULT_CHART_TITLE,
    streets: streets ? (voyage?.streets ?? []).map(street => drawStreet(street, at)) : [],
    width,
    height,
    view,
    coast: streets ? [] : voyage?.view === undefined ? COAST_PATHS : coastPaths(view),
    grid: streets ? { meridians: [], parallels: [] } : voyage?.view === undefined ? GRID : gridOf(view),
    inset: voyage?.inset === undefined ? null : buildInset(voyage.inset, view, width, height),
    compass: { x: Math.round(compassAt.x * width * 10) / 10, y: Math.round(compassAt.y * height * 10) / 10, r: Math.round(width * 0.045 * 10) / 10 },
    points,
    segments,
    unreached: points.filter(point => point.unreached === true),
    key: buildKey(points, height),
  };
}

/**
 * The chart as it stands at the end of chapter `index`: the segments drawn so far, and where the ship is.
 * Used where the chart is shown still (reduced motion).
 */
export function routeUpTo(route: ChartRoute, index: number): { drawn: ChartSegment[]; ship: ChartPoint | undefined } {
  const drawn = route.segments.filter(segment => segment.to.chapterIndex <= index);
  const start = route.points.find(point => point.unreached !== true);
  return { drawn, ship: drawn.length > 0 ? drawn[drawn.length - 1].to : start };
}

// ---------- The inset: a small box that magnifies a crowded area ----------

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface ChartInset {
  /** The magnified area on the chart itself, outlined there. */
  area: Rect;
  /** The box that shows it, magnified by `scale`. */
  box: Rect;
  scale: number;
  /** A thin line from the outlined area to the box. */
  link: { x1: number; y1: number; x2: number; y2: number };
}

const clamp = (value: number, low: number, high: number) => Math.min(Math.max(value, low), high);

function buildInset(inset: NonNullable<Voyage['inset']>, view: ChartArea, width: number, height: number): ChartInset {
  const at = projector(view);
  const topLeft = at(inset.area.west, inset.area.north);
  const bottomRight = at(inset.area.east, inset.area.south);
  const area: Rect = { x: topLeft.x, y: topLeft.y, w: bottomRight.x - topLeft.x, h: bottomRight.y - topLeft.y };
  const boxWidth = (inset.width ?? 0.32) * width;
  const scale = boxWidth / area.w;
  const boxHeight = area.h * scale;
  const box: Rect = {
    x: clamp(inset.at.x * width - boxWidth / 2, 2, width - 2 - boxWidth),
    y: clamp(inset.at.y * height - boxHeight / 2, 2, height - 2 - boxHeight),
    w: boxWidth,
    h: boxHeight,
  };
  const centre = (rect: Rect) => ({ x: rect.x + rect.w / 2, y: rect.y + rect.h / 2 });
  const nearest = (rect: Rect, to: { x: number; y: number }) => ({ x: clamp(to.x, rect.x, rect.x + rect.w), y: clamp(to.y, rect.y, rect.y + rect.h) });
  const from = nearest(area, centre(box));
  const to = nearest(box, centre(area));
  return { area, box, scale, link: { x1: from.x, y1: from.y, x2: to.x, y2: to.y } };
}

/** True when a chart position lies inside the magnified area. */
export function inInsetArea(inset: ChartInset | null, point: { x: number; y: number }): boolean {
  return inset !== null && point.x >= inset.area.x && point.x <= inset.area.x + inset.area.w && point.y >= inset.area.y && point.y <= inset.area.y + inset.area.h;
}

/** A chart position as it appears inside the inset's box. */
export function toInset(inset: ChartInset, point: { x: number; y: number }): { x: number; y: number } {
  return { x: inset.box.x + (point.x - inset.area.x) * inset.scale, y: inset.box.y + (point.y - inset.area.y) * inset.scale };
}

// ---------- Labels that never overlap ----------

export interface LabelItem {
  id: string;
  text: string;
  /** The point it names, in the space it is placed in. */
  x: number;
  y: number;
  /** Font size in viewBox units. */
  size: number;
  /** A second, smaller line under the text. */
  sub?: string;
}

export interface PlacedLabel extends LabelItem {
  /** Where the text starts (`anchor`), on its baseline. */
  tx: number;
  ty: number;
  anchor: 'start' | 'middle' | 'end';
  /** The label's box, for checks. */
  box: Rect;
  /** A thin line from the point to the label, when the label had to stand off. */
  leader: { x1: number; y1: number; x2: number; y2: number } | null;
}

/** How wide a label is, in viewBox units: an estimate for a handwritten face. */
export const labelWidth = (text: string, size: number) => text.length * size * 0.46;
/** A label's second line, as a share of its size. */
export const SUB_TYPE = 0.82;
/** A label's box: one line, or two with its note. */
function labelBox(item: LabelItem): { w: number; h: number } {
  const w = Math.max(labelWidth(item.text, item.size), item.sub === undefined ? 0 : labelWidth(item.sub, item.size * SUB_TYPE));
  return { w, h: item.size * 1.15 + (item.sub === undefined ? 0 : item.size * SUB_TYPE * 1.15) };
}
const LABEL_PAD = 1.2;
const POINT_CLEAR = 3.6;

const overlap = (a: Rect, b: Rect) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
const grow = (rect: Rect, by: number): Rect => ({ x: rect.x - by, y: rect.y - by, w: rect.w + 2 * by, h: rect.h + 2 * by });

/** True when the segment crosses the rectangle. */
export function segmentHits(rect: Rect, x1: number, y1: number, x2: number, y2: number): boolean {
  const inside = (x: number, y: number) => x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h;
  if (inside(x1, y1) || inside(x2, y2)) {
    return true;
  }
  const cross = (ax: number, ay: number, bx: number, by: number, cx: number, cy: number, dx: number, dy: number) => {
    const d = (bx - ax) * (dy - cy) - (by - ay) * (dx - cx);
    if (d === 0) {
      return false;
    }
    const t = ((cx - ax) * (dy - cy) - (cy - ay) * (dx - cx)) / d;
    const u = ((cx - ax) * (by - ay) - (cy - ay) * (bx - ax)) / d;
    return t >= 0 && t <= 1 && u >= 0 && u <= 1;
  };
  const { x, y, w, h } = rect;
  return (
    cross(x1, y1, x2, y2, x, y, x + w, y) ||
    cross(x1, y1, x2, y2, x + w, y, x + w, y + h) ||
    cross(x1, y1, x2, y2, x, y + h, x + w, y + h) ||
    cross(x1, y1, x2, y2, x, y, x, y + h)
  );
}

export interface LabelSpace {
  /** The labels must stay inside this. */
  bounds: Rect;
  /** Boxes that labels keep clear of: the compass, the inset, other furniture. */
  blocks: Rect[];
  /** The route's stretches, which labels keep off. */
  lines: { x1: number; y1: number; x2: number; y2: number }[];
}

/** Candidate positions around a point: an angle (degrees, 0 = right, clockwise) at a growing distance. */
const ANGLES = [-35, 35, -145, 145, -90, 90, 0, 180, -60, 60, -120, 120];
const DISTANCES = [5, 10, 17, 26, 36, 48];

/**
 * Places each label beside its point so that no two labels, no point, no block and no stretch of the route overlap
 * (nearer first; a label that has to stand off gets a thin leader line). The items come in priority order: the first
 * is placed first. Pure and the same every time.
 */
export function placeLabels(items: LabelItem[], space: LabelSpace): PlacedLabel[] {
  const placed: PlacedLabel[] = [];
  const points: Rect[] = items.map(item => ({ x: item.x - POINT_CLEAR, y: item.y - POINT_CLEAR, w: POINT_CLEAR * 2, h: POINT_CLEAR * 2 }));
  for (const item of items) {
    const { w, h } = labelBox(item);
    const line = item.size * 1.15;
    let best: PlacedLabel | null = null;
    search: for (const distance of DISTANCES) {
      for (const angle of ANGLES) {
        const rad = (angle * Math.PI) / 180;
        const ax = item.x + Math.cos(rad) * distance;
        const ay = item.y + Math.sin(rad) * distance;
        const side: PlacedLabel['anchor'] = Math.cos(rad) > 0.3 ? 'start' : Math.cos(rad) < -0.3 ? 'end' : 'middle';
        const box: Rect = {
          x: side === 'start' ? ax : side === 'end' ? ax - w : ax - w / 2,
          y: Math.sin(rad) < -0.3 ? ay - h : Math.sin(rad) > 0.3 ? ay : ay - h / 2,
          w,
          h,
        };
        const padded = grow(box, LABEL_PAD);
        const b = space.bounds;
        if (box.x < b.x || box.y < b.y || box.x + box.w > b.x + b.w || box.y + box.h > b.y + b.h) {
          continue;
        }
        if (placed.some(other => overlap(padded, other.box)) || points.some(rect => overlap(padded, rect)) || space.blocks.some(rect => overlap(padded, rect))) {
          continue;
        }
        if (space.lines.some(line => segmentHits(padded, line.x1, line.y1, line.x2, line.y2))) {
          continue;
        }
        const near = { x: clamp(item.x, box.x, box.x + box.w), y: clamp(item.y, box.y, box.y + box.h) };
        const stands = Math.hypot(near.x - item.x, near.y - item.y) > 6;
        // A leader may not run through another label.
        if (stands && placed.some(other => segmentHits(other.box, item.x, item.y, near.x, near.y))) {
          continue;
        }
        const tx = side === 'start' ? box.x : side === 'end' ? box.x + box.w : box.x + box.w / 2;
        best = {
          ...item,
          tx,
          ty: box.y + line * 0.78,
          anchor: side,
          box,
          leader: stands ? { x1: item.x, y1: item.y, x2: near.x, y2: near.y } : null,
        };
        break search;
      }
    }
    if (best === null) {
      // Nothing fits: stand it off at the far end, above the point, rather than lose it.
      const box: Rect = { x: clamp(item.x - w / 2, space.bounds.x, space.bounds.x + space.bounds.w - w), y: clamp(item.y - 48, space.bounds.y, space.bounds.y + space.bounds.h - h), w, h };
      best = { ...item, tx: box.x + w / 2, ty: box.y + line * 0.78, anchor: 'middle', box, leader: { x1: item.x, y1: item.y, x2: clamp(item.x, box.x, box.x + w), y2: box.y + h } };
    }
    placed.push(best);
  }
  return placed;
}

/** The sizes of a label: the active point's at full size, the others smaller. */
/** The type inside the inset, as a share of the chart's. */
const INSET_TYPE = 0.82;
export const LABEL_SIZE = { active: 10, other: 6.6 } as const;

export interface ChartLabels {
  /** On the chart itself. Points inside the inset's area are named in the inset. */
  main: PlacedLabel[];
  /** Inside the inset's box. */
  inset: PlacedLabel[];
}

/**
 * Every label of the chart: the active point's first and at full size, the rest smaller and in the order of the
 * route. Points inside the inset's area are labelled in the inset (in its own space); the rest on the chart.
 */
export function layoutLabels(route: ChartRoute, activeId: string | undefined): ChartLabels {
  const ordered = [...route.points].sort((a, b) => Number(b.id === activeId) - Number(a.id === activeId));
  const sizeOf = (point: ChartPoint) => (point.id === activeId ? LABEL_SIZE.active : LABEL_SIZE.other);
  const inside = ordered.filter(point => inInsetArea(route.inset, point));
  const outside = ordered.filter(point => !inInsetArea(route.inset, point));

  const furniture: Rect[] = [{ x: route.compass.x - route.compass.r - 4, y: route.compass.y - route.compass.r - 9, w: route.compass.r * 2 + 8, h: route.compass.r * 2 + 13 }];
  if (route.key !== null) {
    furniture.push(grow(route.key.box, 3));
  }
  if (route.inset !== null) {
    furniture.push(grow(route.inset.box, 3), grow(route.inset.area, 1));
  }
  const reached = route.segments.map(segment => ({ x1: segment.from.x, y1: segment.from.y, x2: segment.to.x, y2: segment.to.y }));
  // Points that are named in the inset still sit on the chart: keep the chart's labels off them.
  const main = placeLabels(
    outside.map(point => ({ id: point.id, text: point.label, ...(point.note === undefined ? {} : { sub: point.note }), x: point.x, y: point.y, size: sizeOf(point) })),
    { bounds: { x: 2, y: 2, w: route.width - 4, h: route.height - 4 }, blocks: [...furniture, ...inside.map(point => ({ x: point.x - 3, y: point.y - 3, w: 6, h: 6 }))], lines: reached }
  );
  let insetLabels: PlacedLabel[] = [];
  if (route.inset !== null) {
    const inset = route.inset;
    const box = inset.box;
    const local = inside.map(point => ({ ...point, ...toInset(inset, point) }));
    const lines = route.segments
      .map(segment => ({ from: toInset(inset, segment.from), to: toInset(inset, segment.to) }))
      .map(line => ({ x1: line.from.x, y1: line.from.y, x2: line.to.x, y2: line.to.y }));
    insetLabels = placeLabels(
      // Inside the magnified box the type is a little smaller, so the three close points each find room.
      local.map(point => ({ id: point.id, text: point.label, ...(point.note === undefined ? {} : { sub: point.note }), x: point.x, y: point.y, size: sizeOf(point) * INSET_TYPE })),
      { bounds: { x: box.x + 1, y: box.y + 1, w: box.w - 2, h: box.h - 2 }, blocks: [], lines }
    );
  }
  return { main, inset: insetLabels };
}
