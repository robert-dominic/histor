// src/lib/story-music.ts
// The story's music: the tracks in public/audio/music/story/ (`npm run music:import`), a quiet bed at about 15%, fading
// in after the hook. The same player as the landing page's (landing-music.ts): a random first track, then the rest in
// order, round and round. An empty folder plays nothing. The header's sound button mutes it with everything else.
import { MUSIC_LIBRARY } from '@/lib/music-library';
import type { Track } from '@/types/case';

export const STORY_PLAYLIST: Track[] = MUSIC_LIBRARY.story;

/** How loud the story's music is: about 15%. */
export const STORY_MUSIC_VOLUME = 0.15;
