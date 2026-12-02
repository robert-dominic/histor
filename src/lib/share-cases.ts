// src/lib/share-cases.ts
// What the shared certificate's image (/api/og) needs to know about each open case, without loading the case: its
// title and years as the case gives them, and its theories' titles and whether historians ruled each out (quick
// fixes, 5). Copied from the case data; a test (share-cases.test.ts) keeps it the same as the registry. Imported by the
// edge function: no '@/' imports here.

export interface ShareCase {
  title: string;
  years: string;
  theories: Record<string, { title: string; rejected: boolean }>;
}

export const SHARE_CASES: Record<string, ShareCase> = {
  'mary-celeste': {
    title: 'The Mary Celeste',
    years: '1872 – 1873',
    theories: {
      't-sinking': { title: 'She was sinking', rejected: false },
      't-explosion': { title: 'Fear of explosion', rejected: false },
      't-mutiny': { title: 'Drunken mutiny', rejected: true },
      't-salvage-murder': { title: 'Murder for salvage', rejected: true },
      't-fraud': { title: 'Insurance fraud', rejected: true },
      't-unnatural': { title: 'Something unnatural', rejected: true },
    },
  },
  'jack-the-ripper': {
    title: 'Jack the Ripper',
    years: '1888',
    theories: {
      't-local': { title: 'A local man nobody noticed', rejected: false },
      't-kosminski': { title: 'The barber in the asylum', rejected: false },
      't-druitt': { title: 'The lawyer in the river', rejected: false },
      't-doctor': { title: 'A man with medical skill', rejected: false },
      't-royal': { title: 'A royal cover-up', rejected: true },
      't-sickert': { title: "The painter's secret", rejected: true },
    },
  },
};
