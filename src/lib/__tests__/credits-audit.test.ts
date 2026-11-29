// src/lib/__tests__/credits-audit.test.ts
// Every image, texture, sound and music file in the app is listed on /credits with its creator and source.
import { readdirSync } from 'node:fs';
import { join, parse } from 'node:path';
import { describe, expect, test } from 'vitest';
import { exhibits } from '@/cases';
import maryCeleste from '@/cases/mary-celeste/case';
import { LANDING_PLAYLIST } from '@/landing/music';
import { APP_CREDITS, SFX_FILES, caseCredits } from '@/lib/credits';
import { allStoryTracks } from '@/lib/story-music';

const ROOT = process.cwd();
const files = (dir: string): string[] =>
  readdirSync(join(ROOT, dir), { withFileTypes: true }).flatMap(entry => (entry.isDirectory() ? files(join(dir, entry.name)).map(name => join(entry.name, name)) : [entry.name]));
const group = caseCredits(maryCeleste);
const lines = [...group.images, ...group.sound, ...group.music, ...APP_CREDITS.flatMap(each => each.lines)];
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

  test('every sound effect', () => {
    expect([...SFX_FILES].sort()).toEqual(files('public/audio/sfx').map(name => parse(name).name).sort());
    for (const name of SFX_FILES) {
      expect(text).toContain(`Effect · ${name}`);
    }
  });

  test('every music file, with a credit', () => {
    const listed = [
      ...LANDING_PLAYLIST.map(track => track),
      ...allStoryTracks().map(entry => entry.track),
      ...(maryCeleste.theme.playlists?.story ?? []),
      ...(maryCeleste.theme.playlists?.desk ?? []),
    ];
    for (const name of files('public/audio/music')) {
      const track = listed.find(each => each.src === `/audio/music/${name}`);
      expect(track, name).toBeDefined();
      expect(track!.credit.trim(), name).not.toBe('');
    }
    // The desk tracks are credited under the case even while the case music is off.
    for (const track of maryCeleste.theme.playlists?.desk ?? []) {
      expect(group.music.map(line => line.what)).toContain(track.title);
    }
  });

  test('every image: the case\'s own, and the sealed cases\' pictures', () => {
    const bases = new Set(files('src/cases/mary-celeste/assets/images').map(name => parse(name).name.replace(/-\d+$/, '')));
    expect(group.images.length).toBeGreaterThanOrEqual(bases.size);
    for (const line of group.images) {
      expect(line.credit.trim()).not.toBe('');
    }
    const sealed = exhibits.filter(exhibit => exhibit.status === 'sealed');
    expect(files('src/landing/images')).toHaveLength(sealed.length);
    for (const exhibit of sealed) {
      expect(exhibit.frameImage?.credit.trim(), exhibit.title).toBeTruthy();
      expect(text).toContain(exhibit.frameImage!.credit);
    }
  });
});
