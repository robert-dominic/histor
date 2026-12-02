// The Ripper's portals: the people, places and terms that open a card, which of them have a portrait, and where the
// story and the files link to them.
import { describe, expect, test } from 'vitest';
import jackTheRipper from '../jack-the-ripper/case';
import { linkNames } from '@/lib/files-evidence';
import { parseRefs } from '@/lib/parse-refs';

const ref = (id: string) => jackTheRipper.references.find(reference => reference.id === id);
const links = (text: string) => parseRefs(text).flatMap(segment => (segment.kind === 'ref' ? [[segment.id, segment.label]] : []));

describe('the Ripper\'s portals', () => {
  test('the people, places and terms', () => {
    const byKind = (kind: string) => jackTheRipper.references.filter(reference => reference.kind === kind).map(reference => reference.id);
    expect(byKind('person')).toEqual([
      'polly-nichols', 'annie-chapman', 'elizabeth-stride', 'catherine-eddowes', 'mary-jane-kelly', 'george-lusk', 'charles-warren',
      'melville-macnaghten', 'montague-druitt', 'aaron-kosminski', 'walter-sickert', 'francis-tumblety', 'albert-victor', 'hallie-rubenhold',
    ]);
    expect(byKind('place')).toEqual(['whitechapel', 'bucks-row', 'hanbury-street', 'berner-street', 'mitre-square', 'dorset-street', 'goulston-street']);
    expect(byKind('term')).toEqual(['lodging-house', 'vigilance-committee', 'dear-boss', 'from-hell', 'shawl']);
  });

  test('portraits only for Warren, Macnaghten, Druitt and Sickert: none for the women, none for Kosminski', () => {
    expect(jackTheRipper.references.filter(reference => reference.image !== undefined).map(reference => reference.id)).toEqual([
      'charles-warren', 'melville-macnaghten', 'montague-druitt', 'walter-sickert',
    ]);
    expect(ref('aaron-kosminski')!.profile.join(' ')).toMatch(/No photograph or portrait of him is known/);
  });

  test('every portal has a short profile and a source the case has', () => {
    const sources = new Set(jackTheRipper.sources.map(source => source.id));
    for (const reference of jackTheRipper.references) {
      expect(reference.profile.length, reference.id).toBeGreaterThan(0);
      expect(reference.profile.join(' ').length, reference.id).toBeLessThan(500);
      expect(reference.sources?.length, reference.id).toBeGreaterThan(0);
      reference.sources!.forEach(id => expect(sources.has(id), `${reference.id}: ${id}`).toBe(true));
    }
  });

  test('the shawl, in plain steps', () => {
    expect(ref('shawl')!.profile).toEqual([
      'A family story says a policeman took a silk shawl from beside Catherine Eddowes in 1888.',
      'It was sold at auction in 2007.',
      'Two stains on it were compared with living people: one with a relative of Catherine Eddowes, the other with a relative of Aaron Kosminski. Both seemed to match.',
      "But that type of DNA is shared by many people in the same family line, so it can't point to one man.",
    ]);
  });

  test('chapter 5: the doctor, the barber, the painter and the royal family open their man; the poet stays plain', () => {
    const accused = jackTheRipper.story[4].body[2];
    expect(links(accused)).toEqual([
      ['francis-tumblety', 'a doctor'],
      ['aaron-kosminski', 'a barber'],
      ['walter-sickert', 'a painter'],
      ['albert-victor', 'a member of the royal family'],
      ['shawl', "a shawl's DNA"],
    ]);
    expect(accused).toContain(', a poet, ');
  });

  test('chapter 4: "her own room" opens Dorset Street, where Miller\'s Court was', () => {
    expect(links(jackTheRipper.story[3].body[0])).toEqual([['dorset-street', 'her own room']]);
  });

  test('the story links the five women, the places, the letters and the terms', () => {
    const all = jackTheRipper.story.flatMap(section => section.body).flatMap(links).map(([id]) => id);
    for (const id of ['whitechapel', 'lodging-house', 'polly-nichols', 'annie-chapman', 'elizabeth-stride', 'catherine-eddowes', 'mary-jane-kelly',
      'bucks-row', 'hanbury-street', 'vigilance-committee', 'george-lusk', 'dear-boss', 'berner-street', 'mitre-square', 'from-hell', 'hallie-rubenhold']) {
      expect(all, id).toContain(id);
    }
  });

  test('the files open the people and places they name, and every portal is reachable from the story or the files', () => {
    const text = jackTheRipper.evidence.flatMap(e => [...e.detail, ...(e.whoSaid ?? []), ...(e.howSolid ?? [])]);
    const fromFiles = new Set(text.flatMap(links).map(([id]) => id));
    for (const id of ['goulston-street', 'charles-warren', 'melville-macnaghten', 'montague-druitt']) {
      expect(fromFiles.has(id), id).toBe(true);
    }
    const fromStory = new Set(jackTheRipper.story.flatMap(section => section.body).flatMap(links).map(([id]) => id));
    for (const reference of jackTheRipper.references) {
      expect(fromStory.has(reference.id) || fromFiles.has(reference.id), reference.id).toBe(true);
    }
  });
});

describe('linkNames', () => {
  test('links the first appearance of each name, longest first, never inside a link already placed', () => {
    expect(linkNames('Sir Charles Warren met Warren.', [['Warren', 'w'], ['Sir Charles Warren', 'scw']])).toBe('{{ref:scw|Sir Charles Warren}} met {{ref:w|Warren}}.');
    expect(linkNames('No names here.', [['Warren', 'w']])).toBe('No names here.');
  });
});
