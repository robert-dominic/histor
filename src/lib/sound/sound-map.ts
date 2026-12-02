// src/lib/sound/sound-map.ts
// What each moment sounds like: the one table from events (story-events.ts) to sounds, so it is easy to tune
// (polish brief, B1). Components never call sounds: they emit their moments, and this table answers. Each row is a
// pure function of the event (and what the sound has heard so far), giving the sound files to play and what ducks
// under them. Each file's level is in levels.ts (`SAMPLES`); a cue's gain is a multiplier on it.

import type { DuckName } from '@/lib/sound/engine';
import type { SampleName } from '@/lib/sound/samples';
import type { StoryEvent } from '@/lib/story-events';
import { MIX, SOUND } from '@/lib/sound/levels';
import type { AmbienceCue } from '@/types/case';

export interface SoundCue {
  /** A sound file (sound-files brief, 2), or the pen's generated scratch (the fix list). */
  sound: SampleName | 'scratch';
  /** A multiplier on the recipe's level. */
  gain?: number;
  /** A multiplier on the recipe's pitch. */
  pitch?: number;
  /** Seconds after the moment. */
  delay?: number;
}

/** What a moment does to the sound. */
export interface SoundRow {
  cues?: SoundCue[];
  /** The ambience and the score dip under it. */
  duck?: DuckName;
}

/** What the sound has heard so far, for the rows that depend on it. */
export interface SoundMemory {
  /** The case's one-off cues (from its ambience), and the ones already played. */
  cues: AmbienceCue[];
  played: Set<AmbienceCue>;
  /** Now, in ms: the time the rows read (tests set it). */
  now: number;
  /** When the pen last scratched, in ms. */
  lastPen: number;
  /** When the typewriter's last key sounded, in ms. */
  lastKey: number;
  /** Where the pool's picks come from (tests set it). */
  random: () => number;
}

export function freshMemory(): SoundMemory {
  return { lastPen: Number.NEGATIVE_INFINITY, lastKey: Number.NEGATIVE_INFINITY, cues: [], played: new Set(), now: 0, random: Math.random };
}

type Rows = { [K in StoryEvent['type']]?: (event: Extract<StoryEvent, { type: K }>, memory: SoundMemory) => SoundRow | null };


/** The table. A moment with no row is silent. */
export const SOUND_TABLE: Rows = {
  // ---- The story
  // The story is silent but for its chapter titles: the pen's scratch while a heading is written (never more than
  // about 18 a second, a little different each time). The text itself appears silently.
  pen: (event, memory) => {
    if (memory.now - memory.lastPen < 1000 / SOUND.penTicksPerSecond) {
      return null;
    }
    memory.lastPen = memory.now;
    return { cues: [{ sound: 'scratch', pitch: event.hand === 'legend' ? 0.82 : 1 }] };
  },
  // Typed text (every modal's words, the kickers, the stamps' notes): a key for each typed letter, never more than
  // about 14 a second. The end of a long typed line is silent: the ding is the rank's alone.
  'type-key': (_event, memory) => {
    if (memory.now - memory.lastKey < 1000 / SOUND.typeKeysPerSecond) {
      return null;
    }
    memory.lastKey = memory.now;
    return { cues: [{ sound: 'typewriter-key' }] };
  },
  'type-return': () => null,
  // The hook screen and the question screen sound the same: the question's loop underneath (loops.ts), and its pulse as
  // each line appears.
  'hook-line': () => ({ cues: [{ sound: 'question-pulse' }] }),
  'question-line': () => ({ cues: [{ sound: 'question-pulse' }] }),
  // A modal (the play choice, the closing modal) opening, and the ? guide and the popovers: the click. Closing is silent.
  modal: event => (event.open ? { cues: [{ sound: 'click' }] } : null),
  // A page of the legends' volume turning: the reader's paper sound, quieter. Its controls carry data-ui-sound="off",
  // so the app's click never doubles it.
  'volume-turn': () => ({ cues: [{ sound: 'file-pickup', gain: 0.3 }] }),
  // The file reader (a modal like the others) opens and closes with the click; a page turn is a soft paper sound.
  reader: () => ({ cues: [{ sound: 'click' }] }),
  'page-turn': event => ({ cues: [{ sound: 'file-pickup', gain: 0.5, pitch: event.direction === 'next' ? 1.04 : 0.96 }] }),
  guide: event => (event.open ? { cues: [{ sound: 'click' }] } : null),
  popover: event => (event.open ? { cues: [{ sound: 'click', gain: 0.8 }] } : null),
  // ---- The desk
  'folder-lift': () => ({ cues: [{ sound: 'file-pickup' }] }),
  'folder-land': () => ({ cues: [{ sound: 'file-drop' }] }),
  flip: event => (event.direction === 'open' ? { cues: [{ sound: 'file-open' }] } : { cues: [{ sound: 'file-open', gain: 0.6, pitch: 0.94 }] }),
  pin: () => ({ cues: [{ sound: 'pin' }] }),
  // Every stamp is one sound, as it presses in (stampHit says so); the moments around it duck the rest.
  'stamp-hit': () => ({ cues: [{ sound: 'stamp' }] }),
  'stamp:record': () => ({ duck: 'stamp' }),
  'stamp:disputed': () => ({ duck: 'stamp', cues: [{ sound: 'scratch' }] }),
  'stamp:legend': () => ({ duck: 'stamp' }),
  seal: event => (event.where === 'verdict' ? { duck: 'stamp' } : null),
  // ---- The dread pass
  // The ghost appearing: a barely audible breath, the softest of the dread sounds. In the legends room, quieter still.
  eye: event => ({ cues: [{ sound: 'eye', ...(event.room === 'legends' ? { gain: MIX.legendsEye } : {}) }] }),
  // Too quiet for too long on the desk: a distant creak, or a door somewhere far off.
  quiet: () => ({ cues: [{ sound: 'creak' }] }),
  // The one jump scare: a sharp, short sting, the loudest moment in the app (still capped); everything else dips.
  'jump-sting': () => ({ duck: 'stamp', cues: [{ sound: 'jump-sting' }] }),
  // The rank revealed: the typewriter's bell.
  rank: () => ({ cues: [{ sound: 'typewriter-ding' }] }),

  // ---- The interface
  // Every button and toggle: the click.
  'ui-click': () => ({ cues: [{ sound: 'click' }] }),
  'ui-toggle': () => ({ cues: [{ sound: 'click', pitch: 1.08 }] }),
};

/** The row for one event, or null when it is silent. `now` is in ms. */
export function soundFor(event: StoryEvent, memory: SoundMemory, now: number = performance.now()): SoundRow | null {
  const row = SOUND_TABLE[event.type] as ((event: StoryEvent, memory: SoundMemory) => SoundRow | null) | undefined;
  memory.now = now;
  return row === undefined ? null : row(event, memory);
}
