// src/features/story/VoyageChart.tsx
// The voyage on an old sea chart, drawn in code (run C, 6): aged paper underneath (paper-old), the coasts and land in
// brown ink with a hand-drawn wobble, a compass rose, the route as a dotted ink line, and handwritten labels. Labels
// never overlap (each stands off its point on a thin leader line when it must), only the active point's is at full
// size, and a crowded area (the case's `inset`, for the Mary Celeste the Azores) is magnified in a small box of its
// own with its own labels. Everything comes from the case's voyage data; nothing here names a case.
// Live (the cinematic story): a small chart in the bottom-right corner. ScrollStory draws the route and moves the
// ship as the reader scrolls, by the `data-chart` attributes; nothing here is animated through React state.
// Tapping it opens a larger view with labels; tapping again, the backdrop or Escape closes it.
// Still (reduced motion): drawn as far as a chapter, inline in that chapter's text, with labels.

import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react';
import paperOld from '@/landing/textures/paper-old.webp';
import { KEY_TYPE, inInsetArea, layoutLabels, routeUpTo, toInset, type ChartPoint, type ChartRoute, type PlacedLabel } from '@/lib/voyage-chart';

interface VoyageChartProps {
  route: ChartRoute;
  variant: 'live' | 'still';
  /** The chapter the story has reached: still, the chart is drawn as far as it; live, it says which label is the active one. */
  upTo?: number;
  /** Live only: called when the larger view opens. */
  onExpand?: () => void;
}

const INK = 'var(--color-chart-ink)';

/** One colour for each kind of point; the key on the chart says which is which. A never-reached port is a dashed circle. */
const POINT_FILL: Record<ChartPoint['kind'], string> = {
  start: INK,
  'last-written': 'var(--color-chart-amber)',
  found: 'var(--color-rust)',
  'taken-to': 'var(--color-chart-green)',
  'never-reached': 'none',
};

/** One label: handwritten, with its thin leader line when it stands off. */
function ChartLabel({ label, dim }: { label: PlacedLabel; dim: boolean }) {
  return (
    <g data-chart="label-group" data-id={label.id}>
      {label.leader !== null && (
        <line x1={label.leader.x1} y1={label.leader.y1} x2={label.leader.x2} y2={label.leader.y2} stroke={INK} strokeWidth="0.5" strokeOpacity="0.8" />
      )}
      <text
        data-chart="label"
        data-id={label.id}
        data-active={!dim}
        x={label.tx}
        y={label.ty}
        textAnchor={label.anchor}
        fontFamily="var(--font-hand)"
        fontSize={label.size}
        fontWeight={500}
        fill={INK}
        fillOpacity={dim ? 0.85 : 1}
      >
        {label.text}
      </text>
    </g>
  );
}

/** A compass rose: a long four-pointed star, a short one between, two rings and the N. */
function Compass({ x, y, r }: { x: number; y: number; r: number }) {
  const long = r;
  const short = r * 0.62;
  const star = (reach: number, waist: number) =>
    `M0 ${-reach}L${waist} ${-waist}L${reach} 0L${waist} ${waist}L0 ${reach}L${-waist} ${waist}L${-reach} 0L${-waist} ${-waist}Z`;
  return (
    <g data-chart="compass" transform={`translate(${x} ${y})`} stroke={INK} strokeLinejoin="round">
      <circle r={r * 0.78} fill="none" strokeWidth="0.5" strokeOpacity="0.8" />
      <circle r={r * 0.7} fill="none" strokeWidth="0.3" strokeOpacity="0.6" />
      <path d={star(short, short * 0.22)} transform="rotate(45)" fill={INK} fillOpacity="0.35" strokeWidth="0.4" />
      <path d={star(long, long * 0.16)} fill="var(--color-paper)" fillOpacity="0.7" strokeWidth="0.5" />
      <path d={`M0 ${-long}L${long * 0.16} ${-long * 0.16}L0 0Z`} fill={INK} stroke="none" />
      <path d={`M${long} 0L${long * 0.16} ${long * 0.16}L0 0Z`} fill={INK} fillOpacity="0.55" stroke="none" />
      <path d={`M0 ${long}L${-long * 0.16} ${long * 0.16}L0 0Z`} fill={INK} stroke="none" />
      <path d={`M${-long} 0L${-long * 0.16} ${-long * 0.16}L0 0Z`} fill={INK} fillOpacity="0.55" stroke="none" />
      <text y={-long - 2.2} textAnchor="middle" fontFamily="var(--font-hand)" fontSize={r * 0.62} fontWeight={500} fill={INK} stroke="none">
        N
      </text>
    </g>
  );
}

