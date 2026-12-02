// src/lib/__tests__/credits-audit.test.ts
// Every image, texture, sound and music file in the app is listed on /credits with its creator and source.
import { readdirSync } from 'node:fs';
import { join, parse } from 'node:path';
import { describe, expect, test } from 'vitest';
import { exhibits } from '@/cases';
import maryCeleste from '@/cases/mary-celeste/case';
import jackTheRipper from '@/cases/jack-the-ripper/case';
import type { Case, ImageAsset } from '@/types/case';
import { APP_CREDITS, SFX_FILES, caseCredits } from '@/lib/credits';
import { GHOST_SHEET, SCARE_FACE } from '@/lib/ghost-images';
import { APP_PLAYLIST } from '@/lib/sound/app-music';

const ROOT = process.cwd();
const files = (dir: string): string[] =>
  readdirSync(join(ROOT, dir), { withFileTypes: true }).flatMap(entry => (entry.isDirectory() ? files(join(dir, entry.name)).map(name => join(entry.name, name)) : [entry.name]));
const group = caseCredits(maryCeleste);
const lines = [...group.images, ...group.sound, ...APP_CREDITS.flatMap(each => each.lines)];
const text = lines.map(line => `${line.what} ${line.credit}`).join('\n');

describe('the credits cover every file', () => {
  test('every texture, costume texture and font', () => {
    for (const name of [...files('src/landing/textures'), ...files('src/costume/textures')]) {
      const base = parse(name).name;
      // A quarter-turned copy shares its texture's credit.
      expect(text, name).toContain(base);
    }
    expect(text).toContain('Caveat');
  });

  test('the ghost\'s two pictures: every file, with its author, Pixabay and the Pixabay Content License', () => {
    const ghosts = files('public/ghost');
    expect([...ghosts].sort()).toEqual([GHOST_SHEET.peek, GHOST_SHEET.full, SCARE_FACE.flash].map(picture => picture.src.replace('/ghost/', '')).sort());
    for (const name of ghosts) {
      expect(text, name).toContain(parse(name).name);
    }
    const sheet = lines.find(line => line.what.includes('sheet-peek'))!;
    expect(sheet.what).toContain('sheet-full');
    const face = lines.find(line => line.what.includes('face-flash'))!;
    for (const [line, author] of [[sheet, 'Wolfgang Eckert'], [face, 'Pete Linforth']] as const) {
      expect(line.credit).toContain(author);
      expect(line.credit).toContain('from Pixabay');
      expect(line.credit).toContain('Pixabay Content License');
      expect(line.credit).toContain('shown in grey');
    }
    // The ghost is a picture now: no credit for one drawn in code.
    expect(text).not.toMatch(/drawn in code|inline SVG/i);
  });

  test('every sound effect', () => {
    expect([...SFX_FILES].sort()).toEqual(files('public/audio/sfx').map(name => parse(name).name).sort());
    for (const name of SFX_FILES) {
      expect(text).toContain(`Effect · ${name}`);
    }
  });

  test('every music file is in the one app playlist, and on /credits with its credit', () => {
    for (const name of files('public/audio/music')) {
      const track = APP_PLAYLIST.find(each => each.src === `/audio/music/${name}`);
      expect(track, name).toBeDefined();
      expect(track!.credit.trim(), name).not.toBe('');
      expect(text, name).toContain(track!.credit);
    }
  });

  test('every image: the case\'s own, and the sealed cases\' pictures', () => {
    const bases = new Set(files('src/cases/mary-celeste/assets/images').map(name => parse(name).name.replace(/-\d+$/, '')));
    expect(group.images.length).toBeGreaterThanOrEqual(bases.size);
    for (const line of group.images) {
      expect(line.credit.trim()).not.toBe('');
    }
    // The landing pictures: every sealed case's, and an open case's that keeps its own (the Ripper's).
    const own = exhibits.filter(exhibit => exhibit.frameImage !== undefined && !(exhibit.data?.story.some(section => section.image === exhibit.frameImage) ?? false));
    expect(files('src/landing/images')).toHaveLength(own.length);
    for (const exhibit of own) {
      expect(exhibit.frameImage?.credit.trim(), exhibit.title).toBeTruthy();
      expect(text).toContain(exhibit.frameImage!.credit);
    }
  });
});

describe('every picture a case ships is used and credited', () => {
  const usedImages = (caseData: Case): ImageAsset[] =>
    [
      caseData.hook.image,
      ...caseData.story.flatMap(section => [section.image, ...(section.laterImages ?? []).map(change => change.image)]),
      ...caseData.references.map(reference => reference.image),
      ...caseData.evidence.map(evidence => evidence.image),
    ].filter((image): image is ImageAsset => image !== undefined);

  test.each([maryCeleste, jackTheRipper])('$id: each file in its images folder is a picture of the case, credited on /credits', caseData => {
    const folder = `src/cases/${caseData.id}/assets/images`;
    const bases = new Set(files(folder).map(name => parse(name).name.replace(/-\d+$/, '')));
    const used = usedImages(caseData);
    const usedBases = new Set(used.map(image => parse(image.src).name));
    for (const base of bases) {
      expect(usedBases.has(base), `${folder}/${base}`).toBe(true);
    }
    const credited = caseCredits(caseData).images.map(line => line.credit).join('\n');
    for (const image of used) {
      expect(credited, image.src).toContain(image.credit);
    }
  });

  test('the Ripper: the reference map of 1894 is never shipped', () => {
    expect(files('src/cases/jack-the-ripper/assets/images').some(name => name.includes('map-1894'))).toBe(false);
  });
});
