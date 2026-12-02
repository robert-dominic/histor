// scripts/voice-generate.mjs: `npm run voice:generate <case> [--force] [--no-api]`
// One clip per hook line, per step of each chapter, per chapter title, and the question of docs/content/<case>/story.md.
// The hook's dateline (its italic line) is read too when its recording is there: hook-<lines + 1>.
// The WAVs live in ~/histor-media/voice/<case>/steps/ (HISTOR_MEDIA overrides; never committed), named hook-N, title-N,
// chN-K (chapter N, step K) and question. A WAV already there (hand-recorded or generated before) is used as it is; only a
// missing one is made with Gemini TTS (not with --no-api). Each is converted to MP3 (mono 64 kbps, loudness matched) in
// public/audio/voice/<case>/; an existing MP3 is kept unless --force or its WAV is newer. On a rate-limit or billing
// error it stops calling the API and reports. The key is read from ~/.config/histor/gemini-key, only when needed, never printed.
// The credit is the first line of ~/histor-media/voice/<case>/credits.txt if there is one.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join, resolve } from 'node:path';

const MODEL = 'gemini-3.8-flash-tts';
const VOICE = 'Riko';
const STYLE = 'Calm documentary narrator telling a true mystery at night. Low, warm, steady, unhurried, short pauses between sentences.';
const DELAY_MS = 3000;
const DEFAULT_CREDIT = `Narration generated with Gemini 3.8 Flash TTS in Google AI Studio (voice: ${VOICE}).`;

const args = process.argv.slice(2);
const force = args.includes('--force');
const noApi = args.includes('--no-api');
const caseId = args.find(arg => !arg.startsWith('--')) ?? 'mary-celeste';
const root = resolve(import.meta.dirname, '..');
const media = join(process.env.HISTOR_MEDIA ?? join(homedir(), 'histor-media'), 'voice', caseId, 'steps');
const target = join(root, 'public', 'audio', 'voice', caseId);
const plain = text => text.replace(/\*\*|\*|\[|\]/g, '').replace(/\{\{ref:[^|}]*\|([^}]*)\}\}/g, '$1').trim();

const story = readFileSync(join(root, 'docs', 'content', caseId, 'story.md'), 'utf8');
const hookSection = /^## Hook[^\n]*\n([\s\S]*?)(?=^---\s*$|^## )/m.exec(story)?.[1] ?? '';
const hook = hookSection.split('\n').filter(line => line.trim() !== '' && !/^\*.*\*$/.test(line.trim())).map(plain);
const dateline = hookSection.split('\n').map(line => line.trim()).find(line => /^\*.*\*$/.test(line));
const datelineName = `hook-${hook.length + 1}`;
// Only when it has been recorded: a case without a dateline clip is not missing one.
const datelineJob = dateline !== undefined && existsSync(join(media, `${datelineName}.wav`)) ? [{ name: datelineName, text: plain(dateline) }] : [];
const chapters = [];
let current = null;
let inBlock = false;
for (const line of story.split('\n')) {
  const heading = /^## Chapter \d+:\s*(.*)$/.exec(line);
  if (heading) {
    current = { title: plain(heading[1]), steps: [] };
    chapters.push(current);
    inBlock = false;
  } else if (/^## /.test(line) || /^---\s*$/.test(line)) {
    current = null;
  } else if (current !== null) {
    if (line.trim() === '') {
      inBlock = false;
    } else {
      if (!inBlock) {
        current.steps.push([]);
        inBlock = true;
      }
      current.steps.at(-1).push(plain(line));
    }
  }
}
const caseSource = readFileSync(join(root, 'src', 'cases', caseId, 'case.ts'), 'utf8');
const question = /centralQuestion:\s*'((?:[^'\\]|\\.)*)'/.exec(caseSource)?.[1].replace(/\\'/g, "'");

const jobs = [
  ...hook.map((text, i) => ({ name: `hook-${i + 1}`, text })),
  ...datelineJob,
  ...chapters.flatMap((chapter, c) => chapter.steps.map((lines, k) => ({ name: `ch${c + 1}-${k + 1}`, text: lines.join(' ') }))),
  ...chapters.map((chapter, c) => ({ name: `title-${c + 1}`, text: chapter.title })),
  ...(question ? [{ name: 'question', text: question }] : []),
];

let key = null;
const apiKey = () => (key ??= readFileSync(join(homedir(), '.config', 'histor', 'gemini-key'), 'utf8').replace(/\s+/g, ''));
mkdirSync(media, { recursive: true });
mkdirSync(target, { recursive: true });

function wav(pcm) {
  const header = Buffer.alloc(44);
  header.write('RIFF', 0); header.writeUInt32LE(36 + pcm.length, 4); header.write('WAVEfmt ', 8);
  header.writeUInt32LE(16, 16); header.writeUInt16LE(1, 20); header.writeUInt16LE(1, 22);
  header.writeUInt32LE(24000, 24); header.writeUInt32LE(48000, 28); header.writeUInt16LE(2, 32); header.writeUInt16LE(16, 34);
  header.write('data', 36); header.writeUInt32LE(pcm.length, 40);
  return Buffer.concat([header, pcm]);
}

