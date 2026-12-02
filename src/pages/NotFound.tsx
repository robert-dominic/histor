// src/pages/NotFound.tsx
// Shown for any address that is not a page of the app. A case card on the dark page, stamped CASE No. 404, with one
// stamp button back to the archive. The ghost (GhostSheet, the grey sheet's head and shoulders) peeks in once from an
// edge, with the eye sound (never under reduced motion): GhostPeekOnce.
import { useNavigate } from 'react-router-dom';
import CaseCard from '@/components/CaseCard';
import StampButton from '@/components/StampButton';
import GhostPeekOnce from '@/features/dread/GhostPeekOnce';
import LandingHeader from '@/features/landing/LandingHeader';

export { PEEK_AFTER } from '@/features/dread/GhostPeekOnce';

export default function NotFound() {
  const navigate = useNavigate();
  return (
    <>
      <LandingHeader docked plain />
      <main data-page="case" aria-labelledby="not-found-title" className="relative grid min-h-svh place-items-center bg-night px-4 pt-28 pb-16 text-night-ink">
        <CaseCard caseNumber="CASE No. 404" wrapClassName="max-w-xl" className="flex flex-col items-start gap-5 text-ink">
          <h1 id="not-found-title" className="font-legend text-[clamp(2.25rem,1.8rem+2.4vw,3.25rem)] leading-none">
            Nothing on record.
          </h1>
          <p className="font-record text-[1.1875rem] leading-[1.6] text-ink">
            We searched the archive: no file, no witness, no trace of this page. Perhaps it never existed. Perhaps it was never meant to be found.
          </p>
          <StampButton onPress={() => navigate('/')} className="mt-2 self-center sm:self-start">
            RETURN TO THE ARCHIVE
          </StampButton>
        </CaseCard>
      </main>
      <GhostPeekOnce />
    </>
  );
}
