// scripts/voice-import.mjs: `npm run voice:import`
// Splits the narration recordings in ~/histor-media/voice/<case>/ (HISTOR_MEDIA overrides the folder; never committed)
// into one small MP3 per step, in public/audio/voice/<case>/:
//   chN.wav      -> chN-1.mp3 ... chN-K.mp3, one per step (blank-line block) of "## Chapter N" in docs/content/<case>-story.md
//   titles.wav   -> title-1.mp3 ... one per chapter
//   hook.wav     -> hook-1.mp3 ... one per line of the "## Hook" section (the dateline is not read)
//   question.wav -> question.mp3 (one clip)
// A file is cut at its long pauses (ffmpeg silencedetect). If the pauses are not clearly longer than the rest, nothing is
// written for that file and it is reported: it never guesses. Each clip is trimmed of its silence, loudness
// matched, and encoded as mono MP3 at 64 kbps.
// Tuning: VOICE_NOISE (dB, default -40) and VOICE_PAUSE (shortest silence counted, seconds, default 0.3). Usage: node scripts/voice-import.mjs [case-id]
import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, unlinkSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join, resolve } from 'node:path';

const caseId = process.argv[2] ?? 'mary-celeste';
const root = resolve(import.meta.dirname, '..');
const source = join(process.env.HISTOR_MEDIA ?? join(homedir(), 'histor-media'), 'voice', caseId);
const target = join(root, 'public', 'audio', 'voice', caseId);
const noise = Number(process.env.VOICE_NOISE ?? -40);
const pause = Number(process.env.VOICE_PAUSE ?? 0.3);
/** The chosen pauses must beat the longest one left over by at least this, in seconds. */
const MARGIN = 0.4;

/** The hook's lines: the plain lines under "## Hook" (the italic dateline is not one). */
function hookLinesOf(markdown) {
  const section = /^## Hook[^\n]*\n([\s\S]*?)(?=^---\s*$|^## )/m.exec(markdown)?.[1] ?? '';
  return section.split('\n').filter(line => line.trim() !== '' && !/^\*.*\*$/.test(line.trim())).length;
}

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

/** Every silence of a file: { start, end } in seconds (ffmpeg silencedetect, a low bar so no pause is missed). */
function silencesOf(file) {
  const log = spawnSync('ffmpeg', ['-hide_banner', '-i', file, '-af', `silencedetect=noise=${noise}dB:d=${pause}`, '-f', 'null', '-'], { encoding: 'utf8' }).stderr;
  const total = Number(/Duration: (\d+):(\d+):(\d+\.\d+)/.exec(log)?.slice(1).reduce((sum, part, i) => sum + Number(part) * [3600, 60, 1][i], 0));
  const starts = [...log.matchAll(/silence_start: (-?[\d.]+)/g)].map(match => Math.max(0, Number(match[1])));
  const ends = [...log.matchAll(/silence_end: ([\d.]+)/g)].map(match => Number(match[1]));
  const silences = starts.map((start, index) => ({ start, end: ends[index] ?? total }));
  return { total, silences };
}

/**
 * Cuts a file into `count` clips at its `count - 1` longest pauses, in the middle of each. Returns the clips, the
 * length of each pause chosen, and the longest pause not chosen. Fewer pauses than needed: no clips.
 */
function splitAtLongest(file, count) {
  const { total, silences } = silencesOf(file);
  const ranked = silences.map(silence => ({ ...silence, length: silence.end - silence.start })).sort((a, b) => b.length - a.length);
  const chosen = ranked.slice(0, count - 1).sort((a, b) => a.start - b.start);
  const unchosen = ranked.slice(count - 1)[0]?.length ?? 0;
  if (chosen.length < count - 1) {
    return { segments: [], chosen: chosen.map(c => c.length), unchosen };
  }
  const cuts = [0, ...chosen.map(c => (c.start + c.end) / 2), total];
  const segments = cuts.slice(0, -1).map((from, i) => [from, cuts[i + 1]]);
  return { segments, chosen: chosen.map(c => c.length), unchosen };
}

