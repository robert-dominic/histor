// src/lib/music-library.ts
// Written by `npm run music:import` (scripts/music-import.mjs) from the tracks in histor-media/music/landing and
// histor-media/music/story/<case-id>, with the credits from the credits.txt in each. Do not edit by hand: run it again.
// An empty list, or a case with no folder, plays nothing.
import type { Track } from '@/types/case';

export const MUSIC_LIBRARY: { landing: Track[]; story: Record<string, Track[]> } = {
  landing: [
    { src: '/audio/music/landing/01.mp3', title: '01', credit: 'Music by Nikita Kondrashev (Leberch) from Pixabay (https://pixabay.com/users/leberch-42823964/, track 355604)', artist: 'Nikita Kondrashev (Leberch)' },
    { src: '/audio/music/landing/02.mp3', title: '02', credit: 'Music by Viacheslav Starostin from Pixabay (https://pixabay.com/users/viacheslavstarostin-50153119/, track 473843)', artist: 'Viacheslav Starostin' },
    { src: '/audio/music/landing/03.mp3', title: '03', credit: 'Music by Nikita Kondrashev (Leberch) from Pixabay (https://pixabay.com/users/leberch-42823964/, track 578734)', artist: 'Nikita Kondrashev (Leberch)' },
    { src: '/audio/music/landing/04.mp3', title: '04', credit: 'Music by Hannah Pugel (FoggySunrise) from Pixabay (https://pixabay.com/users/foggysunrise-45463935/, track 371923)', artist: 'Hannah Pugel (FoggySunrise)' },
    { src: '/audio/music/landing/05.mp3', title: '05', credit: 'Music by Alana Jordan from Pixabay (https://pixabay.com/users/alanajordan-25247407/, track 378783)', artist: 'Alana Jordan' },
    { src: '/audio/music/landing/06.mp3', title: '06', credit: 'Music by Shashika Wisidagama (Freedom AI Studio) from Pixabay (https://pixabay.com/users/freedom_ai_studio-57116069/, track 614909)', artist: 'Shashika Wisidagama (Freedom AI Studio)' },
    { src: '/audio/music/landing/07.mp3', title: '07', credit: 'Music by naginomori from Pixabay (https://pixabay.com/users/naginomori-57391771/, track 603800)', artist: 'naginomori' },
    { src: '/audio/music/landing/08.mp3', title: '08', credit: 'Music by Universfield from Pixabay (https://pixabay.com/users/universfield-28281460/, track 161660)', artist: 'Universfield' },
    { src: '/audio/music/landing/09.mp3', title: '09', credit: 'Music by Nikita Kondrashev (Leberch) from Pixabay (https://pixabay.com/users/leberch-42823964/, track 611639)', artist: 'Nikita Kondrashev (Leberch)' },
    { src: '/audio/music/landing/10.mp3', title: '10', credit: 'Music by AlexGrohl from Pixabay (https://pixabay.com/users/alexgrohl-25289918/, track 629166)', artist: 'AlexGrohl' },
  ],
  story: {
    'mary-celeste': [
      { src: '/audio/music/story/mary-celeste/deep-sea.mp3', title: 'Deep Sea', credit: 'Universfield (Pixabay)', artist: 'Universfield' },
      { src: '/audio/music/story/mary-celeste/detective.mp3', title: 'Detective', credit: 'Viacheslav Starostin (Pixabay)', artist: 'Viacheslav Starostin' },
      { src: '/audio/music/story/mary-celeste/sub-suspense.mp3', title: 'Sub Suspense', credit: 'Sub_Clair (Pixabay)', artist: 'Sub_Clair' },
      { src: '/audio/music/story/mary-celeste/suspense.mp3', title: 'Suspense', credit: 'Leberch (Nikita Kondrashev) (Pixabay)', artist: 'Leberch (Nikita Kondrashev)' },
    ],
  },
};