async function speak(text) {
  const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`, {
    method: 'POST',
    headers: { 'x-goog-api-key': apiKey(), 'Content-Type': 'application/json' },
    body: JSON.stringify({
      // The style goes in as director's notes: a plain prefix is read aloud by this model, and it takes no system instruction.
      contents: [{ parts: [{ text: `# DIRECTOR'S NOTES\nStyle: ${STYLE}\n\n# TRANSCRIPT\n${text}` }] }],
      generationConfig: { responseModalities: ['AUDIO'], speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: VOICE } } } },
    }),
  });
  if (!response.ok) {
    const body = await response.text();
    const message = /"quotaId":\s*"([^"]*)"/.exec(body)?.[1] ?? /"message":\s*"([^"]*)"/.exec(body)?.[1] ?? '';
    return { error: `HTTP ${response.status} ${message.slice(0, 160)}`, limit: [402, 403, 429].includes(response.status) };
  }
  const data = await response.json();
  const part = data.candidates?.[0]?.content?.parts?.find(p => p.inlineData);
  return part ? { pcm: Buffer.from(part.inlineData.data, 'base64') } : { error: 'no audio returned', limit: false };
}

const encode = (file, mp3) =>
  execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-i', file, '-af', 'loudnorm=I=-18:TP=-2,afade=t=in:d=0.02', '-ac', '1', '-ar', '44100', '-b:a', '64k', mp3]);
let converted = 0;
let made = 0;
let kept = 0;
let failed = 0;
let stopped = false;
const missing = [];
for (const job of jobs) {
  const file = join(media, `${job.name}.wav`);
  const mp3 = join(target, `${job.name}.mp3`);
  if (existsSync(file)) {
    if (existsSync(mp3) && !force && statSync(mp3).mtimeMs >= statSync(file).mtimeMs) {
      kept += 1;
    } else {
      encode(file, mp3);
      converted += 1;
    }
    continue;
  }
  if (noApi || stopped) {
    missing.push(job.name);
    continue;
  }
  const result = await speak(job.text);
  if (result.error) {
    console.error(`${job.name}: ${result.error}`);
    missing.push(job.name);
    if (result.limit) stopped = true;
    else failed += 1;
  } else {
    writeFileSync(file, wav(result.pcm));
    encode(file, mp3);
    made += 1;
  }
  await new Promise(done => setTimeout(done, DELAY_MS));
}
const expected = new Set(jobs.map(job => `${job.name}.wav`));
const extra = existsSync(media) ? readdirSync(media).filter(name => !expected.has(name)) : [];

// The library the app reads: only chapters whose clips are all there.
const web = name => `/audio/voice/${caseId}/${name}.mp3`;
const has = name => existsSync(join(target, `${name}.mp3`));
const all = names => names.every(has);
const stepNames = chapters.map((chapter, c) => chapter.steps.map((_, k) => `ch${c + 1}-${k + 1}`));
const library = {
  credit: (() => {
    try {
      return readFileSync(join(media, '..', 'credits.txt'), 'utf8').split('\n')[0].trim() || DEFAULT_CREDIT;
    } catch {
      return DEFAULT_CREDIT;
    }
  })(),
  title: chapters.map((_, c) => (has(`title-${c + 1}`) ? web(`title-${c + 1}`) : '')),
  steps: stepNames.map(names => (all(names) ? names.map(web) : [])),
  // One clip per hook line, then the dateline's when it was recorded.
  hook:
    hook.length > 0 && all(hook.map((_, i) => `hook-${i + 1}`))
      ? [...hook.map((_, i) => web(`hook-${i + 1}`)), ...(datelineJob.length > 0 && has(datelineName) ? [web(datelineName)] : [])]
      : [],
  question: has('question') ? web('question') : null,
};
const libraryFile = join(root, 'src', 'lib', 'voice-library.ts');
const previous = existsSync(libraryFile) ? /export const VOICE_LIBRARY[^=]*= (\{[\s\S]*\});\n$/.exec(readFileSync(libraryFile, 'utf8')) : null;
const library_ = previous === null ? {} : JSON.parse(previous[1]);
library_[caseId] = library;
writeFileSync(
  libraryFile,
  `// src/lib/voice-library.ts: written by \`npm run voice:generate\`. Do not edit.\n// The narration clips of each case (public/audio/voice/<case-id>/): per chapter its title clip and one clip per step\n// ('' or [] where a clip is missing).\nimport type { VoiceLibrary } from '@/types/voice';\n\nexport const VOICE_LIBRARY: Record<string, VoiceLibrary> = ${JSON.stringify(library_, null, 2)};\n`
);

// Report: clips per chapter and total length.
let seconds = 0;
const counts = {};
for (const job of jobs) {
  if (!has(job.name)) continue;
  const group = job.name.split('-')[0];
  counts[group] = (counts[group] ?? 0) + 1;
  seconds += Number(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', join(target, `${job.name}.mp3`)], { encoding: 'utf8' }));
}
console.log(`\nconverted ${converted}, generated ${made}, kept ${kept}, failed ${failed} of ${jobs.length}${stopped ? ' (API stopped: limit or billing error)' : ''}`);
console.log(Object.entries(counts).map(([k, v]) => `${k}: ${v}`).join(', ') || 'no clips');
console.log(`total audio: ${Math.floor(seconds / 60)}m ${Math.round(seconds % 60)}s`);
if (missing.length > 0) console.log(`missing (${missing.length}): ${missing.join(' ')}`);
if (extra.length > 0) console.log(`extra in steps/ (not used): ${extra.join(' ')}`);
if (stopped || failed > 0 || missing.length > 0) process.exitCode = 1;
