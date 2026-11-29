// src/pages/SharedResult.tsx
// A shared result's link (/result/{caseId}?n=&r=&l=&t=&d=, and /r/{caseId} the same): the person's own certificate,
// read from the link itself (src/lib/share-link.ts) and drawn on the card's canvas, with a stamp that leads to the
// case. Never the landing page. A link that is not as it must be says so and offers the archive.
import { useEffect, useMemo, useRef } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import LandingHeader from '@/features/landing/LandingHeader';
import StampButton from '@/components/StampButton';
import { certificateLabel, certificateModel, type CertInput } from '@/lib/certificate';
import { drawShareCard, loadShareCardAssets, SHARE_CARD, type ShareCardInput } from '@/lib/share-card';
import { SHARE_CASES } from '@/lib/share-cases';
import { readShareLink, titleFromCaseId, type SharedResult } from '@/lib/share-link';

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

export default function SharedResult() {
  const { caseId = '' } = useParams();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const result = useMemo(() => readShareLink(caseId, params), [caseId, params]);
  const input = useMemo(() => (result === null ? null : (certificateFromShare(result) as ShareCardInput)), [result]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (canvas === null || input === null) {
      return;
    }
    let live = true;
    drawShareCard(canvas, input);
    void loadShareCardAssets().then(() => live && drawShareCard(canvas, input));
    return () => {
      live = false;
    };
  }, [input]);

  const known = result !== null && SHARE_CASES[result.caseId] !== undefined;
  return (
    <>
      <LandingHeader docked plain />
      <main data-page="shared-result" className="grid min-h-svh place-items-center bg-night px-4 pt-24 pb-16 text-night-ink">
        {result === null || input === null ? (
          <div className="flex flex-col items-center gap-4 text-center">
            <p className="font-voice text-[1.0625rem]">This link does not hold a certificate.</p>
            <Link to="/" className="font-voice text-brass underline underline-offset-4">
              See the archive
            </Link>
          </div>
        ) : (
          <div className="flex w-full max-w-3xl flex-col items-center gap-8">
            <canvas
              ref={canvasRef}
              width={SHARE_CARD.width}
              height={SHARE_CARD.height}
              role="img"
              aria-label={certificateLabel(certificateModel(input))}
              data-shared="certificate"
              className="block aspect-[1200/630] w-full rounded-[2px] shadow-lg shadow-black/50"
            />
            <StampButton data-shared="investigate" onPress={() => navigate(known ? `/case/${result.caseId}` : '/')}>
              Investigate this case yourself
            </StampButton>
          </div>
        )}
      </main>
    </>
  );
}
