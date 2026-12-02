// src/pages/Case.tsx
// One case, looked up from the route. Entering it from anywhere else (the landing page, a link, the header) shows the
// play modal first, every time ("Play the story" / "Read at my own pace"); its click unlocks the sound, and then the
// hook plays, with sound. As the hook dissolves the story comes up under it, and "Play the story" starts it scrolling.
// A reload skips both and puts the reader back exactly where they were (src/lib/story-position.ts, sessionStorage).
// The case header shows the case's title once the story starts (ScrollStory.tsx).

import { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { InvestigationProvider } from '@/app/InvestigationProvider';
import CaseHeader, { type StoryStartState } from '@/components/CaseHeader';
import Preloader from '@/features/dread/Preloader';
import { useLoading } from '@/lib/loading';
import { loadersEnabled } from '@/lib/preloader';
import { exhibits, getCaseById } from '@/cases';
import SealedCase from '@/pages/SealedCase';
import HookScreen from '@/features/hook/HookScreen';
import PlayChoice, { type PlayMode } from '@/features/story/PlayChoice';
import ScrollStory from '@/features/story/ScrollStory';
import { clearCaseLive, isCaseReload, loadPosition, markCaseLive } from '@/lib/story-position';
import { narrator, useMusic, useQuietMusic } from '@/lib/sound';
import { hookFallbackSeconds } from '@/lib/story-pages';
import { formatCaseYears } from '@/lib/case-years';
import { emitStoryEvent } from '@/lib/story-events';
import { VOICE_LIBRARY } from '@/lib/voice-library';
import { validateCase } from '@/lib/validate-case';

export default function Case() {
  const { id } = useParams();
  const entry = getCaseById(id);
  const caseData = entry !== undefined && !entry.sealed ? entry.data : undefined;
  // Where the hook is, for this case: its dissolve into chapter 1 has begun (the story is up under it), or it has gone.
  // Keyed by case, so every case starts with its own hook. It shows on every visit: nothing is remembered.
  const [hookPhase, setHookPhase] = useState<{ visit: string; phase: 'dissolving' | 'gone' } | null>(null);
  // The sound's place: the case's story, with its hook screen (src/lib/sound).
  const ambience = caseData?.theme.ambience;
  useEffect(() => {
    emitStoryEvent({ type: 'place', place: 'story', ambience });
    return () => emitStoryEvent({ type: 'place', place: 'away' });
  }, [ambience]);
  /** The reader's choice, each time it is made: the story starts with it. */
  const [startRaw, setStart] = useState<{ mode: PlayMode; token: number; visit: string } | null>(null);
  // The header's title was clicked (review-fixes brief, 5): back to the start, which is the hook. Each visit of the page
  // (the case, and each press of the title) has its own key: the hook, the play choice and the story belong to it, so
  // pressing the title starts them over without anything having to be reset.
  const storyStart = (useLocation().state as Partial<StoryStartState> | null)?.storyStart;
  const visitKey = `${caseData?.id ?? ''}:${storyStart ?? 0}`;
  // A reload of the case's page (not an entry): no modal, no hook, back to the exact place. Read once.
  const caseId = caseData?.id;
  const [reload] = useState(() => caseId !== undefined && isCaseReload(caseId));
  const [restore] = useState(() => (reload && caseId !== undefined ? loadPosition(caseId) : null));
  const skipEntry = reload && storyStart === undefined;
  // The page is "live" while it is open: leaving it by any link makes the next arrival an entry again.
  useEffect(() => {
    if (caseId === undefined) {
      return;
    }
    markCaseLive(caseId);
    return () => clearCaseLive(caseId);
  }, [caseId]);

  const title = caseData?.title;
  const year = caseData?.year;
  const yearEnd = caseData?.yearEnd;
  const unsolved = caseData?.unsolved === true;
  /** What the case header shows: the title, the years and, for an open case, a small UNSOLVED tag. */
  const headerCard: { title: string; years: string; unsolved: boolean } | undefined =
    title === undefined || year === undefined ? undefined : { title, years: formatCaseYears(year, yearEnd), unsolved };

  // Nothing runs behind a loader (src/lib/loading.ts): the hook, the play choice and the story wait for it.
  // The page's own loader (below) says when it has gone; until then nothing starts.
  const [loaded, setLoaded] = useState(() => !loadersEnabled());
  const loading = useLoading() || !loaded;
  /** The reader's choice for this visit only. */
  const start = startRaw?.visit === visitKey ? startRaw : null;
  const hookOf = skipEntry ? 'gone' : hookPhase?.visit === visitKey ? hookPhase.phase : null;
  /** The entry gate: the play modal, before anything else, until the reader has chosen. */
  const showGate = !loading && caseData !== undefined && !skipEntry && start === null;
  /** The story is mounted once the hook starts to dissolve (it shows through), and stays. */
  const showStory = !loading && hookOf !== null;
  /** The hook is on screen from the choice until it has dissolved. */
  const showHook = !loading && caseData !== undefined && !skipEntry && start !== null && hookOf !== 'gone';
  /** "Play the story": the page scrolls by itself once the hook has gone. */
  const autoplay = start?.mode === 'play' && hookOf === 'gone' ? { token: start.token } : null;
  // The hook has sounds of its own (its narration, its tones): no music under it, in either mode. The music starts the
  // moment the story begins, on the same signal that shows the story (`hookOf` leaves null as the dissolve begins, from
  // the hook's end or its Skip), with a timer as the fallback in case that signal never comes. On a reload the hook is
  // skipped and the music asks at once, to start with the first gesture.
  const hookLines = caseData?.hook.lines.length ?? 0;
  // A clip per line, and perhaps one more for the dateline.
  const hookClips = VOICE_LIBRARY[caseData?.id ?? '']?.hook?.length ?? 0;
  const hookVoiced = hookLines > 0 && (hookClips === hookLines || hookClips === hookLines + 1);
  const hookPlaying = showHook && hookOf === null;
  const [hookOverdue, setHookOverdue] = useState<string | null>(null);
  useEffect(() => {
    if (!hookPlaying) {
      return;
    }
    let timer: ReturnType<typeof setTimeout>;
    const check = () => {
      // The voice is still speaking: the hook is running long, not stuck. Look again shortly.
      if (narrator.playing !== null) {
        timer = setTimeout(check, 1000);
        return;
      }
      setHookOverdue(visitKey);
    };
    timer = setTimeout(check, hookFallbackSeconds(hookLines, hookVoiced) * 1000);
    return () => clearTimeout(timer);
  }, [hookPlaying, hookLines, hookVoiced, visitKey]);
  const storyBegun = hookOf !== null || hookOverdue === visitKey;
  // A music page once the story has begun. Already playing (from the landing), the music fades out under the hook and
  // the same track fades back in with the story; the header's sound switch silences it with everything else. The quiet
  // hold comes first, so the story's request lands after it has been let go.
  useQuietMusic(caseData !== undefined && hookPlaying && !storyBegun);
  useMusic(caseData !== undefined && storyBegun);

  // The hook is always the first screen, on every visit and from every path. The page always opens at its top, with
  // the browser's own scroll restoration off while it is here.
  // (The browser's restoration is off for the whole app: ScrollToTop, quick fixes 2.)
  useEffect(() => {
    if ('scrollRestoration' in window.history) {
      window.history.scrollRestoration = 'manual';
    }
    window.scrollTo?.(0, 0);
  }, []);

  // The title clicked, from anywhere (the desk, a file, the verdict, the report, or already in the story): back to the
  // hook at the top. The story is taken down and drawn afresh after it, so a stage holding the screen lets go. The play
  // modal then comes after the hook, as on any visit, and only to a reader who has never chosen.
  useEffect(() => {
    if (storyStart === undefined) {
      return;
    }
    const frame = requestAnimationFrame(() => window.scrollTo?.(0, 0));
    return () => cancelAnimationFrame(frame);
  }, [storyStart]);

  // In development, check the case content and report every problem in the console.
  useEffect(() => {
    if (!import.meta.env.DEV || !caseData) {
      return;
    }
    const errors = validateCase(caseData);
    if (errors.length > 0) {
      console.error(`Case "${caseData.id}" has ${errors.length} validation error(s):`, errors);
    }
  }, [caseData]);

  if (entry === undefined) {
    return (
      <main>
        <p>Case not found</p>
        <Link to="/">Return to home</Link>
      </main>
    );
  }

  // A sealed case: its own page, in the 404's style, with its real title and years.
  if (entry.sealed) {
    return <SealedCase title={entry.title} years={exhibits.find(exhibit => exhibit.id === entry.id)?.years ?? String(entry.year)} />;
  }

  // The types say an open entry always has data. This guards against a broken registry entry at runtime.
  if (!caseData) {
    return (
      <main>
        <p>Case could not be loaded</p>
        <Link to="/">Return to home</Link>
      </main>
    );
  }


  return (
    // The key gives every case its own provider, so one case never starts with another case's investigation.
    <InvestigationProvider key={caseData.id} caseData={caseData}>
      {/* The title stays at the top for the whole page. It is hidden until the story starts (Story.tsx). */}
      {headerCard !== undefined && (
        <CaseHeader caseId={caseData.id} title={headerCard.title} years={headerCard.years} unsolved={headerCard.unsolved} startHidden soundHint={false} />
      )}
      {/* The entry gate: how to hear the story. The reader must choose; Escape means "Read at my own pace". */}
      {showGate && (
        <PlayChoice
          title={caseData.title}
          caseNumber={caseData.caseNumber}
          onChoose={mode => {
            setStart(current => ({ mode, token: (current?.token ?? 0) + 1, visit: visitKey }));
          }}
        />
      )}
      {/* "Opening the case…", only if the fonts and the first images take longer than about 400ms (landing v2 brief, 5). */}
      <Preloader label="Opening the case…" showAfterMs={400} onDone={() => setLoaded(true)} images={[(caseData.hook.image ?? caseData.story[0]?.image)?.src].filter((src): src is string => src !== undefined)} />
      {/* data-page lets the page's background (and so its scrollbar gutter) be night, like the header: index.css. */}
      <main data-page="case">
        {/* The hook: the first screen, on every visit. The story mounts under it as it dissolves. */}
        {showHook && (
          <HookScreen
            key={visitKey}
            hook={caseData.hook}
            clips={VOICE_LIBRARY[caseData.id]?.hook}
            image={caseData.hook.image ?? caseData.story[0]?.image}
            onEnded={() => setHookPhase({ visit: visitKey, phase: 'dissolving' })}
            onDone={() => setHookPhase({ visit: visitKey, phase: 'gone' })}
          />
        )}
        {showStory && (
          <div>
            <ScrollStory
              key={visitKey}
              caseId={caseData.id}
              story={caseData.story}
              centralQuestion={caseData.centralQuestion}
              centralQuestionEmphasis={caseData.centralQuestionEmphasis}
              centralQuestionLines={caseData.centralQuestionLines}
              centralQuestionNarration={caseData.centralQuestionNarration}
              references={caseData.references}
              sources={caseData.sources}
              voyage={caseData.voyage}
              autoplay={autoplay}
              restore={restore}
              fork={{
                fork: caseData.fork,
                caseNumber: caseData.caseNumber,
                filesHref: `/case/${caseData.id}/files`,
                ...(caseData.legends !== undefined && caseData.legends.length > 0 ? { legendsHref: `/case/${caseData.id}/legends` } : {}),
              }}
            />
          </div>
        )}
      </main>
    </InvestigationProvider>
  );
}
