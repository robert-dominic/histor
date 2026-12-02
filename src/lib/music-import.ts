// src/lib/music-import.ts
// The pure parts of `npm run music:import` (scripts/music-import.mjs; music brief, 3): what a track is called, where
// it goes, the ffmpeg command that makes it, and the `music-library.ts` module that lists the app playlist. No Node or browser
// APIs here, so the script and the tests share it (Node runs this file with its types stripped: keep it erasable).

/** The kinds of audio file the script converts. */
export const AUDIO_EXTENSIONS = ['.mp3', '.wav', '.ogg', '.oga', '.flac', '.m4a', '.aac', '.opus', '.webm'] as const;

/** The conversion, to tune: MP3 at 128 kbps stereo, silence trimmed at both ends, loudness matched near −18 LUFS. */
export const MUSIC_IMPORT = {
  bitrate: '128k',
  sampleRate: 44100,
  /** Below this level, a track's opening or closing is silence to trim. */
  silenceThreshold: '-50dB',
  loudness: { integrated: -18, truePeak: -1.5, range: 11 },
  /** The credit a track gets until the owner names its artist. */
  defaultCredit: 'Pixabay',
} as const;

/** True for a file the script converts. */
export function isAudioFile(fileName: string): boolean {
  const lower = fileName.toLowerCase();
  return !lower.startsWith('.') && AUDIO_EXTENSIONS.some(extension => lower.endsWith(extension));
}

function stem(fileName: string): string {
  return fileName.replace(/\.[^.]+$/, '');
}

/**
 * A track's title, from its file name: no extension, no trailing Pixabay number ("…-123456"), dashes and underscores
 * as spaces, each word capitalised. "dark-sea-at-night-187452.mp3" → "Dark Sea At Night".
 */
export function trackTitle(fileName: string): string {
  const words = stem(fileName)
    .replace(/[-_ ]+\d{4,}$/, '')
    .replace(/[-_]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  const title = words.replace(/(^|\s)(\p{L})/gu, (_match, space: string, letter: string) => space + letter.toUpperCase());
  return title === '' ? 'Untitled' : title;
}

/** The converted file's name: the title as lower-case words joined by dashes, as .mp3. */
export function trackFileName(fileName: string): string {
  const slug = trackTitle(fileName)
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return `${slug === '' ? 'track' : slug}.mp3`;
}

/** The ffmpeg arguments that convert `input` into `output`. */
export function ffmpegArgs(input: string, output: string): string[] {
  const { silenceThreshold, loudness, bitrate, sampleRate } = MUSIC_IMPORT;
  const trim = `silenceremove=start_periods=1:start_duration=0.05:start_threshold=${silenceThreshold}`;
  const filters = [trim, 'areverse', trim, 'areverse', `loudnorm=I=${loudness.integrated}:TP=${loudness.truePeak}:LRA=${loudness.range}`];
  return ['-hide_banner', '-loglevel', 'error', '-y', '-i', input, '-vn', '-af', filters.join(','), '-ac', '2', '-ar', String(sampleRate), '-c:a', 'libmp3lame', '-b:a', bitrate, output];
}

const quote = (value: string) => `'${value.replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'`;

/** A size in KB or MB, for the script's report. */
export function formatSize(bytes: number): string {
  return bytes >= 1024 * 1024 ? `${(bytes / (1024 * 1024)).toFixed(1)} MB` : `${Math.round(bytes / 1024)} KB`;
}

// ---- The app playlist: `npm run music:import`

/** The source folders the app playlist is gathered from: public/audio/music/landing/ and public/audio/music/story/<folder>/. */
export type LibraryPlace = 'landing' | 'story';
export const LIBRARY_PLACES: readonly LibraryPlace[] = ['landing', 'story'];

export interface LibraryTrack {
  src: string;
  title: string;
  credit: string;
  artist?: string;
}

/** The artist in a credit line: "Music by X from Pixabay (url, track n)" and "X (Pixabay)" both give "X". */
export function artistFromCredit(credit: string): string {
  const name = credit
    .replace(/^\s*music by\s+/i, '')
    .replace(/\s+from\s+pixabay\b.*$/i, '')
    .replace(/\s*\(pixabay\)\s*$/i, '')
    .trim();
  return name === '' ? credit.trim() : name;
}

/** Where a converted track is served from: its source folder's copy under public/audio/music/. */
export function librarySrc(place: LibraryPlace, fileName: string, folder?: string): string {
  return place === 'story' && folder !== undefined ? `/audio/music/story/${folder}/${fileName}` : `/audio/music/${place}/${fileName}`;
}

/**
 * A source folder's `credits.txt`: one track a line, `file | credit` or `file | title | credit` (blank lines and lines
 * starting with # are ignored). The file is found by its name with or without the extension.
 */
export function parseCreditsFile(text: string): Map<string, { title?: string; credit: string }> {
  const credits = new Map<string, { title?: string; credit: string }>();
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (line === '' || line.startsWith('#')) {
      continue;
    }
    const parts = line.split('|').map(part => part.trim());
    if (parts.length < 2 || parts[0] === '' || parts.at(-1) === '') {
      continue;
    }
    const entry = parts.length >= 3 ? { title: parts[1] || undefined, credit: parts[2] } : { credit: parts[1] };
    credits.set(stem(parts[0]).toLowerCase(), entry);
  }
  return credits;
}

/** The credit entry for a source file, or undefined. */
export function creditFor(credits: Map<string, { title?: string; credit: string }>, fileName: string) {
  return credits.get(stem(fileName).toLowerCase());
}

/** The generated `src/lib/music-library.ts`: the one app playlist, every track with its credit (also listed on /credits). */
export function libraryModule(tracks: LibraryTrack[]): string {
  const list =
    tracks.length === 0
      ? '[]'
      : `[\n${tracks.map(track => `  { src: ${quote(track.src)}, title: ${quote(track.title)}, credit: ${quote(track.credit)}, artist: ${quote(track.artist ?? artistFromCredit(track.credit))} },`).join('\n')}\n]`;
  return `// src/lib/music-library.ts
// Written by \`npm run music:import\` (scripts/music-import.mjs) from the tracks in histor-media/music/landing and
// histor-media/music/story/<folder>, with the credits from the credits.txt in each. Do not edit by hand: run it again.
// Every folder joins the one app playlist (src/lib/sound/app-music.ts), which plays on every page. An empty list plays
// nothing.
import type { Track } from '@/types/case';

export const MUSIC_LIBRARY: Track[] = ${list};
`;
}
