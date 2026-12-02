// src/lib/case-files.ts
// Small helpers the investigation screens share: file numbers, labels for statuses, standings and readings,
// and which file to open next. Nothing here is about any one case.

import type { HistoriansReading } from '@/lib/case-report';
import type { Case, Evidence, EvidenceStatus, PinTarget, TheoryStanding } from '@/types/case';

/** The number on a folder, from its place in the case: 0 → "01". */
export function fileNumber(index: number): string {
  return String(index + 1).padStart(2, '0');
}

/** The stamp on a file. */
export const STATUS_LABEL: Record<EvidenceStatus, string> = {
  record: 'Record',
  disputed: 'Disputed',
  legend: 'Legend',
};

/** The stamp on a theory in the report. */
export const STANDING_LABEL: Record<TheoryStanding, string> = {
  leading: 'Leading',
  considered: 'Considered',
  rejected: 'Rejected',
};

/** How historians read a pin, in the app's voice. */
export const READING_LABEL: Record<HistoriansReading, string> = {
  agree: 'Historians agree',
  disagree: 'Historians disagree',
  'no-link': 'Historians see no link',
};

/** The label for "None of them" wherever a pin is shown. */
export const NO_THEORY = 'None of them';

/** The title of the theory a pin points to, or "None of them". */
export function pinTargetTitle(caseData: Case, target: PinTarget): string {
  if (target === 'none') {
    return NO_THEORY;
  }
  return caseData.theories.find(theory => theory.id === target)?.title ?? NO_THEORY;
}

/**
 * The next file to open: the first unopened one after `currentId` in case order, wrapping round to the start.
 * Null when every other file is open.
 */
export function nextUnopenedId(caseData: Case, opened: string[], currentId: string): string | null {
  const ids = caseData.evidence.map(evidence => evidence.id);
  const start = ids.indexOf(currentId);
  for (let step = 1; step <= ids.length; step += 1) {
    const id = ids[(start + step) % ids.length];
    if (id !== currentId && !opened.includes(id)) {
      return id;
    }
  }
  return null;
}

/** A file's own words: everything the reader can read in it. */
function fileText(file: Evidence): string {
  return [
    file.title,
    ...file.detail,
    ...(file.whoSaid ?? []),
    ...(file.howSolid ?? []),
    file.couldSupport ?? '',
    file.status === 'disputed' ? `${file.dispute.claim} ${file.dispute.challenge}` : '',
    file.status === 'legend' ? file.origin : '',
  ].join('\n');
}

/** The file numbers a file mentions in its text ("file 7", "see file 18", "(file 21)"), as positions in the case, from 0. */
export function mentionedFiles(file: Evidence): number[] {
  const numbers = [...fileText(file).matchAll(/\bfile (\d{1,3})\b/gi)].map(match => Number(match[1]) - 1);
  return [...new Set(numbers)];
}

/**
 * The files that mention each other by number, in both directions: for each file, the positions of the files it
 * mentions or that mention it. Never itself; a number with no file is left out.
 */
export function crossReferences(caseData: Case): Set<number>[] {
  const files = caseData.evidence;
  const links = files.map(() => new Set<number>());
  files.forEach((file, at) => {
    for (const other of mentionedFiles(file)) {
      if (other !== at && other >= 0 && other < files.length) {
        links[at].add(other);
        links[other].add(at);
      }
    }
  });
  return links;
}

/** The current rule: the files that share the most theories with this one (nearest first), or its neighbours. */
function sharedTheoryFiles(files: Evidence[], at: number, limit: number): Evidence[] {
  const own = new Set([...files[at].reading.supports, ...files[at].reading.weakens]);
  const scored = files
    .map((file, position) => ({ file, position, score: [...file.reading.supports, ...file.reading.weakens].filter(id => own.has(id)).length }))
    .filter(entry => entry.position !== at && entry.score > 0)
    .sort((a, b) => b.score - a.score || Math.abs(a.position - at) - Math.abs(b.position - at) || a.position - b.position)
    .slice(0, limit)
    .map(entry => entry.file);
  if (scored.length > 0) {
    return scored.sort((a, b) => files.indexOf(a) - files.indexOf(b));
  }
  return [files[at - 1], files[at + 1]].filter((file): file is Evidence => file !== undefined);
}

/**
 * The reader's "Related files". First the files this one mentions by number, or that mention it ("see file 18",
 * "(file 7)"), in the case's order; then the files that share the most theories with it (the ones it supports or
 * weakens), in the case's order; a file that points to no theory gets its neighbours there. Never the file itself,
 * never twice, at most `limit`.
 */
export function relatedFiles(caseData: Case, evidenceId: string, limit = 4): Evidence[] {
  const files = caseData.evidence;
  const at = files.findIndex(file => file.id === evidenceId);
  if (at === -1) {
    return [];
  }
  const mentioned = [...crossReferences(caseData)[at]].sort((a, b) => a - b).map(position => files[position]);
  const others = sharedTheoryFiles(files, at, limit).filter(file => !mentioned.includes(file));
  return [...mentioned, ...others].slice(0, limit);
}
