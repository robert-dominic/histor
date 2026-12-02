// scripts/costume-import.mjs
// `npm run costume:import`. Converts the costume pictures in ~/histor-media/costume/ (outside the repo; HISTOR_MEDIA
// overrides the folder):
//   - the textures (folder-old, coffee-stain, cork-board, desk-wood) into src/costume/textures/ as WebP (keeping
//     transparency), at most `long` px on the long side and under 250 KB each (the quality, then the size, lowered
//     until they fit);
//   - the ghost's two pictures into public/ghost/ as small WebP files, always in grey (src/lib/ghost-images.ts says
//     how): from ghost-sheet.png, its head and shoulders fading away below (sheet-peek, for peeking in at the edges)
//     and the whole sheet (sheet-full, for the jump scare's swarm), both keeping their transparency; from
//     ghost-face.jpg, the face, close, in a cold grey fading into black (face-flash, the jump scare's flash). The sheet
//     is first checked to be the picture its eye holes were measured on; each file is then read back and checked for
//     its size and its grey.
// The originals are never committed; their credits are in credits.txt there, and on /credits. Prints each file's size
// before and after. Needs ffmpeg, and Node 22.18 or newer (or 23.6): the ghost's helpers are TypeScript, which Node runs
// with its types stripped.
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, statSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const PICTURES = [
  { from: 'folder-old.jpg', to: 'folder-old.webp', long: 1200 },
  { from: 'coffee-stain.jpg', to: 'coffee-stain.webp', long: 700 },
  { from: 'cork-board.jpg', to: 'cork-board.webp', long: 1400 },
  { from: 'desk-wood.jpg', to: 'desk-wood.webp', long: 1400 },
];
const MAX_BYTES = 250 * 1024;

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const fail = message => {
  console.error(`costume:import: ${message}`);
  process.exit(1);
};
const [major, minor] = process.versions.node.split('.').map(Number);
if (major < 22 || (major === 22 && minor < 18) || (major === 23 && minor < 6)) {
  fail(`this needs Node 22.18 or newer (this is Node ${process.versions.node}).`);
}
const { GHOST_IMPORTS, GHOST_SHEET, HOLE_DARKER_THAN, colourIsRight, ghostFfmpegArgs, luma, pictureColour } = await import('../src/lib/ghost-images.ts');

if (spawnSync('ffmpeg', ['-version'], { stdio: 'ignore' }).status !== 0) {
  fail('ffmpeg is not installed, so nothing was converted.');
}
const from = join(process.env.HISTOR_MEDIA ?? join(homedir(), 'histor-media'), 'costume');
if (!existsSync(from)) {
  fail(`there is no folder ${from}.`);
}
const to = join(root, 'src', 'costume', 'textures');
mkdirSync(to, { recursive: true });
const kb = bytes => `${Math.round(bytes / 1024)} KB`;

let failed = 0;
for (const { from: name, to: out, long } of PICTURES) {
  const source = join(from, name);
  const target = join(to, out);
  if (!existsSync(source)) {
    console.warn(`  ${name}: missing`);
    failed += 1;
    continue;
  }
  let quality = 80;
  let side = long;
  for (;;) {
    const scale = `scale='if(gt(iw,ih),min(${side},iw),-2)':'if(gt(iw,ih),-2,min(${side},ih))':flags=lanczos`;
    const run = spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', source, '-vf', scale, '-c:v', 'libwebp', '-quality', String(quality), '-compression_level', '6', target]);
    if (run.status !== 0) {
      console.warn(`  ${name}: ffmpeg failed\n${run.stderr}`);
      failed += 1;
      break;
    }
    const size = statSync(target).size;
    if (size <= MAX_BYTES || side <= 400) {
      console.log(`  ${name}: ${kb(statSync(source).size)} -> ${out} ${kb(size)} (quality ${quality}, at most ${side}px)`);
      break;
    }
    if (quality > 55) {
      quality -= 8;
    } else {
      side -= 200;
    }
  }
}

// ---- The ghost's pictures.

/** A picture's pixels, decoded by ffmpeg (after `filters`, if any) as RGBA bytes; null when ffmpeg fails. */
function pixels(file, filters) {
  const args = ['-v', 'error', '-i', file, ...(filters === undefined ? [] : ['-vf', filters]), '-f', 'rawvideo', '-pix_fmt', 'rgba', '-'];
  const run = spawnSync('ffmpeg', args, { maxBuffer: 64 * 1024 * 1024 });
  return run.status === 0 ? run.stdout : null;
}

/** The sheet's eye holes were measured on one picture: its size, and a dark hole under each measured centre. */
function sheetIsTheMeasuredOne(file) {
  const probe = spawnSync('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height', '-of', 'csv=p=0', file], { encoding: 'utf8' });
  if (probe.stdout.trim() !== `${GHOST_SHEET.source.width},${GHOST_SHEET.source.height}`) {
    return false;
  }
  return GHOST_SHEET.holes.every(hole => {
    const pixel = pixels(file, `crop=1:1:${Math.round(hole.x)}:${Math.round(hole.y)}`);
    return pixel !== null && pixel.length === 4 && pixel[3] > 200 && luma(pixel[0], pixel[1], pixel[2]) < HOLE_DARKER_THAN;
  });
}

mkdirSync(join(root, 'public', 'ghost'), { recursive: true });
for (const item of GHOST_IMPORTS) {
  const source = join(from, item.from.file);
  const target = join(root, 'public', item.picture.src);
  const out = item.picture.src.slice(1);
  if (!existsSync(source)) {
    console.warn(`  ${item.from.file}: missing, so no ${out}`);
    failed += 1;
    continue;
  }
  if (item.from === GHOST_SHEET.source && !sheetIsTheMeasuredOne(source)) {
    console.warn(`  ${item.from.file}: not the picture its eye holes were measured on. Measure them again (GHOST_SHEET.holes in src/lib/ghost-images.ts).`);
    failed += 1;
    continue;
  }
  let quality = 80;
  let made = false;
  for (;;) {
    const run = spawnSync('ffmpeg', ghostFfmpegArgs(source, target, item, quality));
    if (run.status !== 0) {
      console.warn(`  ${item.from.file}: ffmpeg failed on ${out}\n${run.stderr}`);
      break;
    }
    if (statSync(target).size <= item.picture.maxBytes || quality <= 50) {
      made = true;
      break;
    }
    quality -= 6;
  }
  if (!made) {
    failed += 1;
    continue;
  }
  // Read it back: the size it should be, small enough, and grey (the face a cold grey), never its own colours.
  const size = statSync(target).size;
  const back = pixels(target);
  const { width, height, maxBytes } = item.picture;
  const colour = back === null ? null : pictureColour(back);
  const problems = [
    back === null || back.length !== width * height * 4 ? `not ${width} by ${height}` : null,
    size > maxBytes ? `over ${kb(maxBytes)}` : null,
    colour === null || !colourIsRight(colour, item.colour) ? `not ${item.colour === 'grey' ? 'grey' : 'a cold grey'}` : null,
  ].filter(problem => problem !== null);
  if (problems.length > 0) {
    console.warn(`  ${out}: ${problems.join(', ')}`);
    failed += 1;
    continue;
  }
  console.log(`  ${item.from.file}: ${kb(statSync(source).size)} -> ${out} ${kb(size)} (quality ${quality}, ${width} by ${height}, ${item.colour === 'grey' ? 'grey' : 'cold grey'})`);
}
process.exit(failed === 0 ? 0 : 1);
