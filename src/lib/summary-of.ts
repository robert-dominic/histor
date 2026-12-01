import { firstSentence } from '@/lib/parse-refs';
import type { Evidence } from '@/types/case';

/** The first sentence of "What it is", as plain words: the slip's one-line summary. */
export function summaryOf(evidence: Evidence): string {
  return firstSentence(evidence.detail[0] ?? '');
}
