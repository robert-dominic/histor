// src/lib/files-evidence.ts
// Builds a case's evidence (its case files) and its full legends from its editorial documents
// (docs/content/<case>/files.md and legends.md, read by files-doc.ts and legends-doc.ts), so the case data carries the
// documents' words exactly. What the documents cannot say is the case's own mapping: each file's id and sources, the
// theory names' ids, and the names in the text that open a portal. Pure: nothing here is about any one case.
import { parseFilesDoc, listedTheoryNames, type DocFile } from '@/lib/files-doc';
import { parseLegendsDoc } from '@/lib/legends-doc';
import type { CaseLegend, Evidence, NonEmptyArray, Reading } from '@/types/case';

/** How a document's theory names ("Could support") map to the case's theories, and the title the board shows. */
export type TheoryNameMap = Record<string, { ids: string[]; title: string }>;

export interface FilesMapping {
  theories: TheoryNameMap;
  /** Per file, in the document's order: its id ("e-…") and its source ids. */
  files: { id: string; sources: NonEmptyArray<string> }[];
  /**
   * Names that open a portal: the first time each appears in a section of a file, it becomes {{ref:<id>|<name>}}.
   * Longer names first, so "Catherine Eddowes's apron" is not cut by "Catherine Eddowes".
   */
  links?: [name: string, refId: string][];
}

/** A file's "Could support" read as theory ids: the theories it points to, and those it argues against. */
export function readingOf(couldSupport: string, theories: TheoryNameMap): Pick<Reading, 'supports' | 'weakens'> {
  const listed = listedTheoryNames(couldSupport).flatMap(name => theories[name]?.ids ?? []);
  const against = couldSupport.startsWith('It argues against');
  const mentioned = Object.keys(theories)
    .filter(name => couldSupport.includes(name))
    .flatMap(name => theories[name].ids);
  return {
    supports: [...new Set(listed.length > 0 ? listed : against ? [] : mentioned)],
    weakens: against ? [...new Set(mentioned)] : [],
  };
}

/** The document's theory names in a line, written as the board's titles. */
function retitle(text: string, theories: TheoryNameMap): string {
  return Object.entries(theories).reduce((out, [name, { title }]) => out.split(name).join(title), text);
}

/** Wraps the first appearance of each name in portal markup, never inside markup already placed. */
export function linkNames(text: string, links: [string, string][] = []): string {
  let out = text;
  const ordered = [...links].sort((a, b) => b[0].length - a[0].length);
  for (const [name, id] of ordered) {
    // Only outside existing markup: split on it and look in the plain stretches.
    const parts = out.split(/(\{\{ref:[^}]*\}\})/);
    let done = false;
    out = parts
      .map(part => {
        if (done || part.startsWith('{{ref:')) {
          return part;
        }
        const at = part.indexOf(name);
        if (at === -1) {
          return part;
        }
        done = true;
        return `${part.slice(0, at)}{{ref:${id}|${name}}}${part.slice(at + name.length)}`;
      })
      .join('');
  }
  return out;
}

/** The first sentence of a passage: up to the first full stop followed by a space, or all of it. */
function firstSentence(text: string): string {
  const match = /^.+?[.!?](?=\s|$)/.exec(text);
  return match === null ? text : match[0];
}

function evidenceOf(file: DocFile, map: FilesMapping['files'][number], mapping: FilesMapping): Evidence {
  const link = (text: string) => linkNames(text, mapping.links);
  const couldSupport = retitle(file.couldSupport, mapping.theories);
  const base = {
    id: map.id,
    title: file.title,
    detail: [link(file.whatItIs)],
    whoSaid: [link(file.whoSaid)],
    howSolid: [link(file.howSolid)],
    couldSupport,
    sources: map.sources,
    reading: { ...readingOf(file.couldSupport, mapping.theories), note: `Could support: ${couldSupport}` },
  };
  if (file.tag === 'disputed') {
    return { ...base, status: 'disputed', dispute: { claim: firstSentence(file.whatItIs), challenge: file.howSolid } };
  }
  if (file.tag === 'legend') {
    return { ...base, status: 'legend', origin: file.whoSaid };
  }
  return { ...base, status: 'record' };
}

/** The case files of a files document, in its order. Throws if the mapping does not cover every file. */
export function evidenceFromDoc(text: string, mapping: FilesMapping): Evidence[] {
  const { files } = parseFilesDoc(text);
  if (files.length !== mapping.files.length) {
    throw new Error(`The files document has ${files.length} files; the mapping has ${mapping.files.length}.`);
  }
  return files.map((file, index) => evidenceOf(file, mapping.files[index], mapping));
}

/** The full legends of a legends document, in its order, each with its id and sources. */
export function legendsFromDoc(text: string, mapping: { id: string; sources: NonEmptyArray<string> }[]): CaseLegend[] {
  const legends = parseLegendsDoc(text);
  if (legends.length !== mapping.length) {
    throw new Error(`The legends document has ${legends.length} legends; the mapping has ${mapping.length}.`);
  }
  return legends.map((legend, index) => {
    const [first, ...rest] = legend.body;
    return {
      id: mapping[index].id,
      title: legend.title,
      asToldIn: legend.asToldIn,
      body: [first, ...rest],
      record: legend.record,
      sources: mapping[index].sources,
    };
  });
}
