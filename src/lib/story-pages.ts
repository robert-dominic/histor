// src/lib/story-pages.ts
// The story in steps (story-steps brief): one gesture, one step; each chapter's page is written by the pen. The pace
// of the story, in one place, to be tuned by feel. Every value is in real seconds unless it says otherwise.
import { MOTION } from '@/lib/motion';
import { parseRefs } from '@/lib/parse-refs';

/** The story's pace: every timing to tune by feel, in one place. */
export const STORY_PACE = {
  // ---- Writing speed: the pen.
  /** The pen writes at about 4.5× reading pace (240 words a minute), so it leads the eye (mobile pass: 1.5× the old 720). */
  penWordsPerMinute: 1080,
  /** No page's body takes longer than this to write, in seconds; a long one is written a whole word at a time. */
  maxWriteSeconds: 4,
  /** Above this many letters a second, the pen writes whole words instead. */
  maxLettersPerSecond: 120,
  /** The chapter heading is written in about this long, in seconds. */
  headingSeconds: 1.07,
  /** The kicker is typed at this many letters a second. */
  kickerRate: 40,
  /** Before a weighted phrase the pen pauses this long (seconds), then writes it this many times slower. */
  weightedBreath: 0.35,
  weightedSlowdown: 1.5,

  // ---- Gestures: one gesture, one step.
  /** Wheel events closer together than this (ms) are one gesture: a flick and its trackpad momentum. */
  gestureGapMs: 220,
  /** How far a wheel, a finger or a pointer must move (px) before it counts as a gesture (GSAP Observer). */
  gestureTolerance: 10,

  // ---- The steps' own animations. Input is ignored while one plays.
  /** The next chapter's image cross-dissolves in over the last. Going back is quicker. */
  dissolve: 1,
  backDissolve: 0.5,
  /**
   * Going back plays every step's entrance too (review-fixes brief, 3): the page re-written by the pen, the hook
   * snapping in, the crew list written again, a line of the question played in. This many times faster than forward.
   */
  backSpeed: 1.5,
  /** A jump from the progress rail: a quick dissolve. */
  jumpDissolve: 0.35,
  /** Before a hook, the pen un-writes the crew list's names over this long (and writes them again, going back). */
  unwrite: 1.4,
  /** The breath before a hook: the page has dimmed away; the image darkens and the camera creeps closer. */
  breath: 0.7,
  /** The hook line snaps in whole, its letters settling from out of line over this long. */
  hookIn: 0.8,
  /** Leaving a hook, its letters decay one at a time over this long, then the next image dissolves in. */
  hookDecay: 1,
  /** Each line of the central question plays in over this long. */
  questionPhrase: 0.6,
  /** One scroll reveals the whole question (the fix list): each line starts this long after the one before. */
  questionLineGap: 0.5,
  /** A step with nothing to animate (the fork's own modal) still settles after this long, so a burst cannot slip by. */
  settleAtLeast: 0.05,

  // ---- Slow motion that never holds up a step.
  /** The camera's slow push in and pan across a page. */
  cameraDrift: 18,
  /** The chart draws the stretch of the voyage that ends in a chapter over this long, once its page is on screen. */
  chartDraw: 2.4,

  // ---- "Play the story": how long it holds each step before it moves on.
  /**
   * Once a page is written, it waits for the rest of its reading time (the page read at `readWordsPerMinute`, less
   * the time the pen took), and at least this long, in seconds.
   */
  playHoldAtLeast: 2,
  /** Reading pace, for the time a reader is given to read: words a minute, and the least time for anything. */
  readWordsPerMinute: 240,
  readAtLeast: 1.6,
  /** A hook is held this long. */
  hookHold: 2.4,
  /** The whole question is held this long before the fork. */
  beforeFork: 2.4,
} as const;

/**
 * The hook screen's pace (the first screen of a case), in seconds, to tune by feel. Each line appears, holds and goes;
 * then the dateline; then the screen dissolves into chapter 1.
 */
