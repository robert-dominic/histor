// src/cases/jack-the-ripper/files-map.ts
// What docs/content/jack-the-ripper/files.md and legends.md cannot say themselves: how their theory names map to this
// case's theories, each file's and each legend's id and sources, and the names in the files that open a portal.
// The board's titles are the document's own names, so "Could support" reads as written.
import type { FilesMapping, TheoryNameMap } from '@/lib/files-evidence';
import type { NonEmptyArray } from '@/types/case';

export const FILES_THEORY_MAP: TheoryNameMap = {
  'A local man nobody noticed': { ids: ['t-local'], title: 'A local man nobody noticed' },
  'The barber in the asylum': { ids: ['t-kosminski'], title: 'The barber in the asylum' },
  'The lawyer in the river': { ids: ['t-druitt'], title: 'The lawyer in the river' },
  'A man with medical skill': { ids: ['t-doctor'], title: 'A man with medical skill' },
  'A royal cover-up': { ids: ['t-royal'], title: 'A royal cover-up' },
  "The painter's secret": { ids: ['t-sickert'], title: "The painter's secret" },
};

const file = (id: string, ...sources: NonEmptyArray<string>) => ({ id, sources });

/** The 26 files, in the document's order. */
export const FILES: FilesMapping['files'] = [
  // Record
  file('e-one-corner', 'src-wiki-whitechapel', 'src-wiki-ripper'),
  file('e-leather-apron', 'src-wiki-pizer', 'src-wiki-whitechapel'),
  file('e-dear-boss', 'src-wiki-dear-boss', 'src-national-archives'),
  file('e-two-one-night', 'src-wiki-whitechapel', 'src-wiki-stride', 'src-wiki-eddowes'),
  file('e-apron', 'src-wiki-graffito', 'src-wiki-eddowes'),
  file('e-writing-erased', 'src-wiki-graffito', 'src-wiki-warren'),
  file('e-from-hell', 'src-wiki-from-hell', 'src-wiki-lusk'),
  file('e-search', 'src-wiki-swanson', 'src-history-com'),
  file('e-thames', 'src-wiki-druitt', 'src-jtr-org-druitt'),
  file('e-macnaghten-memo', 'src-casebook-memo', 'src-wiki-macnaghten'),
  file('e-marginalia', 'src-wiki-swanson', 'src-wiki-kosminski'),
  file('e-littlechild', 'src-casebook-littlechild', 'src-wiki-tumblety'),
  file('e-sickert-france', 'src-spectator', 'src-wiki-sickert'),
  // Disputed
  file('e-medical-skill', 'src-wiki-phillips', 'src-wiki-bond'),
  file('e-schwartz', 'src-wiki-schwartz', 'src-wiki-stride'),
  file('e-wall', 'src-wiki-graffito', 'src-wiki-whitechapel'),
  file('e-letters', 'src-nini', 'src-wiki-dear-boss'),
  file('e-kidney', 'src-wiki-from-hell', 'src-wiki-ripper'),
  file('e-which-kosminski', 'src-wiki-kosminski', 'src-wiki-suspects'),
  file('e-druitt-fit', 'src-wiki-druitt', 'src-jtr-org-druitt'),
  file('e-shawl', 'src-livescience', 'src-txst', 'src-smithsonian-shawl'),
  // Legend
  file('e-legend-label', 'src-wiki-the-five', 'src-history-today', 'src-smithsonian-five'),
  file('e-legend-letters', 'src-wiki-dear-boss', 'src-nini'),
  file('e-legend-top-hat', 'src-wiki-ripper', 'src-wiki-suspects'),
  file('e-legend-royal', 'src-wiki-final-solution', 'src-paperspast'),
  file('e-legend-dna', 'src-livescience', 'src-smithsonian-shawl'),
];

/** The seven full legends, in the document's order. */
export const LEGENDS: { id: string; sources: NonEmptyArray<string> }[] = [
  { id: 'l-gentleman', sources: ['src-wiki-ripper', 'src-wiki-suspects'] },
  { id: 'l-letters', sources: ['src-wiki-dear-boss', 'src-nini'] },
  { id: 'l-lodger', sources: ['src-wiki-ripper'] },
  { id: 'l-royal-secret', sources: ['src-wiki-final-solution', 'src-paperspast'] },
  { id: 'l-man-in-the-river', sources: ['src-wiki-druitt', 'src-casebook-memo'] },
  { id: 'l-diary', sources: ['src-wiki-suspects'] },
  { id: 'l-shawl', sources: ['src-livescience', 'src-txst'] },
];

/** Names in the files that open a portal: the first time each appears in a section of a file. */
export const FILE_LINKS: [string, string][] = [
  ['Whitechapel', 'whitechapel'],
  ['lodging houses', 'lodging-house'],
  ['Annie Chapman', 'annie-chapman'],
  ['Elizabeth Stride', 'elizabeth-stride'],
  ['Catherine Eddowes', 'catherine-eddowes'],
  ['Mary Jane Kelly', 'mary-jane-kelly'],
  ['Berner Street', 'berner-street'],
  ['Mitre Square', 'mitre-square'],
  ['Goulston Street', 'goulston-street'],
  ['Dorset Street', 'dorset-street'],
  ['George Lusk', 'george-lusk'],
  ['vigilance committee', 'vigilance-committee'],
  ['Sir Charles Warren', 'charles-warren'],
  ['Melville Macnaghten', 'melville-macnaghten'],
  ['Montague Druitt', 'montague-druitt'],
  ['Aaron Kosminski', 'aaron-kosminski'],
  ['Walter Sickert', 'walter-sickert'],
  ['Francis Tumblety', 'francis-tumblety'],
  ['Hallie Rubenhold', 'hallie-rubenhold'],
  ['Dear Boss', 'dear-boss'],
  ['From hell', 'from-hell'],
];
