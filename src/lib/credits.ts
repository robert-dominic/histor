// src/lib/credits.ts
// What the /credits page lists (the fix list): each case's credits, built from its own data (the legend's video, the
// chapters' images, the portraits and maps, its sound), and the app's own credits (the fonts, the sound effects, every
// track of the one app playlist, the libraries). Pure.
import { exhibits } from '@/cases';
import { storyImageCredit } from '@/lib/image-credit';
import { APP_PLAYLIST } from '@/lib/sound/app-music';
import { SOUND_CREDIT } from '@/lib/sound-credit';
import { VOICE_LIBRARY } from '@/lib/voice-library';
import type { Case } from '@/types/case';

export interface CreditLine {
  /** What is credited, e.g. a chapter's heading or "The legend intro (video)". */
  what: string;
  credit: string;
}

export interface CaseCreditGroup {
  caseId: string;
  title: string;
  images: CreditLine[];
  sound: CreditLine[];
}

/** A case's credits, from its data. Each image and credit once. No case has music of its own: the app's is below. */
export function caseCredits(caseData: Case): CaseCreditGroup {
  const images: CreditLine[] = [
    ...(caseData.hook.image === undefined ? [] : [{ what: 'The hook', credit: storyImageCredit(caseData.hook.image) }]),
    ...caseData.story.flatMap(section => [
      ...(section.image === undefined ? [] : [{ what: section.heading, credit: storyImageCredit(section.image) }]),
      ...(section.laterImages ?? []).map(change => ({ what: section.heading, credit: storyImageCredit(change.image) })),
    ]),
    ...caseData.references.flatMap(reference => (reference.image === undefined ? [] : [{ what: reference.label, credit: storyImageCredit(reference.image) }])),
  ];
  return {
    caseId: caseData.id,
    title: caseData.title,
    images: images.filter((line, index, all) => all.findIndex(other => other.what === line.what && other.credit === line.credit) === index),
    sound: [
      { what: 'Sound effects', credit: `${SOUND_CREDIT.source} (${new URL(SOUND_CREDIT.url).host}): free to use, no attribution required` },
      ...(VOICE_LIBRARY[caseData.id] === undefined ? [] : [{ what: 'Narration', credit: VOICE_LIBRARY[caseData.id].credit }]),
    ],
  };
}

/** The app's own credits: the faces, where the sound and the music come from, the libraries (licences from each package). */
/** Every sound effect file in public/audio/sfx, each credited (a test holds this list to the folder). */
export const SFX_FILES = [
  'click', 'creak', 'eye', 'file-drop', 'file-open', 'file-pickup', 'heartbeat', 'jump-sting', 'murmur', 'pin',
  'question-pulse', 'question', 'room-tone', 'stamp', 'typewriter-ding', 'typewriter-key',
] as const;

