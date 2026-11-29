// src/lib/story-music.ts
// A case's story music: the tracks in public/audio/music/story/<case-id>/ (`npm run music:import`, one folder and one
// credits.txt per case), a quiet bed at about 15%, fading in after the hook. The same player as the landing page's
// (landing-music.ts): a random first track, then the rest in order, round and round. A case with no folder, or an empty
// one, plays nothing. The header's sound button mutes it with everything else.
import { MUSIC_LIBRARY } from '@/lib/music-library';
import type { Track } from '@/types/case';

/** The story playlist of one case (empty when it has none). */
export function storyPlaylist(caseId: string | undefined): Track[] {
  return caseId === undefined ? [] : (MUSIC_LIBRARY.story[caseId] ?? []);
}

/** Every case's story tracks, with the case id, for the credits page. */
export function allStoryTracks(): { caseId: string; track: Track }[] {
  return Object.entries(MUSIC_LIBRARY.story).flatMap(([caseId, tracks]) => tracks.map(track => ({ caseId, track })));
}

/** How loud the story's music is: about 15%. */
export const STORY_MUSIC_VOLUME = 0.15;
/** The results page: the same playlist, calmer. */
export const RESULT_MUSIC_VOLUME = 0.1;
