// scripts/music-import.mjs
// `npm run music:import`. Converts the music folders into the one app playlist:
//   ~/histor-media/music/landing/  →  public/audio/music/landing/
//   ~/histor-media/music/story/<folder>/  →  public/audio/music/story/<folder>/
// (outside the repo; HISTOR_MEDIA overrides the folder). Each file becomes MP3, 128 kbps, with silence trimmed at both
// ends and loudness matched. The credits come from a credits.txt in each source folder (`file | credit`, or
// `file | title | credit`) and are written, with every track of every folder, to src/lib/music-library.ts: one list,
// which the app's music (src/lib/sound/app-music.ts) and the /credits page read. No case has music of its own. A missing
// or empty folder adds nothing. Needs ffmpeg; installs nothing.
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const fail = message => {
  console.error(`music:import: ${message}`);
  process.exit(1);
};

// The helpers are TypeScript (src/lib/music-import.ts, shared with the tests): Node runs them with their types
// stripped, which needs Node 22.18 or newer (or 23.6).
const [major, minor] = process.versions.node.split('.').map(Number);
if (major < 22 || (major === 22 && minor < 18) || (major === 23 && minor < 6)) {
  fail(`this needs Node 22.18 or newer (this is Node ${process.versions.node}).`);
}
const { MUSIC_IMPORT, creditFor, ffmpegArgs, formatSize, isAudioFile, libraryModule, librarySrc, parseCreditsFile, trackFileName, trackTitle } =
  await import('../src/lib/music-import.ts');

const ffmpeg = spawnSync('ffmpeg', ['-version'], { stdio: 'ignore' });
if (ffmpeg.error !== undefined || ffmpeg.status !== 0) {
  fail('ffmpeg is not installed, so nothing was converted. Install ffmpeg (e.g. `sudo apt install ffmpeg`), then run this again.');
}

const media = process.env.HISTOR_MEDIA ?? join(homedir(), 'histor-media');
const library = [];
let failed = 0;

/** Converts every audio file of `from` into `to`; returns the tracks, each with its credit. */
function convert(label, from, to, place, folder) {
  // The folder is rebuilt each time, so it holds exactly the playlist.
  rmSync(to, { recursive: true, force: true });
  mkdirSync(to, { recursive: true });
  const tracks = [];
  const creditsPath = join(from, 'credits.txt');
  const credits = existsSync(creditsPath) ? parseCreditsFile(readFileSync(creditsPath, 'utf8')) : new Map();
  if (!existsSync(creditsPath)) {
    console.log(`${label}: no credits.txt in ${from}: every track is credited "${MUSIC_IMPORT.defaultCredit}" until you add one.`);
  }
  const files = readdirSync(from).filter(isAudioFile).sort();
  if (files.length === 0) {
    console.log(`${label}: no audio files in ${from}: an empty playlist.`);
  }
  const used = new Set();
  for (const file of files) {
    let name = trackFileName(file);
    for (let n = 2; used.has(name); n += 1) {
      name = trackFileName(file).replace(/\.mp3$/, `-${n}.mp3`);
    }
    used.add(name);
    const input = join(from, file);
    const output = join(to, name);
    const result = spawnSync('ffmpeg', ffmpegArgs(input, output), { encoding: 'utf8' });
    if (result.status !== 0) {
      failed += 1;
      console.error(`${label}/${file}: ffmpeg failed. ${(result.stderr ?? '').trim()}`);
      continue;
    }
    const entry = creditFor(credits, file);
    tracks.push({ src: librarySrc(place, name, folder), title: entry?.title ?? trackTitle(file), credit: entry?.credit ?? MUSIC_IMPORT.defaultCredit });
    console.log(`${label}/${file} → ${name}: ${formatSize(statSync(input).size)} → ${formatSize(statSync(output).size)}`);
  }
  return tracks;
}

// The landing folder.
const landingFrom = join(media, 'music', 'landing');
if (existsSync(landingFrom)) {
  library.push(...convert('landing', landingFrom, join(root, 'public', 'audio', 'music', 'landing'), 'landing'));
} else {
  rmSync(join(root, 'public', 'audio', 'music', 'landing'), { recursive: true, force: true });
  mkdirSync(join(root, 'public', 'audio', 'music', 'landing'), { recursive: true });
  console.log(`landing: no folder ${landingFrom}: nothing added.`);
}

// The story folders, histor-media/music/story/<folder>/, each with its own credits.txt: they join the same playlist.
const storyFrom = join(media, 'music', 'story');
const storyTo = join(root, 'public', 'audio', 'music', 'story');
rmSync(storyTo, { recursive: true, force: true });
mkdirSync(storyTo, { recursive: true });
const caseFolders = existsSync(storyFrom) ? readdirSync(storyFrom).filter(name => statSync(join(storyFrom, name)).isDirectory()).sort() : [];
if (caseFolders.length === 0) {
  console.log(`story: no folders in ${storyFrom}: nothing added.`);
}
for (const folder of caseFolders) {
  library.push(...convert(`story/${folder}`, join(storyFrom, folder), join(storyTo, folder), 'story', folder));
}

writeFileSync(join(root, 'src', 'lib', 'music-library.ts'), libraryModule(library));
console.log(
  `\nWrote src/lib/music-library.ts: ${library.length} tracks in the app playlist.` + (failed > 0 ? ` ${failed} file(s) failed.` : '')
);
