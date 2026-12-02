// The archive check: features and pages are shared by every case, so none of them may name one. No source file under
// src/features or src/pages contains a case's id ("mary-celeste", "jack-the-ripper"), nor its title. A case's content
// lives in src/cases/<case-id>/ and reaches the features as data.
// Test files are left out: they exercise the features on real cases, by name.
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, test } from 'vitest';
import { registry } from '@/cases';

const sourceFiles = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap(entry => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) {
      return entry.name === '__tests__' ? [] : sourceFiles(path);
    }
    return /\.(ts|tsx|css)$/.test(entry.name) && !/\.test\.tsx?$/.test(entry.name) ? [path] : [];
  });

const files = [...sourceFiles('src/features'), ...sourceFiles('src/pages')];
const openCases = registry.filter(entry => !entry.sealed);

describe('the archive check', () => {
  test('there are feature and page files to check, and two open cases', () => {
    expect(files.length).toBeGreaterThan(50);
    expect(openCases.map(entry => entry.id)).toEqual(['mary-celeste', 'jack-the-ripper']);
  });

  test.each(['mary-celeste', 'jack-the-ripper'])('no file under src/features or src/pages contains "%s"', id => {
    const naming = files.filter(file => readFileSync(file, 'utf8').includes(id));
    expect(naming).toEqual([]);
  });

  test.each(openCases.map(entry => entry.title.replace(/^The /, '')))('no file under src/features or src/pages names "%s"', title => {
    const naming = files.filter(file => readFileSync(file, 'utf8').toLowerCase().includes(title.toLowerCase()));
    expect(naming).toEqual([]);
  });
});
