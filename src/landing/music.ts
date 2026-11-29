// src/landing/music.ts
// The landing page's playlist: the tracks in public/audio/music/landing/ (`npm run music:import`, src/lib/music-library.ts).
// Quiet, and off until the header's music button is clicked (src/lib/landing-music.ts). An empty folder plays nothing.
import { MUSIC_LIBRARY } from '@/lib/music-library';
import type { Track } from '@/types/case';

export const LANDING_PLAYLIST: Track[] = MUSIC_LIBRARY.landing;
