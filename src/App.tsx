// src/App.tsx
// The router: the home page, one page per case and its investigation, and a fallback for any other address.
import { Suspense, useEffect } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import SmoothScroll from '@/app/SmoothScroll';
import Home from '@/pages/Home';
import ScrollToTop from '@/app/ScrollToTop';
import { lazyRoute, preloadRoutes } from '@/app/lazy-route';
import DevSound from '@/pages/DevSound';
import NotFound from '@/pages/NotFound';
import { startMusic, startSound } from '@/lib/sound';
import EyeWatcher from '@/features/dread/EyeWatcher';

// Everything but the landing page loads when its route is first visited.
const CaseInvestigation = lazyRoute(() => import('@/app/CaseInvestigation'));
const CaseFile = lazyRoute(() => import('@/features/board/CaseFile'));
const Desk = lazyRoute(() => import('@/features/board/Desk'));
const Report = lazyRoute(() => import('@/features/verdict/Report'));
const Verdict = lazyRoute(() => import('@/features/verdict/Verdict'));
const LegendVolume = lazyRoute(() => import('@/features/legends/LegendVolume'));
const Case = lazyRoute(() => import('@/pages/Case'));
const Credits = lazyRoute(() => import('@/pages/Credits'));
const Sources = lazyRoute(() => import('@/pages/Sources'));
const SharedResult = lazyRoute(() => import('@/pages/SharedResult'));

// Under test every page is loaded up front, so the router renders synchronously as it always has.
if (import.meta.env.MODE === 'test') {
  await preloadRoutes();
}

export default function App() {
  // The sound listens from the start, and sounds only after the first gesture (src/lib/sound). The music belongs to the
  // app, not to a page, so it carries on from page to page.
  useEffect(() => startSound(), []);
  useEffect(() => startMusic(), []);
  return (
    <SmoothScroll>
      {/* Rarely, an eye opens in a dark place, watches, blinks and closes (dread pass, 4). */}
      <EyeWatcher />
      <BrowserRouter>
        {/* Every page starts at its top (quick fixes, 2). */}
        <ScrollToTop />
        <Suspense fallback={null}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/case/:id" element={<Case />} />
          <Route path="/case/:id/legends" element={<LegendVolume />} />
          {/* Every credit, and every source, case by case (the fix list). */}
          <Route path="/credits" element={<Credits />} />
          <Route path="/sources" element={<Sources />} />
          {/* A shared result: the person's own certificate, read from the link. */}
          <Route path="/result/:caseId" element={<SharedResult />} />
          <Route path="/r/:caseId" element={<SharedResult />} />
          {/* One layout for the whole investigation, so its state carries from screen to screen. */}
          <Route element={<CaseInvestigation />}>
            {/* The desk stays on screen while a file is open: the file is shown over it. Same URLs as before. */}
            <Route path="/case/:id/files" element={<Desk />}>
              <Route path=":evidenceId" element={<CaseFile />} />
            </Route>
            <Route path="/case/:id/verdict" element={<Verdict />} />
            <Route path="/case/:id/report" element={<Report />} />
          </Route>
          {/* Every generated sound, for tuning by ear: development builds only. */}
          {import.meta.env.DEV && <Route path="/dev/sound" element={<DevSound />} />}
          <Route path="*" element={<NotFound />} />
        </Routes>
        </Suspense>
      </BrowserRouter>
    </SmoothScroll>
  );
}