// The cut is an atrim inside the filter chain: seeking these WAVs (-ss) lands on silence past about 10s.
function encode(file, [from, to], out) {
  const filter = `atrim=start=${from}:end=${to + 0.1},asetpts=PTS-STARTPTS,silenceremove=start_periods=1:start_threshold=-45dB:stop_periods=1:stop_threshold=-45dB:stop_duration=0.3,loudnorm=I=-18:TP=-2,afade=t=in:d=0.02`;
  execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-i', file, '-af', filter, '-ac', '1', '-ar', '44100', '-b:a', '64k', out]);
}

if (!existsSync(source)) {
  console.error(`No recordings at ${source}`);
  process.exit(1);
}
const story = readFileSync(join(root, 'docs', 'content', `${caseId}-story.md`), 'utf8');
const counts = stepsOf(story);
const hookCount = hookLinesOf(story);
mkdirSync(target, { recursive: true });

const jobs = [
  ...counts.map((count, index) => ({ file: `ch${index + 1}.wav`, expected: count, prefix: `ch${index + 1}-`, name: n => `ch${index + 1}-${n}.mp3` })),
  { file: 'titles.wav', expected: counts.length, prefix: 'title-', name: n => `title-${n}.mp3` },
  ...(hookCount > 0 ? [{ file: 'hook.wav', expected: hookCount, prefix: 'hook-', name: n => `hook-${n}.mp3` }] : []),
  { file: 'question.wav', expected: 1, prefix: 'question.', name: () => 'question.mp3' },
];

const problems = [];
const report = [];
let written = 0;
for (const job of jobs) {
  const path = join(source, job.file);
  if (!existsSync(path)) {
    problems.push(`${job.file}: missing`);
    continue;
  }
  let segments = [[0, 9999]];
  if (job.file !== 'question.wav') {
    const split = splitAtLongest(path, job.expected);
    const shortest = Math.min(...split.chosen);
    const f = list => list.map(n => n.toFixed(2)).join(' ');
    report.push(`${job.file.padEnd(12)} N=${job.expected}  chosen: ${f(split.chosen)}  longest unchosen: ${split.unchosen.toFixed(2)}  gap: ${(shortest - split.unchosen).toFixed(2)}`);
    if (split.segments.length !== job.expected || (job.expected > 1 && shortest - split.unchosen < MARGIN)) {
      problems.push(`${job.file}: the chosen pauses are not clearly longer than the rest (needs ${MARGIN}s). Not imported: re-record this one.`);
      continue;
    }
    segments = split.segments;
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
const library = { credit: 'Narration generated with Gemini 3.8 Flash TTS in Google AI Studio (voice: Riko).', title: [], steps: [], hook: [], question: null };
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
const hookNames = Array.from({ length: hookCount }, (_, k) => `hook-${k + 1}.mp3`);
library.hook = hookCount > 0 && hookNames.every(name => present.includes(name)) ? hookNames.map(web) : [];
library.question = present.includes('question.mp3') ? web('question.mp3') : null;
const libraryFile = join(root, 'src', 'lib', 'voice-library.ts');
const previous = existsSync(libraryFile) ? /export const VOICE_LIBRARY[^=]*= (\{[\s\S]*\});\n$/.exec(readFileSync(libraryFile, 'utf8')) : null;
const all = previous === null ? {} : JSON.parse(previous[1]);
all[caseId] = library;
writeFileSync(
  libraryFile,
  `// src/lib/voice-library.ts: written by \`npm run voice:import\`. Do not edit.\n// The narration clips of each case (public/audio/voice/<case-id>/): per chapter its title clip and one clip per step\n// ('' or [] where a recording did not match the story and was not imported).\nimport type { VoiceLibrary } from '@/types/voice';\n\nexport const VOICE_LIBRARY: Record<string, VoiceLibrary> = ${JSON.stringify(all, null, 2)};\n`
);
console.log(`\n${report.join('\n')}`);
console.log(`\n${written} clips written to public/audio/voice/${caseId}/`);
if (problems.length > 0) {
  console.error(`\nMISMATCH, not guessed:\n  ${problems.join('\n  ')}`);
  process.exitCode = 1;
}
