// scripts/voice-import.mjs: `npm run voice:import`
// Splits the narration recordings in ~/histor-media/voice/<case>/ (HISTOR_MEDIA overrides the folder; never committed)
// into one small MP3 per step, in public/audio/voice/<case>/:
//   chN.wav      -> chN-1.mp3 ... chN-K.mp3, one per step (blank-line block) of "## Chapter N" in docs/content/<case>-story.md
//   titles.wav   -> title-1.mp3 ... one per chapter
//   question.wav -> question.mp3 (one clip)
// A file is cut at its long pauses (ffmpeg silencedetect). If the clip count differs from the step count, nothing is
// written for that file and the mismatch is reported: it never guesses. Each clip is trimmed of its silence, loudness
// matched, and encoded as mono MP3 at 64 kbps.
// Tuning: VOICE_NOISE (dB, default -40) and VOICE_PAUSE (seconds, default 0.8). Usage: node scripts/voice-import.mjs [case-id]
import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, unlinkSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join, resolve } from 'node:path';

const caseId = process.argv[2] ?? 'mary-celeste';
const root = resolve(import.meta.dirname, '..');
const source = join(process.env.HISTOR_MEDIA ?? join(homedir(), 'histor-media'), 'voice', caseId);
const target = join(root, 'public', 'audio', 'voice', caseId);
const noise = Number(process.env.VOICE_NOISE ?? -40);
const pause = Number(process.env.VOICE_PAUSE ?? 0.8);

/** Steps per chapter: the blank-line separated blocks under each "## Chapter N" heading. */
function stepsOf(markdown) {
  const chapters = [];
  let current = null;
  let inBlock = false;
  for (const line of markdown.split('\n')) {
    if (/^## Chapter \d+/.test(line)) {
      current = { steps: 0 };
      chapters.push(current);
      inBlock = false;
    } else if (/^## /.test(line) || /^---\s*$/.test(line)) {
      current = null;
    } else if (current !== null) {
      if (line.trim() === '') {
        inBlock = false;
      } else if (!inBlock) {
        inBlock = true;
        current.steps += 1;
      }
    }
  }
  return chapters.map(chapter => chapter.steps);
}

/** The speech segments of a file: [start, end] seconds between the pauses of at least `pause`. */
function segmentsOf(file) {
  const result = spawnSync('ffmpeg', ['-hide_banner', '-i', file, '-af', `silencedetect=noise=${noise}dB:d=${pause}`, '-f', 'null', '-'], { encoding: 'utf8' });
  const log = result.stderr;
  const total = Number(/Duration: (\d+):(\d+):(\d+\.\d+)/.exec(log)?.slice(1).reduce((sum, part, i) => sum + Number(part) * [3600, 60, 1][i], 0));
  const starts = [...log.matchAll(/silence_start: (-?[\d.]+)/g)].map(match => Math.max(0, Number(match[1])));
  const ends = [...log.matchAll(/silence_end: ([\d.]+)/g)].map(match => Number(match[1]));
  const segments = [];
  let from = 0;
  starts.forEach((start, index) => {
    if (start - from > 0.2) {
      segments.push([from, start]);
    }
    from = ends[index] ?? total;
  });
  if (total - from > 0.2) {
    segments.push([from, total]);
  }
  return segments;
}

function encode(file, [from, to], out) {
  const filter = 'silenceremove=start_periods=1:start_threshold=-45dB:stop_periods=1:stop_threshold=-45dB:stop_duration=0.3,loudnorm=I=-18:TP=-2,afade=t=in:d=0.02';
  execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-ss', String(from), '-to', String(to + 0.1), '-i', file, '-af', filter, '-ac', '1', '-ar', '44100', '-b:a', '64k', out]);
}

if (!existsSync(source)) {
  console.error(`No recordings at ${source}`);
  process.exit(1);
}
const story = readFileSync(join(root, 'docs', 'content', `${caseId}-story.md`), 'utf8');
const counts = stepsOf(story);
mkdirSync(target, { recursive: true });

const jobs = [
  ...counts.map((count, index) => ({ file: `ch${index + 1}.wav`, expected: count, prefix: `ch${index + 1}-`, name: n => `ch${index + 1}-${n}.mp3` })),
  { file: 'titles.wav', expected: counts.length, prefix: 'title-', name: n => `title-${n}.mp3` },
  { file: 'question.wav', expected: 1, prefix: 'question.', name: () => 'question.mp3' },
];

const problems = [];
let written = 0;
for (const job of jobs) {
  const path = join(source, job.file);
  if (!existsSync(path)) {
    problems.push(`${job.file}: missing`);
    continue;
  }
  const segments = job.file === 'question.wav' ? [[0, Number.MAX_SAFE_INTEGER / 1e9]] : segmentsOf(path);
  if (segments.length !== job.expected) {
    problems.push(`${job.file}: ${segments.length} clips found, ${job.expected} expected (noise ${noise} dB, pause ${pause}s). Nothing written for it.`);
    continue;
  }
  // The old clips of this file go first, so a changed count never leaves strays.
  for (const old of readdirSync(target)) {
    if (old.startsWith(job.prefix)) {
      unlinkSync(join(target, old));
    }
  }
  segments.forEach((segment, index) => {
    const out = join(target, job.name(index + 1));
    encode(path, segment, out);
    written += 1;
    console.log(`${job.name(index + 1)}  ${(statSync(out).size / 1024).toFixed(0)} KB  ${segment[1] < 1e6 ? `${(segment[1] - segment[0]).toFixed(1)}s` : ''}`);
  });
}
// The library the app reads (src/lib/voice-library.ts): only chapters whose clips are all there.
const present = readdirSync(target);
const library = { credit: 'Narration made for Histor.', title: [], steps: [], question: null };
try {
  library.credit = readFileSync(join(source, 'credits.txt'), 'utf8').split('\n')[0].trim() || library.credit;
} catch {
  // No credits.txt: the default line stands.
}
const web = name => `/audio/voice/${caseId}/${name}`;
counts.forEach((count, index) => {
  const names = Array.from({ length: count }, (_, k) => `ch${index + 1}-${k + 1}.mp3`);
  library.steps.push(names.every(name => present.includes(name)) ? names.map(web) : []);
  const title = `title-${index + 1}.mp3`;
  library.title.push(present.includes(title) ? web(title) : '');
});
library.question = present.includes('question.mp3') ? web('question.mp3') : null;
const libraryFile = join(root, 'src', 'lib', 'voice-library.ts');
const previous = existsSync(libraryFile) ? /export const VOICE_LIBRARY[^=]*= (\{[\s\S]*\});\n$/.exec(readFileSync(libraryFile, 'utf8')) : null;
const all = previous === null ? {} : JSON.parse(previous[1]);
all[caseId] = library;
writeFileSync(
  libraryFile,
  `// src/lib/voice-library.ts: written by \`npm run voice:import\`. Do not edit.\n// The narration clips of each case (public/audio/voice/<case-id>/): per chapter its title clip and one clip per step\n// ('' or [] where a recording did not match the story and was not imported).\nimport type { VoiceLibrary } from '@/types/voice';\n\nexport const VOICE_LIBRARY: Record<string, VoiceLibrary> = ${JSON.stringify(all, null, 2)};\n`
);
console.log(`\n${written} clips written to public/audio/voice/${caseId}/`);
if (problems.length > 0) {
  console.error(`\nMISMATCH, not guessed:\n  ${problems.join('\n  ')}`);
  process.exitCode = 1;
}
