// src/lib/music-library.ts
// Written by `npm run music:import` (scripts/music-import.mjs) from the tracks in histor-media/music/landing and
// histor-media/music/story, with the credits from the credits.txt in each. Do not edit by hand: run it again.
// An empty list means that playlist plays nothing.
import type { Track } from '@/types/case';

export const MUSIC_LIBRARY: Record<'landing' | 'story', Track[]> = {
  landing: [
    { src: '/audio/music/landing/01.mp3', title: '01', credit: 'Pixabay' },
    { src: '/audio/music/landing/02.mp3', title: '02', credit: 'Pixabay' },
    { src: '/audio/music/landing/03.mp3', title: '03', credit: 'Pixabay' },
  ],
  story: [
    { src: '/audio/music/story/deep-sea.mp3', title: 'Deep Sea', credit: 'Universfield (Pixabay)' },
    { src: '/audio/music/story/detective.mp3', title: 'Detective', credit: 'Viacheslav Starostin (Pixabay)' },
    { src: '/audio/music/story/sub-suspense.mp3', title: 'Sub Suspense', credit: 'Sub_Clair (Pixabay)' },
    { src: '/audio/music/story/suspense.mp3', title: 'Suspense', credit: 'Leberch (Nikita Kondrashev) (Pixabay)' },
  ],
};
