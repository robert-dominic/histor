// src/lib/ghost-images.ts
// The ghost's two pictures, both from Pixabay (credited on /credits): the ghost in a tattered sheet, and the face that
// flashes in the jump scare. What `npm run costume:import` (scripts/costume-import.mjs) makes of each (the crop, the
// grey, the size), where the app loads each from (public/ghost/), and where the sheet's two eye holes are, measured on
// the picture itself. Both are only ever shown in grey: the sheet's brown stains then read as old dirt, never as blood,
// and the face's blue mist becomes a cold grey. No Node or browser APIs here, so the script and the app share it (Node
// runs this file with its types stripped: keep it erasable).

/** A box in a picture, in its pixels. */
export interface PixelBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** One picture as the app loads it. */
export interface GhostPicture {
  /** Its address (the file is public/ + this). */
  src: string;
  /** The part of the original it shows, in the original's pixels. */
  crop: PixelBox;
  /** Its size as made (px): the crop's proportions exactly, so nothing is stretched. */
  width: number;
  height: number;
  /** The most it may weigh (bytes). */
  maxBytes: number;
}

/** One eye hole: its centre, its semi-axes and its tilt (degrees, clockwise on the screen), in the original's pixels. */
export interface SheetHole {
  x: number;
  y: number;
  rx: number;
  ry: number;
  tilt: number;
}

/** The holes were measured on their dark pixels: opaque, with a luminance under this (of 255). */
export const HOLE_DARKER_THAN = 120;

