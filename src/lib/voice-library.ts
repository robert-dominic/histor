// src/lib/voice-library.ts: written by `npm run voice:generate`. Do not edit.
// The narration clips of each case (public/audio/voice/<case-id>/): per chapter its title clip and one clip per step
// ('' or [] where a clip is missing).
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
      [
        "/audio/voice/mary-celeste/ch1-1.mp3",
        "/audio/voice/mary-celeste/ch1-2.mp3",
        "/audio/voice/mary-celeste/ch1-3.mp3",
        "/audio/voice/mary-celeste/ch1-4.mp3",
        "/audio/voice/mary-celeste/ch1-5.mp3"
      ],
      [
        "/audio/voice/mary-celeste/ch2-1.mp3",
        "/audio/voice/mary-celeste/ch2-2.mp3",
        "/audio/voice/mary-celeste/ch2-3.mp3",
        "/audio/voice/mary-celeste/ch2-4.mp3",
        "/audio/voice/mary-celeste/ch2-5.mp3"
      ],
      [
        "/audio/voice/mary-celeste/ch3-1.mp3",
        "/audio/voice/mary-celeste/ch3-2.mp3",
        "/audio/voice/mary-celeste/ch3-3.mp3",
        "/audio/voice/mary-celeste/ch3-4.mp3",
        "/audio/voice/mary-celeste/ch3-5.mp3",
        "/audio/voice/mary-celeste/ch3-6.mp3",
        "/audio/voice/mary-celeste/ch3-7.mp3",
        "/audio/voice/mary-celeste/ch3-8.mp3"
      ],
      [
        "/audio/voice/mary-celeste/ch4-1.mp3",
        "/audio/voice/mary-celeste/ch4-2.mp3",
        "/audio/voice/mary-celeste/ch4-3.mp3",
        "/audio/voice/mary-celeste/ch4-4.mp3",
        "/audio/voice/mary-celeste/ch4-5.mp3",
        "/audio/voice/mary-celeste/ch4-6.mp3",
        "/audio/voice/mary-celeste/ch4-7.mp3"
      ],
      [
        "/audio/voice/mary-celeste/ch5-1.mp3",
        "/audio/voice/mary-celeste/ch5-2.mp3",
        "/audio/voice/mary-celeste/ch5-3.mp3",
        "/audio/voice/mary-celeste/ch5-4.mp3",
        "/audio/voice/mary-celeste/ch5-5.mp3"
      ]
    ],
    "hook": [
      "/audio/voice/mary-celeste/hook-1.mp3",
      "/audio/voice/mary-celeste/hook-2.mp3",
      "/audio/voice/mary-celeste/hook-3.mp3",
      "/audio/voice/mary-celeste/hook-4.mp3"
    ],
    "question": "/audio/voice/mary-celeste/question.mp3"
  },
  "jack-the-ripper": {
    "credit": "Narration generated with Gemini 3.8 Flash TTS in Google AI Studio (voice: Riko).",
    "title": [
      "/audio/voice/jack-the-ripper/title-1.mp3",
      "/audio/voice/jack-the-ripper/title-2.mp3",
      "/audio/voice/jack-the-ripper/title-3.mp3",
      "/audio/voice/jack-the-ripper/title-4.mp3",
      "/audio/voice/jack-the-ripper/title-5.mp3"
    ],
    "steps": [
      [
        "/audio/voice/jack-the-ripper/ch1-1.mp3",
        "/audio/voice/jack-the-ripper/ch1-2.mp3",
        "/audio/voice/jack-the-ripper/ch1-3.mp3",
        "/audio/voice/jack-the-ripper/ch1-4.mp3"
      ],
      [
        "/audio/voice/jack-the-ripper/ch2-1.mp3",
        "/audio/voice/jack-the-ripper/ch2-2.mp3",
        "/audio/voice/jack-the-ripper/ch2-3.mp3"
      ],
      [
        "/audio/voice/jack-the-ripper/ch3-1.mp3",
        "/audio/voice/jack-the-ripper/ch3-2.mp3",
        "/audio/voice/jack-the-ripper/ch3-3.mp3"
      ],
      [
        "/audio/voice/jack-the-ripper/ch4-1.mp3",
        "/audio/voice/jack-the-ripper/ch4-2.mp3",
        "/audio/voice/jack-the-ripper/ch4-3.mp3",
        "/audio/voice/jack-the-ripper/ch4-4.mp3",
        "/audio/voice/jack-the-ripper/ch4-5.mp3",
        "/audio/voice/jack-the-ripper/ch4-6.mp3"
      ],
      [
        "/audio/voice/jack-the-ripper/ch5-1.mp3",
        "/audio/voice/jack-the-ripper/ch5-2.mp3",
        "/audio/voice/jack-the-ripper/ch5-3.mp3",
        "/audio/voice/jack-the-ripper/ch5-4.mp3",
        "/audio/voice/jack-the-ripper/ch5-5.mp3",
        "/audio/voice/jack-the-ripper/ch5-6.mp3"
      ]
    ],
    "hook": [
      "/audio/voice/jack-the-ripper/hook-1.mp3",
      "/audio/voice/jack-the-ripper/hook-2.mp3",
      "/audio/voice/jack-the-ripper/hook-3.mp3",
      "/audio/voice/jack-the-ripper/hook-4.mp3"
    ],
    "question": "/audio/voice/jack-the-ripper/question.mp3"
  }
};
