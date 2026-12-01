import type { CertInput } from '@/lib/certificate';
import { SHARE_CASES } from '@/lib/share-cases';
import { titleFromCaseId, type SharedResult } from '@/lib/share-link';

/** The certificate's values from a shared result: the case's own title, years and theory where the catalogue has them. */
export function certificateFromShare(result: SharedResult): CertInput {
  const known = SHARE_CASES[result.caseId];
  const theory = result.theory === undefined ? undefined : known?.theories[result.theory];
  return {
    title: known?.title ?? titleFromCaseId(result.caseId),
    years: known?.years ?? '',
    rank: result.rank,
    legends: result.legends,
    verdict: theory ?? (result.against === true ? { title: '—', rejected: true } : undefined),
    name: result.name,
    date: result.date,
  };
}
