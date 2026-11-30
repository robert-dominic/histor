// src/lib/voice-library.ts: written by `npm run voice:import`. Do not edit.
// The narration clips of each case (public/audio/voice/<case-id>/): per chapter its title clip and one clip per step
// ('' or [] where a recording did not match the story and was not imported).
import type { VoiceLibrary } from '@/types/voice';

export const VOICE_LIBRARY: Record<string, VoiceLibrary> = {
  "mary-celeste": {
    "credit": "Narration generated with Gemini 3.8 Flash TTS in Google AI Studio (voice: Riko).",
    "title": [
      "/audio/voice/mary-celeste/title-1.mp3",
      "/audio/voice/mary-celeste/title-2.mp3",
      "/audio/voice/mary-celeste/title-3.mp3",
      "/audio/voice/mary-celeste/title-4.mp3",
      "/audio/voice/mary-celeste/title-5.mp3"
    ],
    "steps": [
      [],
      [],
      [],
      [],
      []
    ],
    "hook": [],
    "question": "/audio/voice/mary-celeste/question.mp3"
  }
};
