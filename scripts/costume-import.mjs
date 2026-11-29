// scripts/costume-import.mjs
// `npm run costume:import`. Converts the costume textures (folder-old, coffee-stain, cork-board, desk-wood, face) from
// ~/histor-media/costume/ (outside the repo; HISTOR_MEDIA overrides the folder) into src/costume/textures/ as WebP
// (keeping transparency), at most `long` px on the long side and under 250 KB each (the quality, then the size,
// lowered until they fit). The originals are never committed. Prints each file's size before and after. Needs ffmpeg.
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
  { from: 'face.png', to: 'face.webp', long: 900 },
];
const MAX_BYTES = 250 * 1024;

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const fail = message => {
  console.error(`costume:import: ${message}`);
  process.exit(1);
};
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
process.exit(failed === 0 ? 0 : 1);
