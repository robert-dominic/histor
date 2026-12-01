// scripts/check-content.mjs
// `npm run content:check`, and the Kiro hook in .kiro/hooks/content-check.json (it runs whenever the agent saves a
// file under docs/content/). Checks every docs/content/<case>/files.md and legends.md. Files need their four sections,
// valid tags and known theory names; legends need their numbered title, italic source line, full retelling and one
// "The record:" correction. An empty document is skipped. Every run
// appends one line to .kiro/hooks/content-check.log, so you can see the hook fire; problems go to stderr and the exit
// code is 1. CONTENT_DIR overrides the folder (for tests).
import { appendFileSync, existsSync, mkdirSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const { checkFilesDoc, parseFilesDoc } = await import('../src/lib/files-doc.ts');
const { checkLegendsDoc, parseLegendsDoc } = await import('../src/lib/legends-doc.ts');

// The hook passes the event as JSON on stdin (with the saved file's path); a plain run has none.
let saved = '';
if (!process.stdin.isTTY) {
  try {
    const input = readFileSync(0, 'utf8').trim();
    if (input !== '') {
      const event = JSON.parse(input);
      saved = event?.tool_input?.path ?? event?.path ?? event?.file_path ?? event?.filePath ?? '';
    }
  } catch {
    // Not JSON: a plain run.
  }
}

const dir = process.env.CONTENT_DIR ?? join(root, 'docs', 'content');
const docs = readdirSync(dir, { withFileTypes: true })
  .filter(entry => entry.isDirectory() && (existsSync(join(dir, entry.name, 'files.md')) || existsSync(join(dir, entry.name, 'legends.md'))))
  .map(entry => ({
    name: entry.name,
    files: join(dir, entry.name, 'files.md'),
    legends: join(dir, entry.name, 'legends.md'),
  }))
  .sort((a, b) => a.name.localeCompare(b.name));
const lines = [];
let problems = 0;
for (const doc of docs) {
  const name = doc.name;
  const checked = [];
  if (existsSync(doc.files)) {
    const text = readFileSync(doc.files, 'utf8');
    const count = parseFilesDoc(text).files.length;
    if (count === 0) {
      checked.push('files skipped (no files yet)');
    } else {
      const found = checkFilesDoc(text);
      problems += found.length;
      checked.push(found.length === 0 ? `${count} files, all sound` : `${found.length} files problem(s)\n  ${found.join('\n  ')}`);
    }
  }
  if (existsSync(doc.legends)) {
    const text = readFileSync(doc.legends, 'utf8');
    const count = parseLegendsDoc(text).length;
    if (count === 0) {
      checked.push('legends skipped (no legends yet)');
    } else {
      const found = checkLegendsDoc(text);
      problems += found.length;
      checked.push(found.length === 0 ? `${count} legends, all sound` : `${found.length} legends problem(s)\n  ${found.join('\n  ')}`);
    }
  }
  lines.push(`${name}: ${checked.join('; ')}`);
}
const stamp = new Date().toISOString();
const summary = `${stamp} content check${saved ? ` (saved: ${relative(root, resolve(root, saved))})` : ''}: ${problems === 0 ? 'OK' : `${problems} problem(s)`}`;
const logDir = join(root, '.kiro', 'hooks');
mkdirSync(logDir, { recursive: true });
appendFileSync(join(logDir, 'content-check.log'), `${summary}\n${lines.map(line => `  ${line}`).join('\n')}\n`);
if (problems === 0) {
  console.log(`${summary}\n${lines.join('\n')}`);
} else {
  console.error(`${summary}\n${lines.join('\n')}`);
  process.exit(1);
}