export const HOOK_PACE = {
  /** Quiet before the first line. */
  before: 1.4,
  /** Each line holds this long once it has appeared (it appears and leaves with the ink tokens). */
  lineHold: 2.2,
  /** Dark between one line and the next. */
  lineGap: 0.7,
  /** The dateline fades in over this long, holds, and then the screen dissolves. */
  datelineIn: 1.6,
  datelineHold: 2.6,
  /** The dissolve into chapter 1; Skip's is quicker. */
  dissolve: 1.6,
  skipDissolve: 0.5,
  /** The longest a narrated line's clip is allowed for, when the music's fallback reckons the hook's length. */
  voicedLineAllowance: 12,
  /** Added to the hook's reckoned length before the music's fallback gives up waiting for its end. */
  fallbackMargin: 3,
} as const;

/**
 * The longest the hook should run, in seconds, from the play choice to its dissolve: every line in and out, the
 * dateline, and, when the lines are narrated, a generous allowance for each clip. The case page's music fallback waits
 * this long for the hook's own end before starting the music anyway (pages/Case.tsx).
 */
export function hookFallbackSeconds(lines: number, voiced: boolean): number {
  const hold = voiced ? HOOK_PACE.voicedLineAllowance : HOOK_PACE.lineHold;
  const line = MOTION['ink.in'].duration + hold + MOTION['ink.out'].duration + HOOK_PACE.lineGap;
  return HOOK_PACE.before + lines * line + HOOK_PACE.datelineIn + HOOK_PACE.datelineHold + HOOK_PACE.fallbackMargin;
}

/** Seconds a reader needs for `text` (markup read as its label): its words at reading pace, and at least the least. */
export function readingSeconds(text: string): number {
  const plain = parseRefs(text)
    .map(segment => (segment.kind === 'text' ? segment.text : segment.label))
    .join('');
  const words = plain.split(/\s+/).filter(word => word !== '').length;
  return Math.max(STORY_PACE.readAtLeast, (words / STORY_PACE.readWordsPerMinute) * 60);
}

export interface PenPlan {
  /** What the pen writes one at a time. */
  unit: 'letter' | 'word';
  /** Units a second. */
  rate: number;
  /** How long the writing takes, in seconds. */
  seconds: number;
}

/**
 * How the pen writes a page body of `letters` letters in `words` words: at its steady pace, but never for longer than
 * `maxWriteSeconds`; letter by letter unless that would be faster than `maxLettersPerSecond`, then word by word.
 */
export function penPlan(letters: number, words: number): PenPlan {
  if (letters <= 0 || words <= 0) {
    return { unit: 'letter', rate: STORY_PACE.maxLettersPerSecond, seconds: 0 };
  }
  const natural = words / (STORY_PACE.penWordsPerMinute / 60);
  const seconds = Math.min(natural, STORY_PACE.maxWriteSeconds);
  const letterRate = letters / seconds;
  return letterRate <= STORY_PACE.maxLettersPerSecond
    ? { unit: 'letter', rate: letterRate, seconds }
    : { unit: 'word', rate: words / seconds, seconds };
}

/**
 * The scrolling story's own timings (the story is a page that scrolls freely: no steps, no snapping).
 * Every value of its motion is here.
 */
export const SCROLL_PACE = {
  /** The picture crossfade under reduced motion (seconds); the full one is the `scroll.picture` token. */
  crossfadeReduced: 0.3,
  /** A chapter's heading is written one letter at a time: seconds a letter. */
  headingLetter: 0.055,
  /** "Play the story" scrolls the page at this pace (px a second), a comfortable reading speed. */
  autoplayPxPerSecond: 46,
  /** How long the question's line is held, after it has come in, before the closing modal opens (seconds). */
  questionHold: 2.6,
  /** With the question read aloud: the closing modal opens this long after the clip has ended (seconds). */
  questionVoiceBeat: 1.5,
  /** The reader's place is saved (sessionStorage) at most this often (ms) while they scroll. */
  positionEveryMs: 250,
} as const;
