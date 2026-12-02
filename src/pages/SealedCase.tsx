// src/pages/SealedCase.tsx
// /case/<id> for a case still sealed: the 404's dark page, grain and header, and a case card with the case's own title
// and years under a red SEALED stamp, one line, and a stamp button back to the archive. The ghost peeks in once, as on
// the 404 (GhostPeekOnce). Everything shown comes from the registry; nothing here names a case.
import { useNavigate } from 'react-router-dom';
import CaseCard from '@/components/CaseCard';
import StampButton from '@/components/StampButton';
import GhostPeekOnce from '@/features/dread/GhostPeekOnce';
import LandingHeader from '@/features/landing/LandingHeader';

/** The one line under the title. */
export const SEALED_LINE = "This case hasn't been opened yet. Its files are still being gathered.";

interface SealedCaseProps {
  title: string;
  /** As the landing writes them, e.g. "1971" or "1872 – 1873". */
  years: string;
}

export default function SealedCase({ title, years }: SealedCaseProps) {
  const navigate = useNavigate();
  return (
    <>
      <LandingHeader docked plain />
      <main data-page="case" data-sealed-case="" aria-labelledby="sealed-title" className="relative grid min-h-svh place-items-center bg-night px-4 pt-28 pb-16 text-night-ink">
        <CaseCard caseNumber="SEALED FILE" wrapClassName="max-w-xl" className="flex flex-col items-start gap-5 text-ink">
          <div className="relative self-stretch py-2">
            <h1 id="sealed-title" className="font-legend text-[clamp(2.25rem,1.8rem+2.4vw,3.25rem)] leading-none">
              {title}
              <span className="sr-only">, sealed</span>
            </h1>
            <p data-sealed="years" className="mt-2 font-voice text-[0.9375rem] tracking-[0.18em] text-ink/80">
              {years}
            </p>
            {/* The red stamp, across the title and the years. */}
            <span
              aria-hidden="true"
              data-stamp="sealed-case"
              className="stamp-smudged pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 -rotate-[12deg] rounded-[0.14em] border-[0.14em] border-rust px-[0.6em] pt-[0.42em] pb-[0.28em] font-voice text-[clamp(1.75rem,1.3rem+2vw,2.75rem)] leading-none tracking-[0.18em] text-rust uppercase opacity-90 mix-blend-multiply"
            >
              Sealed
            </span>
          </div>
          <p className="font-record text-[1.1875rem] leading-[1.6] text-ink">{SEALED_LINE}</p>
          <StampButton onPress={() => navigate('/')} className="mt-2 self-center sm:self-start">
            BACK TO THE ARCHIVE
          </StampButton>
        </CaseCard>
      </main>
      <GhostPeekOnce />
    </>
  );
}