/** Luminance (Rec. 709) of one pixel, 0 to 255. */
export function luma(r: number, g: number, b: number): number {
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** The ghost in a tattered sheet (by Wolfgang Eckert, Pixabay image 4528350): the face of every peek and the swarm. */
export const GHOST_SHEET = {
  /** The original, outside the repo in ~/histor-media/costume/. */
  source: { file: 'ghost-sheet.png', width: 1318, height: 3200 },
  /**
   * The two eye holes, measured on the original: each hole's dark, opaque pixels (luminance under HOLE_DARKER_THAN)
   * give its centre (their centroid) and the ellipse with the same spread (its semi-axes and tilt). Measured again at
   * thresholds from 100 to 160, no centre moves by more than half a pixel. The left one (as seen) stands upright; the
   * right one is a little taller and leans to the left at the top. The points of light rest at the centres.
   */
  holes: [
    { x: 580.1, y: 357.5, rx: 28.6, ry: 38.3, tilt: -0.2 },
    { x: 676.3, y: 364.1, rx: 28.5, ry: 39.2, tilt: -7.6 },
  ],
  /** For peeking in at the edges: the head and shoulders, fading away below (2 by 3, as the peek's box). */
  peek: { src: '/ghost/sheet-peek.webp', crop: { x: 390, y: 96, width: 500, height: 750 }, width: 240, height: 360, maxBytes: 40 * 1024 },
  /** For the jump scare's swarm: the whole sheet, the ragged hem and all. */
  full: { src: '/ghost/sheet-full.webp', crop: { x: 125, y: 98, width: 1080, height: 3060 }, width: 216, height: 612, maxBytes: 60 * 1024 },
} as const satisfies {
  source: { file: string; width: number; height: number };
  holes: readonly SheetHole[];
  peek: GhostPicture;
  full: GhostPicture;
};

export type SheetVersion = 'peek' | 'full';

/** The ghostly face in mist (by Pete Linforth, Pixabay image 2581018): the jump scare's flash, and nowhere else. */
export const SCARE_FACE = {
  source: { file: 'ghost-face.jpg', width: 3692, height: 3272 },
  /** The face, close: the eyes to the chin, fading into black at the edges (the jump scare's screen is black). */
  flash: { src: '/ghost/face-flash.webp', crop: { x: 540, y: 840, width: 1500, height: 1500 }, width: 1400, height: 1400, maxBytes: 120 * 1024 },
} as const satisfies { source: { file: string; width: number; height: number }; flash: GhostPicture };

/** What the import makes: each file, from which original, and the colour it must come out in. */
export const GHOST_IMPORTS = [
  { name: 'sheet-peek', from: GHOST_SHEET.source, picture: GHOST_SHEET.peek, colour: 'grey', alpha: true },
  { name: 'sheet-full', from: GHOST_SHEET.source, picture: GHOST_SHEET.full, colour: 'grey', alpha: true },
  { name: 'face-flash', from: SCARE_FACE.source, picture: SCARE_FACE.flash, colour: 'cold', alpha: false },
] as const;

export type GhostImport = (typeof GHOST_IMPORTS)[number];

// ---- The conversion (ffmpeg filters; every one of them is in ffmpeg's LGPL build).

/** Every colour to its grey (Rec. 709 luma): the pictures are never shown in their own colours. Alpha is kept. */
export const GREY = 'colorchannelmixer=rr=0.2126:rg=0.7152:rb=0.0722:gr=0.2126:gg=0.7152:gb=0.0722:br=0.2126:bg=0.7152:bb=0.0722';
/** The sheet's white brought down to an aged grey, never pure white (255 becomes 219). */
const AGED = 'colorlevels=romax=0.86:gomax=0.86:bomax=0.86';
/** The face lifted a little out of its dark (a gamma), so it reads at once in its short flash. */
const LIFT = 'lutrgb=r=gammaval(0.77):g=gammaval(0.77):b=gammaval(0.77)';
/** ...and turned a cold grey: a touch less red and green than blue. */
export const COLD = 'colorchannelmixer=rr=0.92:gg=0.96:bb=1';

/** A smooth step (0 to 1) of `ramp`, kept in the expression's slot `slot`. */
const smoothstep = (slot: number, ramp: string) => `st(${slot},clip(${ramp},0,1));st(${slot},ld(${slot})*ld(${slot})*(3-2*ld(${slot})))`;

/**
 * The peek's fade, on its alpha: solid down to 64% of its height, then gone by its foot; and from half way down, where
 * the shoulders reach the sides of the crop, the sides fade too (over the outer 12% of the width), so no cut shows.
 */
const PEEK_ALPHA = [
  smoothstep(0, '(H-Y)/(0.36*H)'),
  smoothstep(1, 'min(X,W-1-X)/(0.12*W)'),
  'st(2,clip((Y-0.5*H)/(0.2*H),0,1))',
  'ld(0)*(1-ld(2)*(1-ld(1)))',
].join(';');
const PEEK_FADE = `format=gbrap,geq=r='r(X,Y)':g='g(X,Y)':b='b(X,Y)':a='alpha(X,Y)*(${PEEK_ALPHA})'`;

/** The face's edges fade into black: whole inside 55% of the way to an edge, black from the edge out. */
const VIGNETTE_AT = smoothstep(0, '(1-hypot((X-W/2)/(W/2),(Y-H/2)/(H/2)))/0.45');
const VIGNETTE = `format=gbrp,geq=r='${VIGNETTE_AT};r(X,Y)*ld(0)':g='${VIGNETTE_AT};g(X,Y)*ld(0)':b='${VIGNETTE_AT};b(X,Y)*ld(0)'`;

/** The ffmpeg filter chain that makes one picture: the crop, its grey, its fade, its size. */
export function ghostFilters(item: GhostImport): string {
  const { crop, width, height } = item.picture;
  const cut = `crop=${crop.width}:${crop.height}:${crop.x}:${crop.y}`;
  const size = `scale=${width}:${height}:flags=lanczos`;
  const steps =
    item.name === 'sheet-peek'
      ? ['format=rgba', GREY, AGED, PEEK_FADE]
      : item.name === 'sheet-full'
        ? ['format=rgba', GREY, AGED]
        : ['format=rgb24', GREY, LIFT, COLD, VIGNETTE];
  // libwebp converts BGRA to its own colours itself, which keeps the see-through parts at an alpha of exactly 0.
  return [cut, ...steps, size, item.alpha ? 'format=bgra' : 'format=yuv420p'].join(',');
}

/** The whole ffmpeg command for one picture, as a lossy WebP at `quality`. */
export function ghostFfmpegArgs(input: string, output: string, item: GhostImport, quality: number): string[] {
  return ['-y', '-loglevel', 'error', '-i', input, '-vf', ghostFilters(item), '-frames:v', '1', '-c:v', 'libwebp', '-quality', String(quality), '-compression_level', '6', output];
}

/** The colour of a picture's visible pixels (RGBA bytes): the widest gap between two channels, how many lean warm. */
export interface PictureColour {
  visible: number;
  spread: number;
  warm: number;
  mean: [number, number, number];
}

/** Measures `rgba` (4 bytes a pixel). See-through and black pixels have no colour to see, so they are skipped. */
export function pictureColour(rgba: Uint8Array): PictureColour {
  let visible = 0;
  let spread = 0;
  let warm = 0;
  const sum = [0, 0, 0];
  for (let at = 0; at + 3 < rgba.length; at += 4) {
    const r = rgba[at];
    const g = rgba[at + 1];
    const b = rgba[at + 2];
    if (rgba[at + 3] <= 16 || Math.max(r, g, b) <= 24) {
      continue;
    }
    visible += 1;
    spread = Math.max(spread, Math.max(r, g, b) - Math.min(r, g, b));
    // Redder than blue by more than the encoder's own wobble.
    if (r > b + 4) {
      warm += 1;
    }
    sum[0] += r;
    sum[1] += g;
    sum[2] += b;
  }
  const mean = sum.map(total => (visible === 0 ? 0 : total / visible)) as [number, number, number];
  return { visible, spread, warm, mean };
}

/** Grey: no two channels of any pixel more than 3 apart. Cold grey: no pixel leaning warm, and bluer than red overall. */
export function colourIsRight(colour: PictureColour, kind: 'grey' | 'cold'): boolean {
  if (colour.visible === 0) {
    return false;
  }
  return kind === 'grey' ? colour.spread <= 3 : colour.warm === 0 && colour.mean[2] > colour.mean[0] + 3;
}