export const APP_CREDITS: { heading: string; lines: CreditLine[] }[] = [
  {
    heading: 'Fonts',
    lines: [
      { what: 'Grenze Gotisch', credit: 'Omnibus-Type, via Google Fonts (SIL Open Font License)' },
      { what: 'Old Standard TT', credit: 'Alexey Kryukov, via Google Fonts (SIL Open Font License)' },
      { what: 'Special Elite', credit: 'Astigmatic, via Google Fonts (Apache License 2.0)' },
      { what: 'Caveat (the sea chart\'s handwriting)', credit: 'Impallari Type, via Google Fonts (SIL Open Font License)' },
    ],
  },
  {
    heading: 'Sound and music',
    lines: [
      { what: 'Sound effects', credit: 'Mixkit (mixkit.co): no attribution required, credited as good practice' },
      ...SFX_FILES.map(name => ({ what: `Effect · ${name}`, credit: 'Recording from Mixkit (mixkit.co/free-sound-effects), Mixkit Sound Effects Free License' })),
      { what: 'Effect · pen scratch', credit: 'Generated in code for Histor (no recording)' },
      { what: 'Music', credit: 'One quiet playlist, shuffled, for every page of the app. The header\'s sound switch silences it with everything else.' },
      ...APP_PLAYLIST.map(track => ({ what: `Music · ${track.title}`, credit: track.credit })),
    ],
  },
  {
    // The pictures in the landing page's frames that are not one of their case's chapter images: the sealed cases',
    // and an open case's that keeps its own picture.
    heading: 'The archive',
    lines: exhibits.flatMap(exhibit =>
      exhibit.frameImage !== undefined && !(exhibit.data?.story.some(section => section.image === exhibit.frameImage) ?? false)
        ? [{ what: exhibit.title, credit: exhibit.frameImage.credit }]
        : []
    ),
  },
  {
    // The landing frames' textures (src/landing/textures, `npm run landing:textures`): all Pixabay Content License.
    heading: 'Textures',
    lines: [
      { what: 'Old paper (paper-old)', credit: 'Image by Gerd Altmann from Pixabay (Pixabay Content License)' },
      { what: 'Tear line (tear-line)', credit: 'Image by BRRT from Pixabay, image 5033206 (Pixabay Content License)' },
      { what: 'Torn edge (torn-edge, torn-edge-landscape)', credit: 'Image by Clker-Free-Vector-Images from Pixabay, image 35818 (Pixabay Content License)' },
      { what: 'Torn frame (frame-torn)', credit: 'Image by H G from Pixabay, image 7353779 (Pixabay Content License)' },
      { what: 'Tape (tape)', credit: 'Image by OpenClipart-Vectors from Pixabay, image 145367 (Pixabay Content License)' },
      { what: 'Burnt paper (paper-burnt)', credit: 'Image by Susann Mielke from Pixabay, image 1162429 (Pixabay Content License)' },
      // The costume textures (src/costume/textures, `npm run costume:import`; credits.txt in the source folder).
      { what: 'Old folder (folder-old)', credit: 'Image by ChrisFiedler from Pixabay, image 1074136 (Pixabay Content License)' },
      { what: 'Coffee stain (coffee-stain)', credit: 'Image by ha11ok from Pixabay, image 4232615 (Pixabay Content License)' },
      { what: 'Cork board (cork-board)', credit: 'Image by Stefan Schweihofer from Pixabay, image 1072366 (Pixabay Content License)' },
      { what: 'Desk wood (desk-wood)', credit: 'Image by Leonhard Niederwimmer from Pixabay, image 6380185 (Pixabay Content License)' },
    ],
  },
  {
    // The ghost's two pictures (public/ghost, `npm run costume:import`; credits.txt in the source folder), both shown
    // only in grey.
    heading: 'The ghost',
    lines: [
      {
        what: 'The ghost in a tattered sheet (sheet-peek, sheet-full)',
        credit: 'Image by Wolfgang Eckert (anaterate) from Pixabay, image 4528350 (Pixabay Content License), shown in grey: https://pixabay.com/illustrations/ghost-gruesome-halloween-surreal-4528350/',
      },
      {
        what: 'The face in the jump scare (face-flash)',
        credit: 'Image by Pete Linforth (TheDigitalArtist) from Pixabay, image 2581018 (Pixabay Content License), shown in grey: https://pixabay.com/photos/horror-vampire-halloween-fear-evil-2581018/',
      },
    ],
  },
  {
    // Made for Histor: the logo and the H mark (public/brand, the favicons, the touch and preview images) and the
    // certificate's paper (scripts/certificate-paper.mjs, from the old-paper texture above).
    heading: 'Made for Histor',
    lines: [
      { what: 'The Histor logo and H mark (brand, favicon, icon-192, icon-512, apple-touch-icon, og-default)', credit: 'Designed for Histor by Robert' },
      { what: 'Certificate paper (certificate-paper)', credit: 'Made for Histor by script, from the old paper texture (Image by Gerd Altmann from Pixabay, Pixabay Content License)' },
    ],
  },
  {
    heading: 'Libraries',
    lines: [
      { what: 'React', credit: 'MIT License' },
      { what: 'React Router', credit: 'MIT License' },
      { what: 'GSAP', credit: 'GreenSock Standard "no charge" License' },
      { what: 'Lenis', credit: 'MIT License' },
      { what: 'StPageFlip (page-flip), the legends volume\'s page turns', credit: 'Nodlik, MIT License' },
      { what: 'Tailwind CSS', credit: 'MIT License' },
      { what: 'Vite', credit: 'MIT License' },
      { what: '@vercel/og', credit: 'Mozilla Public License 2.0' },
    ],
  },
];
