// src/lib/voice-library.ts: written by `npm run voice:generate`. Do not edit.
// The narration clips of each case (public/audio/voice/<case-id>/): per chapter its title clip and one clip per step
// ('' or [] where a clip is missing).
import type { VoiceLibrary } from '@/types/voice';

export const VOICE_LIBRARY: Record<string, VoiceLibrary> = {
  "mary-celeste": {
    "credit": "Narration generated with Gemini 3.8 Flash TTS in Google AI Studio (voice: Riko).",
    "title": [
      "",
      "",
      "",
      "",
      ""
    ],
    "steps": [
      [],
      [],
      [],
      [],
      []
    ],
    "hook": [],
    "question": null
  }
};