export default function VoyageChart({ route, variant, upTo = 0, onExpand }: VoyageChartProps) {
  const [expanded, setExpanded] = useState(false);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const ids = useId().replace(/:/g, '');
  const maskId = `${ids}-mask`;
  const listId = useId();
  const live = variant === 'live';
  const still = routeUpTo(route, upTo);
  const start = route.points.find(point => point.unreached !== true);

  // Escape closes the larger view, wherever the focus is.
  useEffect(() => {
    if (!expanded) {
      return;
    }
    const handleKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.stopPropagation();
        setExpanded(false);
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    buttonRef.current?.focus({ preventScroll: true });
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [expanded]);

  if (route.segments.length === 0 && route.points.length === 0) {
    return null;
  }

  const toggle = () => {
    setExpanded(value => {
      if (!value) {
        onExpand?.();
      }
      return !value;
    });
  };

  // The larger view is a dialog: the focus stays on its one control.
  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (expanded && event.key === 'Tab') {
      event.preventDefault();
      buttonRef.current?.focus();
    }
  };

  const isDrawn = (index: number) => !live && still.drawn.includes(route.segments[index]);
  const isShown = (point: ChartPoint) =>
    point.unreached === true || point === start || (!live && still.drawn.some(segment => segment.to === point));
  const ship = live ? start : still.ship;
  const showLabels = !live || expanded;

  const { width, height } = route;
  const inset = route.inset;
  const activeId = routeUpTo(route, upTo).ship?.id;
  const labels = layoutLabels(route, activeId);
  const insetShown = showLabels && inset !== null;
  // The inset's own point markers, in its own space.
  const insetPoints = inset === null ? [] : route.points.filter(point => inInsetArea(inset, point)).map(point => ({ point, at: toInset(inset, point) }));

  const chart = (
    <svg aria-hidden="true" viewBox={`0 0 ${width} ${height}`} className="block h-auto w-full" data-chart="svg">
      <defs>
        {/* Ink that is not quite steady: the coasts and the grid wobble a little, as if drawn by hand. */}
        <filter id={`${ids}-hand`} x="-2%" y="-2%" width="104%" height="104%">
          <feTurbulence type="fractalNoise" baseFrequency="0.045" numOctaves="2" seed="4" result="noise" />
          <feDisplacementMap in="SourceGraphic" in2="noise" scale="2.2" xChannelSelector="R" yChannelSelector="G" />
        </filter>
        <pattern id={`${ids}-hatch`} width="3" height="3" patternUnits="userSpaceOnUse" patternTransform="rotate(40)">
          <line x1="0" y1="0" x2="0" y2="3" stroke={INK} strokeWidth="0.45" strokeOpacity="0.5" />
        </pattern>
        <radialGradient id={`${ids}-edge`} cx="50%" cy="50%" r="75%">
          <stop offset="60%" stopColor={INK} stopOpacity="0" />
          <stop offset="100%" stopColor={INK} stopOpacity="0.38" />
        </radialGradient>
        {inset !== null && (
          <clipPath id={`${ids}-inset`}>
            <rect x={inset.box.x} y={inset.box.y} width={inset.box.w} height={inset.box.h} />
          </clipPath>
        )}
        {route.segments.map((segment, index) => (
          <mask key={index} id={`${maskId}-${index}`} maskUnits="userSpaceOnUse" x="-20" y="-20" width={width + 40} height={height + 40}>
            {/* Revealed from 1 (hidden) to 0 (drawn): the route draws itself. */}
            <path
              data-chart="reveal"
              data-index={index}
              d={segment.d}
              pathLength={1}
              stroke="white"
              strokeWidth="8"
              strokeDasharray="1 1"
              strokeDashoffset={isDrawn(index) ? 0 : 1}
              fill="none"
            />
          </mask>
        ))}
      </defs>

      {/* Aged paper underneath, with its edges browned. */}
      <rect width={width} height={height} fill="var(--color-paper)" />
      <image href={paperOld} width={width} height={height} preserveAspectRatio="xMidYMid slice" opacity="0.85" style={{ mixBlendMode: 'multiply' }} />
      <rect width={width} height={height} fill={`url(#${ids}-edge)`} />

      <g filter={`url(#${ids}-hand)`}>
        <g stroke={INK} strokeOpacity="0.2" strokeWidth="0.5">
          {route.grid.meridians.map(x => (
            <line key={`m${x}`} x1={x} x2={x} y1={0} y2={height} vectorEffect="non-scaling-stroke" />
          ))}
          {route.grid.parallels.map(y => (
            <line key={`p${y}`} x1={0} x2={width} y1={y} y2={y} vectorEffect="non-scaling-stroke" />
          ))}
        </g>
        {/* The land: brown ink, a light wash and fine hatching, its coast drawn heavier. */}
        <g id={`${ids}-land`}>
          {route.coast.map((d, index) => (
            <g key={index}>
              <path d={d} fill={INK} fillOpacity="0.14" stroke="none" />
              <path d={d} fill={`url(#${ids}-hatch)`} stroke="none" />
              <path d={d} fill="none" stroke={INK} strokeOpacity="0.9" strokeWidth="0.9" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
            </g>
          ))}
        </g>
      </g>
      <rect x="1.5" y="1.5" width={width - 3} height={height - 3} fill="none" stroke={INK} strokeOpacity="0.7" strokeWidth="0.8" vectorEffect="non-scaling-stroke" />

      <Compass x={route.compass.x} y={route.compass.y} r={route.compass.r} />

      {/* The route: a dotted ink line. The stretch she sailed alone is rust. */}
      <g id={`${ids}-route`}>
        {route.segments.map((segment, index) => (
          <path
            key={index}
            data-chart="segment"
            data-ghostly={segment.ghostly}
            d={segment.d}
            mask={`url(#${maskId}-${index})`}
            fill="none"
            stroke={segment.ghostly ? 'var(--color-rust)' : INK}
            strokeOpacity={0.95}
            strokeWidth={2.2}
            strokeDasharray="0.1 6"
            strokeLinecap="round"
            vectorEffect="non-scaling-stroke"
          />
        ))}
      </g>

      {route.unreached.map(point => (
        <circle
          key={point.id}
          data-chart="point"
          data-id={point.id}
          data-unreached="true"
          cx={point.x}
          cy={point.y}
          r={3.4}
          fill="none"
          stroke={INK}
          strokeOpacity="0.7"
          strokeWidth="1"
          strokeDasharray="1.5 2"
          vectorEffect="non-scaling-stroke"
        />
      ))}
      {route.points
        .filter(point => point.unreached !== true)
        .map(point => (
          <circle
            key={point.id}
            data-chart="point"
            data-id={point.id}
            cx={point.x}
            cy={point.y}
            r={2.8}
            fill={POINT_FILL[point.kind]}
            stroke={INK}
            strokeWidth="0.8"
            vectorEffect="non-scaling-stroke"
            style={{ opacity: isShown(point) ? 1 : 0 }}
          />
        ))}

      {showLabels && labels.main.map(label => <ChartLabel key={label.id} label={label} dim={label.id !== activeId} />)}

      {showLabels && route.key !== null && (
        <g data-chart="key">
          <rect x={route.key.box.x} y={route.key.box.y} width={route.key.box.w} height={route.key.box.h} fill="var(--color-paper)" fillOpacity="0.92" stroke={INK} strokeWidth="0.7" vectorEffect="non-scaling-stroke" />
          {route.key.rows.map(row => (
            <g key={row.kind} data-chart="key-row" data-kind={row.kind}>
              <circle
                cx={route.key!.box.x + 9}
                cy={row.y}
                r={row.kind === 'never-reached' ? 3.4 : 2.8}
                fill={POINT_FILL[row.kind]}
                stroke={INK}
                strokeWidth={row.kind === 'never-reached' ? 1 : 0.8}
                strokeDasharray={row.kind === 'never-reached' ? '1.5 2' : undefined}
                vectorEffect="non-scaling-stroke"
              />
              <text x={row.x} y={row.y} dominantBaseline="central" fill={INK} style={{ fontFamily: 'var(--font-hand)', fontWeight: 500, fontSize: KEY_TYPE }}>
                {row.text}
              </text>
            </g>
          ))}
        </g>
      )}

      {insetShown && (
        <g data-chart="inset">
          <rect x={inset.area.x} y={inset.area.y} width={inset.area.w} height={inset.area.h} fill="none" stroke={INK} strokeWidth="0.7" strokeDasharray="2 1.5" vectorEffect="non-scaling-stroke" />
          <line x1={inset.link.x1} y1={inset.link.y1} x2={inset.link.x2} y2={inset.link.y2} stroke={INK} strokeWidth="0.6" strokeOpacity="0.8" />
          <rect x={inset.box.x} y={inset.box.y} width={inset.box.w} height={inset.box.h} fill="var(--color-paper)" />
          <g clipPath={`url(#${ids}-inset)`}>
            <image href={paperOld} x={inset.box.x} y={inset.box.y} width={inset.box.w} height={inset.box.h} preserveAspectRatio="xMidYMid slice" opacity="0.85" style={{ mixBlendMode: 'multiply' }} />
            <g transform={`translate(${inset.box.x - inset.area.x * inset.scale} ${inset.box.y - inset.area.y * inset.scale}) scale(${inset.scale})`}>
              <use href={`#${ids}-land`} />
              <use href={`#${ids}-route`} />
            </g>
            {insetPoints.map(({ point, at }) => (
              <circle
                key={point.id}
                data-chart="inset-point"
                data-id={point.id}
                cx={at.x}
                cy={at.y}
                r={3}
                fill={POINT_FILL[point.kind]}
                stroke={INK}
                strokeWidth="0.8"
                vectorEffect="non-scaling-stroke"
                // The inset exists only while the chart is open, after the story's own tweens were set up: it follows the
                // chapter the story has reached instead.
                style={{ opacity: point === start || still.drawn.some(segment => segment.to === point) ? 1 : 0 }}
              />
            ))}
            {labels.inset.map(label => (
              <ChartLabel key={label.id} label={label} dim={label.id !== activeId} />
            ))}
          </g>
          <rect x={inset.box.x} y={inset.box.y} width={inset.box.w} height={inset.box.h} fill="none" stroke={INK} strokeWidth="1.1" vectorEffect="non-scaling-stroke" />
        </g>
      )}

      {ship !== undefined && (
        <g data-chart="ship" transform={`translate(${ship.x} ${ship.y})`}>
          {/* A small hull and sail, sitting on the point. */}
          <path d="M-4 0.5h8l-1.6 2.2h-4.8Z" fill={INK} />
          <path d="M0 0.2V-6l3.2 5.6Z" fill="var(--color-paper)" stroke={INK} strokeWidth="0.5" />
        </g>
      )}
    </svg>
  );

  const description = (
    <ul id={listId} className="sr-only">
      {route.points
        .filter(point => point.unreached !== true)
        .map(point => (
          <li key={point.id}>{point.label}</li>
        ))}
      {route.unreached.map(point => (
        <li key={point.id}>{point.label}</li>
      ))}
    </ul>
  );

  if (!live) {
    return (
      <figure data-chart="frame" data-variant="still" className="mt-8 w-full max-w-[26rem] overflow-hidden rounded-sm border border-chart-ink/70">
        {chart}
        <figcaption className="sr-only">Chart of the voyage</figcaption>
        {description}
      </figure>
    );
  }

  return (
    <>
      {expanded && (
        <div aria-hidden="true" data-chart="backdrop" onClick={() => setExpanded(false)} className="fixed inset-0 z-[44] bg-night/80" />
      )}
      <div
        data-chart="frame"
        data-variant="live"
        data-expanded={expanded}
        data-visible="false"
        role={expanded ? 'dialog' : undefined}
        aria-modal={expanded ? true : undefined}
        aria-label={expanded ? 'Chart of the voyage' : undefined}
        onKeyDown={handleKeyDown}
        className={
          expanded
            ? 'fixed top-1/2 left-1/2 z-[45] w-[min(92vw,47.5rem)] -translate-x-1/2 -translate-y-1/2'
            : 'fixed right-3 bottom-[max(1rem,env(safe-area-inset-bottom))] z-30 w-[110px] transition-[opacity,visibility] duration-300 ease-out data-[visible=false]:invisible data-[visible=false]:opacity-0 data-[hushed=true]:invisible data-[hushed=true]:opacity-0 sm:right-5 sm:bottom-6 sm:w-[160px]'
        }
      >
        <button
          ref={buttonRef}
          type="button"
          aria-label={expanded ? 'Close the chart' : 'Chart of the voyage'}
          aria-expanded={expanded}
          aria-describedby={listId}
          onClick={toggle}
          className="block w-full overflow-hidden rounded-sm border border-paper/30 shadow-lg shadow-black/50 transition-[scale] duration-150 ease-out focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brass active:scale-[0.97]"
        >
          {chart}
        </button>
        {description}
      </div>
    </>
  );
}
