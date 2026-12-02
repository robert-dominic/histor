// src/lib/sound/__tests__/audio-audit.test.ts
// Every sound the app makes is made inside the sound system (src/lib/sound), where the header's switch governs it. This
// fails if any other file creates audio itself: an <audio> or <video> element, `new Audio()`, an AudioContext, or a
// media element it plays on its own. (The route tests in src/__tests__/sound-switch.test.tsx check the same at run time.)
import { readdirSync, readFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { describe, expect, test } from 'vitest';

const ROOT = process.cwd();
const SOUND_SYSTEM = join('src', 'lib', 'sound') + sep;

function sourceFiles(dir: string): string[] {
  return readdirSync(join(ROOT, dir), { withFileTypes: true }).flatMap(entry => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) {
      return entry.name === '__tests__' || entry.name === 'node_modules' ? [] : sourceFiles(path);
    }
    return /\.(ts|tsx|js|jsx|mjs)$/.test(entry.name) && !/\.test\.(ts|tsx)$/.test(entry.name) ? [path] : [];
  });
}

/** The ways a file could make sound without the sound system. */
const AUDIO_MAKERS: { what: string; pattern: RegExp }[] = [
  { what: 'new Audio()', pattern: /\bnew\s+(?:window\.)?Audio\b/ },
  { what: 'an AudioContext', pattern: /\bnew\s+(?:window\.)?(?:webkit)?(?:Offline)?AudioContext\b|\bwebkitAudioContext\b/ },
  { what: 'an <audio> or <video> element made in code', pattern: /createElement\(\s*['"`](?:audio|video)['"`]/ },
  { what: 'an <audio> or <video> element in JSX', pattern: /<(?:audio|video)[\s>/]/ },
  { what: 'a media element used directly', pattern: /\bHTML(?:Audio|Video|Media)Element\b/ },
];

/** Every app file outside the sound system (the test helpers in src/test are not shipped). */
const files = [...sourceFiles('src'), ...sourceFiles('api')].filter(path => !path.startsWith(SOUND_SYSTEM) && !path.startsWith(join('src', 'test') + sep));

describe('no audio outside the sound system', () => {
  test('the audit sees the app, and the sound system is where audio is made', () => {
    expect(files.length).toBeGreaterThan(50);
    expect(files.some(path => path.endsWith(join('features', 'board', 'Desk.tsx')))).toBe(true);
    const inside = sourceFiles(SOUND_SYSTEM).map(path => readFileSync(join(ROOT, path), 'utf8')).join('\n');
    expect(inside).toMatch(AUDIO_MAKERS[0].pattern);
    expect(inside).toMatch(/AudioContext/);
  });

  test.each(AUDIO_MAKERS)('no file outside src/lib/sound makes $what', ({ pattern }) => {
    const offenders = files.filter(path => pattern.test(readFileSync(join(ROOT, path), 'utf8'))).map(path => relative(ROOT, join(ROOT, path)));
    expect(offenders).toEqual([]);
  });

  test('the audit catches a file that would make its own sound', () => {
    const offending = ["const a = new Audio('/x.mp3');", "document.createElement('audio')", '<audio src="/x.mp3" />', 'new window.AudioContext()', 'const el: HTMLAudioElement = x;'];
    for (const line of offending) {
      expect(AUDIO_MAKERS.some(({ pattern }) => pattern.test(line)), line).toBe(true);
    }
    expect(AUDIO_MAKERS.some(({ pattern }) => pattern.test('timeline.play(); <video-card />'))).toBe(false);
  });
});
