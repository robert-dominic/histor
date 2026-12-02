// src/lib/files-doc.ts
// Reads a case's files document (docs/content/<case>/files.md) and checks it. Pure: no imports, so Node can run it
// straight from a Kiro hook (scripts/check-files-doc.mjs) as well as the tests.
//
// Format: `## RECORD`, `## DISPUTED` and `## LEGEND` sections; in each, `### N. Title` files with four lines:
// **What it is:**, **Who said it, and when:**, **How solid it is:** and **Could support:**.

export type FileTag = 'record' | 'disputed' | 'legend';

export interface DocFile {
  number: number;
  tag: FileTag | null;
  title: string;
  whatItIs: string;
  whoSaid: string;
  howSolid: string;
  couldSupport: string;
}

export const FILE_SECTIONS = ['What it is', 'Who said it, and when', 'How solid it is', 'Could support'] as const;

const TAGS: Record<string, FileTag> = { RECORD: 'record', DISPUTED: 'disputed', LEGEND: 'legend' };

/** The theory names the document declares in its "Theory names used below" list. */
export function docTheoryNames(text: string): string[] {
  const start = text.indexOf('Theory names used below');
  if (start === -1) {
    return [];
  }
  const names: string[] = [];
  for (const line of text.slice(start).split('\n').slice(1)) {
    // "- **Name:** what it means", or "- **Name** (t-id)".
    const match = /^- \*\*(.+?):?\*\*/.exec(line);
    if (match === null) {
      if (names.length > 0) {
        break;
      }
      continue;
    }
    names.push(match[1]);
  }
  return names;
}

/** Every file of the document, in order, with its tag from the section it sits in. */
export function parseFilesDoc(text: string): { files: DocFile[]; missing: Map<number, string[]> } {
  const files: DocFile[] = [];
  const missing = new Map<number, string[]>();
  let tag: FileTag | null = null;
  let current: { file: DocFile; found: Set<string> } | null = null;
  const close = () => {
    if (current !== null) {
      const lacking = FILE_SECTIONS.filter(name => !current!.found.has(name));
      if (lacking.length > 0) {
        missing.set(current.file.number, [...lacking]);
      }
      files.push(current.file);
      current = null;
    }
  };
  for (const raw of text.replace(/\r/g, '').split('\n')) {
    const line = raw.trimEnd();
    const section = /^## (.+)$/.exec(line);
    if (section !== null) {
      close();
      tag = TAGS[section[1].trim().toUpperCase()] ?? null;
      continue;
    }
    const head = /^### (\d+)\. (.+)$/.exec(line);
    if (head !== null) {
      close();
      current = {
        file: { number: Number(head[1]), tag, title: head[2].trim(), whatItIs: '', whoSaid: '', howSolid: '', couldSupport: '' },
        found: new Set(),
      };
      continue;
    }
    const field = /^\*\*(.+?):\*\* ?(.*)$/.exec(line);
    if (field !== null && current !== null) {
      const name = field[1];
      const value = field[2].trim();
      const key = name === 'What it is' ? 'whatItIs' : name === 'Who said it, and when' ? 'whoSaid' : name === 'How solid it is' ? 'howSolid' : name === 'Could support' ? 'couldSupport' : null;
      if (key !== null && value !== '') {
        current.file[key] = value;
        current.found.add(name);
      }
    }
  }
  close();
  return { files, missing };
}

/** The theory names a "Could support" line lists up front ("False alarm, Alcohol fumes. …"), if it starts with a list. */
export function listedTheoryNames(couldSupport: string): string[] {
  const firstSentence = couldSupport.split(/\.\s|\.$/)[0].replace(/\([^)]*\)/g, '');
  const parts = firstSentence.split(',').map(part => part.trim()).filter(Boolean);
  const looksLikeList = parts.length > 0 && parts.every(part => part.split(/\s+/).length <= 3) && !/^None\b/.test(parts[0]);
  return looksLikeList ? parts : [];
}

/** Everything wrong with the document, one short line each (empty when it is sound). */
export function checkFilesDoc(text: string): string[] {
  const problems: string[] = [];
  const known = docTheoryNames(text);
  if (known.length === 0) {
    problems.push('No "Theory names used below" list was found.');
  }
  const { files, missing } = parseFilesDoc(text);
  if (files.length === 0) {
    problems.push('No files (### N. Title) were found.');
  }
  const seen = new Set<number>();
  files.forEach((file, index) => {
    const label = `File ${file.number} (${file.title})`;
    if (seen.has(file.number)) {
      problems.push(`${label}: the number is used twice.`);
    }
    seen.add(file.number);
    if (file.number !== index + 1) {
      problems.push(`${label}: expected number ${index + 1}.`);
    }
    if (file.tag === null) {
      problems.push(`${label}: not under a ## RECORD, ## DISPUTED or ## LEGEND heading, so it has no valid tag.`);
    }
    const lacking = missing.get(file.number);
    if (lacking !== undefined) {
      problems.push(`${label}: missing ${lacking.map(name => `"${name}"`).join(', ')}.`);
    }
    for (const name of listedTheoryNames(file.couldSupport)) {
      if (!known.includes(name)) {
        problems.push(`${label}: "${name}" is not a known theory name (${known.join(', ')}).`);
      }
    }
  });
  return problems;
}
