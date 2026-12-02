// src/types/voice.ts
/** One case's narration clips (written by `npm run voice:generate`). */
export interface VoiceLibrary {
  /** Who it is credited to (credits.txt of the recordings; a default line otherwise). */
  credit: string;
  /** Per chapter, its title clip ('' when there is none). */
  title: string[];
  /** Per chapter, one clip per step ([] when the recording did not match the story's steps). */
  steps: string[][];
  /** One clip per hook line, then the dateline's when it was recorded ([] when there is none). */
  hook: string[];
  /** The central question's clip. */
  question: string | null;
}
