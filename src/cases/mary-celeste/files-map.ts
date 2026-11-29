// src/cases/mary-celeste/files-map.ts
// How the theory names in docs/content/mary-celeste-files.md ("Could support") map to this case's theories.
// The document's five names are not the board's titles, so the files' "Could support" text uses the titles.
export const FILES_THEORY_MAP: Record<string, { ids: string[]; title: string }> = {
  'False alarm': { ids: ['t-sinking'], title: 'She was sinking' },
  'Alcohol fumes': { ids: ['t-explosion'], title: 'Fear of explosion' },
  'Mutiny or murder': { ids: ['t-mutiny'], title: 'Drunken mutiny' },
  // A plot for insurance or salvage money: the insurance fraud theory and the salvage one.
  'Fraud or conspiracy': { ids: ['t-fraud', 't-salvage-murder'], title: 'Insurance fraud or Murder for salvage' },
  // No theory on the board: a file that points here supports nothing on it.
  'Something unnatural': { ids: [], title: 'Something unnatural' },
};
