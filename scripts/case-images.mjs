// scripts/case-images.mjs: `node scripts/case-images.mjs <case>`
// Imports a case's pictures from ~/histor-media/cases/<case>/images/ (HISTOR_MEDIA overrides; the originals and their
// credits.txt never enter the repo) into src/cases/<case>/assets/images/ as small WebP files, the way the first case's
// were made: a story picture at most 1600px wide, with sized copies for `srcset` (<name>-828.webp and
// <name>-<width>.webp, src/lib/image-sources.ts); a portrait at most 700px on its long side. Never enlarged. Quality 78,
// lowered step by step while a file is over 300 KB, then
// (a story picture) narrower by steps, never below 1000px. Needs ffmpeg. The list below says which original becomes which file.
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, statSync } from 'node:fs';
import { homedir } from 'node:os';
import { join, resolve } from 'node:path';

/** Per case: [original file name (no extension), target name, kind]. */
const LISTS = {
  'jack-the-ripper': [
    ['dorset-street-1902', 's-dorset-street', 'story'],
    ['booth-map-whitechapel', 's-booth-map', 'story'],
    ['street-life-1877', 's-street-life', 'story'],
    ['iln-vigilance-1888', 's-vigilance', 'story'],
    ['dear-boss-1', 's-dear-boss', 'story'],
    ['from-hell-letter', 's-from-hell', 'story'],
    ['goulston-street-writing', 's-goulston-writing', 'story'],
    ['macnaghten-memo', 's-macnaghten-memo', 'story'],
    ['warren', 'ref-warren', 'portrait'],
    ['macnaghten', 'ref-macnaghten', 'portrait'],
    ['druitt', 'ref-druitt', 'portrait'],
    ['sickert-1884', 'ref-sickert', 'portrait'],
  ],
};

const caseId = process.argv[2];
const list = LISTS[caseId];
if (list === undefined) {
  console.error(`case-images: no list for "${caseId}" (known: ${Object.keys(LISTS).join(', ')})`);
  process.exit(1);
}
const root = resolve(import.meta.dirname, '..');
const from = join(process.env.HISTOR_MEDIA ?? join(homedir(), 'histor-media'), 'cases', caseId, 'images');
const to = join(root, 'src', 'cases', caseId, 'assets', 'images');
mkdirSync(to, { recursive: true });
const MAX_BYTES = 300 * 1024;

const size = file => {
  const out = spawnSync('ffprobe', ['-v', 'error', '-select_streams', 'v', '-show_entries', 'stream=width,height', '-of', 'csv=p=0', file], { encoding: 'utf8' }).stdout.trim();
  const [width, height] = out.split(',').map(Number);
  return { width, height };
};

function encode(source, target, filter) {
  for (const quality of [78, 70, 62, 55]) {
    const result = spawnSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-i', source, '-vf', `${filter},format=yuv420p`, '-c:v', 'libwebp', '-quality', String(quality), '-frames:v', '1', target]);
    if (result.status !== 0) {
      throw new Error(`${target}: ${result.stderr}`);
    }
    if (statSync(target).size <= MAX_BYTES) {
      return;
    }
  }
}

let missing = 0;
for (const [original, name, kind] of list) {
  const source = readdirSync(from).map(file => join(from, file)).find(file => file.replace(/^.*\//, '').replace(/\.[^.]+$/, '') === original);
  if (source === undefined || !existsSync(source)) {
    console.warn(`  ${original}: missing in ${from}`);
    missing += 1;
    continue;
  }
  const { width, height } = size(source);
  const made = [];
  if (kind === 'portrait') {
    const long = Math.min(700, Math.max(width, height));
    encode(source, join(to, `${name}.webp`), width >= height ? `scale=${long}:-2` : `scale=-2:${long}`);
    made.push(`${name}.webp`);
  } else {
    // Too heavy even at the lowest quality (a fine engraving's grain): narrower, by steps, never below 1000px.
    let main = Math.min(1600, width);
    encode(source, join(to, `${name}.webp`), `scale=${main}:-2`);
    while (statSync(join(to, `${name}.webp`)).size > MAX_BYTES && main > 1000) {
      main = Math.max(1000, Math.round(main * 0.85));
      encode(source, join(to, `${name}.webp`), `scale=${main}:-2`);
    }
    made.push(`${name}.webp`);
    for (const w of [828, main]) {
      if (w <= width && !(w === 828 && main <= 828)) {
        encode(source, join(to, `${name}-${w}.webp`), `scale=${w}:-2`);
        made.push(`${name}-${w}.webp`);
      }
    }
  }
  console.log(`  ${original} → ${made.map(file => `${file} (${Math.round(statSync(join(to, file)).size / 1024)} KB)`).join(', ')}`);
}
if (missing > 0) {
  process.exitCode = 1;
}
