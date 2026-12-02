// src/features/story/ScrollStory.tsx
// The story as a page that scrolls freely: no steps, no snapping, nothing forced. Each chapter is as long as its text
// needs. Its groups of lines (the heading, then each paragraph) fade and rise in gently as they scroll into view
// (ScrollTrigger), with generous space between them. The picture, fixed behind, changes per chapter with a slow
// crossfade as that chapter scrolls in; a chapter may change its picture again at one of its steps (`laterImages`), and
// a document is shown whole on the dark (`fit: 'contain'`). A chapter's heading is written one letter at a time (the pen's sound); the
// text itself appears silently.
// After the last chapter comes the question screen (one line on black), then the closing modal (the fork).
// "Play the story" scrolls the page at a reading pace (use-scroll-player.ts); any scroll or touch pauses it.
// On a laptop the text takes the left half over a soft dark gradient into the picture; on a phone it runs the full
// width over the darkened picture. Reduced motion: everything is simply there, the picture changes with a short fade.
// The reader's place is kept in sessionStorage (story-position.ts) and put back after a reload.
// Everything shown comes from props.

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import { useGSAP } from '@gsap/react';
import Fork, { type ForkProps } from '@/features/fork/Fork';
import PortalProvider from '@/features/portals/PortalProvider';
import PortalText from '@/features/portals/PortalText';
import CentralQuestion from '@/features/story/CentralQuestion';
import ListenButton from '@/features/story/ListenButton';
import ScrollPlayControl from '@/features/story/ScrollPlayControl';
import StoryRail from '@/features/story/StoryRail';
import VoyageChart from '@/features/story/VoyageChart';
import { useScrollPlayer, type VoiceLead, type VoiceUnit } from '@/features/story/use-scroll-player';
import { dayNightStep, imageGrade } from '@/lib/day-night';
import { imageSources } from '@/lib/image-sources';
import { MOTION, MOTION_QUERIES, STEP, tween } from '@/lib/motion';
import { pauseSmoothScroll, resumeSmoothScroll, jumpToY, scrollToY } from '@/lib/smooth-scroll';
import { SCROLL_PACE } from '@/lib/story-pages';
import { emitStoryEvent } from '@/lib/story-events';
import { weightedPieces } from '@/lib/story-emphasis';
import { savePosition, type StoryPosition } from '@/lib/story-position';
import { buildRoute } from '@/lib/voyage-chart';
import { questionLines } from '@/lib/phrases';
import ScrollCue from '@/components/ScrollCue';
import { narrator } from '@/lib/sound';
import { VOICE_LIBRARY } from '@/lib/voice-library';
import { useReducedMotion } from '@/lib/use-reduced-motion';
import type { Narration, Reference, Source, StorySection, Voyage } from '@/types/case';

gsap.registerPlugin(useGSAP, SplitText);

interface ScrollStoryProps {
  caseId: string;
  story: StorySection[];
  centralQuestion?: string;
  centralQuestionEmphasis?: string[];
  centralQuestionLines?: string[];
  centralQuestionNarration?: Narration;
  references: Reference[];
  sources: Source[];
  voyage?: Voyage;
  /** The closing modal, after the question. */
  fork?: Pick<ForkProps, 'fork' | 'caseNumber' | 'filesHref' | 'legendsHref'>;
  /** The reader chose "Play the story" and the hook has gone: the page starts scrolling by itself (a new token each time). */
  autoplay?: { token: number } | null;
  /** After a reload: put the reader back where they were. */
  restore?: StoryPosition | null;
}

/** The text column: the left half on a laptop, the whole width on a phone. */
const COLUMN =
  'flex flex-col gap-[clamp(4rem,14svh,9rem)] px-6 sm:px-10 lg:w-[54%] lg:pr-[clamp(2.5rem,5vw,6rem)] lg:pl-[clamp(3.5rem,7vw,7rem)]';

/** One line of a paragraph, its weighted phrases a little brighter. */
function Line({ text, emphasis }: { text: string; emphasis: string[] }) {
  return (
    <span className="block">
      {weightedPieces(text, emphasis).map((piece, index) =>
        piece.weighted ? (
          <span key={index} data-story="weighted" className="text-night-ink [text-shadow:0_0_18px_rgb(230_225_211/0.25)]">
            <PortalText text={piece.text} />
          </span>
        ) : (
          <PortalText key={index} text={piece.text} />
        )
      )}
    </span>
  );
}

/** The closing modal opens this long after the question's clip ends ("Play the story"). */
const QUESTION_OPEN_DELAY = 1.5;
/** "Read at my own pace": the question must have been fully on screen this long before a scroll opens the modal. */
const QUESTION_ARM_DELAY = 1;

export default function ScrollStory({
  caseId,
  story,
  centralQuestion,
  centralQuestionEmphasis,
  centralQuestionLines,
  centralQuestionNarration,
  references,
  sources,
  voyage,
  fork,
  autoplay = null,
  restore = null,
}: ScrollStoryProps) {
  const rootRef = useRef<HTMLElement>(null);
  const questionRef = useRef<HTMLDivElement>(null);
  const count = story.length;
  const reducedMotion = useReducedMotion();
  const canAnimate = typeof window !== 'undefined' && typeof window.matchMedia === 'function';
  const lines = useMemo(() => (centralQuestion === undefined ? [] : questionLines(centralQuestion, centralQuestionLines)), [centralQuestion, centralQuestionLines]);
  const hasQuestion = lines.length > 0;
  const route = useMemo(() => buildRoute(voyage, story), [voyage, story]);
  const railLabels = useMemo(() => [...story.map(section => section.heading), ...(hasQuestion ? ['The question'] : [])], [story, hasQuestion]);
  const grades = useMemo(() => story.map((_, index) => imageGrade(index, count)), [story, count]);
  /** Every picture of the story, in order: each chapter's own, then its later ones, each from its step. */
  const pictureList = useMemo(
    () =>
      story.flatMap((section, chapter) => [
        { key: section.id, chapter, fromStep: 0, image: section.image, darker: false },
        ...(section.laterImages ?? []).map(change => ({
          key: `${section.id}-${change.fromStep}`,
          chapter,
          fromStep: change.fromStep,
          image: change.image as StorySection['image'],
          darker: change.darker === true,
        })),
      ]),
    [story]
  );

  /** The chapter on screen (the question is `count`). */
  const [tick, setTick] = useState(0);
  const [forkOpen, setForkOpen] = useState(false);
  /** The question's line has played: its way on shows. */
  const [questionPlayed, setQuestionPlayed] = useState(false);
  /** The reader closed the modal on the question: it does not open by itself again until they leave and return. */
  const dismissedRef = useRef(false);
  const forkOpenRef = useRef(false);
  const holdTimer = useRef<gsap.core.Tween | null>(null);
  const armTimer = useRef<gsap.core.Tween | null>(null);
  /** The question is on screen and has played; read mode: it has been fully in view for 1s, so a scroll opens the modal. */
  const questionOn = useRef(false);
  const armed = useRef(false);
  const hasFork = fork !== undefined;

  const openFork = useCallback(() => {
    if (hasFork) {
      forkOpenRef.current = true;
      setForkOpen(true);
    }
  }, [hasFork]);

  const questionTop = useCallback(() => {
    const el = questionRef.current;
    return el === null ? Math.max(0, document.documentElement.scrollHeight - window.innerHeight) : el.getBoundingClientRect().top + window.scrollY;
  }, []);
  // The narration (public/audio/voice, `npm run voice:generate`): a clip per chapter title and per step, and the question's.
  // A chapter whose recording did not match its steps has none (the library holds [] for it).
  const voiceClips = useMemo(() => {
    const library = VOICE_LIBRARY[caseId];
    return story.map((section, index) => ({
      title: library?.title[index] || null,
      steps: section.body.map((_, step) => (library?.steps[index]?.length === section.body.length ? library.steps[index][step] : null)),
    }));
  }, [caseId, story]);
  const questionClip = VOICE_LIBRARY[caseId]?.question ?? null;
  const hasVoice = useMemo(() => voiceClips.some(chapter => chapter.title !== null || chapter.steps.some(Boolean)) || questionClip !== null, [voiceClips, questionClip]);
  // "Play the story" with the voice: a chapter whose turn has not come keeps its title and text hidden (`held`).
  const gateRef = useRef({ on: false, released: new Set<number>(), held: new Map<number, (() => void)[]>() });
  const voice = useMemo<VoiceLead | undefined>(
    () =>
      hasVoice
        ? {
            narrator,
            gate: {
              begin: chapter => {
                const gate = gateRef.current;
                gate.on = true;
                gate.released = new Set(Array.from({ length: chapter + 1 }, (_, at) => at));
              },
              release: chapter => {
                const gate = gateRef.current;
                gate.released.add(chapter);
                const held = gate.held.get(chapter) ?? [];
                gate.held.delete(chapter);
                held.forEach(reveal => reveal());
              },
              end: () => {
                const gate = gateRef.current;
                gate.on = false;
                const held = [...gate.held.values()].flat();
                gate.held.clear();
                held.forEach(reveal => reveal());
              },
            },
            units: () =>
              [...(rootRef.current?.querySelectorAll<HTMLElement>('[data-voice-unit]') ?? [])].map<VoiceUnit>(element => ({
                element,
                src: element.dataset.voiceSrc ?? null,
                chapter: Number(element.dataset.voiceChapter ?? 0),
              })),
          }
        : undefined,
    [hasVoice]
  );
  const player = useScrollPlayer(
    !reducedMotion && canAnimate,
    questionTop,
    () => {
      if (!hasQuestion) {
        openFork();
      }
    },
    voice
  );
  const { playingNow } = player;
  const { play: startPlaying, pause: pausePlaying } = player;

  // "Play the story": once the hook has gone, the page starts to scroll by itself.
  const autoplayToken = autoplay?.token;
  useEffect(() => {
    if (autoplayToken !== undefined) {
      startPlaying();
    }
  }, [autoplayToken, startPlaying]);

  // The case header shows the title once the story is up.
  useEffect(() => {
    const bar = document.querySelector<HTMLElement>('[data-case-header="bar"]');
    if (bar === null) {
      return;
    }
    if (!canAnimate) {
      bar.style.opacity = '1';
      return;
    }
    const tweenOn = gsap.to(bar, { opacity: 1, ...tween('hover'), overwrite: true });
    return () => {
      tweenOn.kill();
    };
  }, [canAnimate]);

  // The sky around the page (and its scrollbar gutter) follows the chapter on screen: day into night.
  useEffect(() => {
    const html = document.documentElement;
    const before = html.style.backgroundColor;
    html.style.backgroundColor = dayNightStep(Math.min(tick, count - 1), count).background;
    return () => {
      html.style.backgroundColor = before;
    };
  }, [tick, count]);

  // The question screen: "Play the story" opens the closing modal 1.5s after the question's clip; "Read at my own
  // pace" opens it on the next scroll down, swipe up or PageDown once the question has been fully on screen for 1s.
  // While the closing modal is open the page does not scroll; the page's own play stops.
  useEffect(() => {
    if (!forkOpen) {
      return;
    }
    pausePlaying();
    const html = document.documentElement;
    const overflow = html.style.overflow;
    html.style.overflow = 'hidden';
    pauseSmoothScroll();
    return () => {
      html.style.overflow = overflow;
      resumeSmoothScroll();
    };
  }, [forkOpen, pausePlaying]);

  // The reader's place, saved as they scroll (and when the page goes), for a reload.
  useEffect(() => {
    const root = rootRef.current;
    if (root === null) {
      return;
    }
    const measure = (): StoryPosition | null => {
      const parts = [...root.querySelectorAll<HTMLElement>('[data-story="chapter"]')];
      if (questionRef.current !== null) {
        parts.push(questionRef.current);
      }
      for (let index = 0; index < parts.length; index += 1) {
        const rect = parts[index].getBoundingClientRect();
        if (rect.top <= 1 && rect.bottom > 1) {
          return { chapter: index, fraction: Math.min(1, Math.max(0, -rect.top / Math.max(1, rect.height))) };
        }
      }
      return null;
    };
    const save = () => {
      const position = measure();
      if (position !== null) {
        savePosition(caseId, position);
      }
    };
    let timer: number | undefined;
    const onScroll = () => {
      if (timer === undefined) {
        timer = window.setTimeout(() => {
          timer = undefined;
          save();
        }, SCROLL_PACE.positionEveryMs);
      }
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('pagehide', save);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('pagehide', save);
      window.clearTimeout(timer);
    };
  }, [caseId]);

  // After a reload: back to the exact place, once the layout is known (and again when the fonts have come in).
  const restoredRef = useRef(false);
  useEffect(() => {
    const root = rootRef.current;
    if (restore === null || root === null || restoredRef.current) {
      return;
    }
    restoredRef.current = true;
    const place = () => {
      const parts = [...root.querySelectorAll<HTMLElement>('[data-story="chapter"]')];
      if (questionRef.current !== null) {
        parts.push(questionRef.current);
      }
      const part = parts[Math.min(restore.chapter, parts.length - 1)];
      if (part === undefined) {
        return;
      }
      const rect = part.getBoundingClientRect();
      jumpToY(rect.top + window.scrollY + restore.fraction * rect.height);
      if (canAnimate) {
        ScrollTrigger.update();
      }
    };
    place();
    void document.fonts?.ready.then(place);
  }, [restore, canAnimate]);

  // ---- Motion: groups rising in, headings written, the picture crossfade, the chart, the question.
  useGSAP(
    () => {
      const root = rootRef.current;
      if (root === null || !canAnimate) {
        return;
      }
      // Registered here, not at load: it needs matchMedia, which a browser without it (or a test) lacks.
      gsap.registerPlugin(ScrollTrigger);
      const mm = gsap.matchMedia();
      mm.add(MOTION_QUERIES, context => {
        const reduced = context.conditions?.reduced === true;
        const all = (selector: string, parent: Element = root) => [...parent.querySelectorAll<HTMLElement>(selector)];
        const cleanups: (() => void)[] = [];
        const pictures = all('[data-story="picture"]');
        const articles = all('[data-story="chapter"]');
        cleanups.push(() => gateRef.current.held.clear());

        // The picture: a slow crossfade to the chapter's own, or to the later picture whose step the reader has reached.
        let shown = -1;
        const stepAt = (chapter: number, step: number) =>
          articles[chapter]?.querySelector<HTMLElement>(`[data-story-step="${step}"]`) ?? null;
        /** The picture for a chapter (the question: the last picture of all). */
        const pictureFor = (chapter: number) => {
          if (chapter >= count) {
            return pictures.length - 1;
          }
          let found = -1;
          pictures.forEach((picture, at) => {
            if (Number(picture.dataset.chapter) !== chapter) {
              return;
            }
            const step = Number(picture.dataset.fromStep ?? 0);
            const element = step === 0 ? null : stepAt(chapter, step);
            if (step === 0 || (element !== null && element.getBoundingClientRect().top <= window.innerHeight * 0.6)) {
              found = at;
            }
          });
          return found === -1 ? Math.min(chapter, pictures.length - 1) : found;
        };
        const showPicture = (index: number) => {
          const target = Math.min(index, pictures.length - 1);
          if (target === shown) {
            return;
          }
          const first = shown === -1;
          shown = target;
          pictures.forEach((picture, at) => {
            gsap.to(picture, {
              opacity: at === target ? 1 : 0,
              ...tween('scroll.picture'),
              duration: first ? 0 : reduced ? SCROLL_PACE.crossfadeReduced : tween('scroll.picture').duration,
              overwrite: 'auto',
            });
            picture.toggleAttribute('inert', at !== target);
          });
        };

        // The small chart: the voyage drawn as far as the chapter on screen.
        const chart = root.querySelector<HTMLElement>('[data-chart="frame"][data-variant="live"]');
        const reveals = chart === null ? [] : all('[data-chart="reveal"]', chart);
        const ship = chart?.querySelector('[data-chart="ship"]') ?? null;
        // A point is a dot on the chart and, when the case magnifies its area, a second dot in the inset.
        const dots = new Map<string | undefined, HTMLElement[]>();
        (chart === null ? [] : all('[data-chart="point"], [data-chart="inset-point"]', chart)).forEach(dot => {
          dots.set(dot.dataset.id, [...(dots.get(dot.dataset.id) ?? []), dot]);
        });
        const drawChart = (chapter: number) => {
          let shipAt: { x: number; y: number } | null = null;
          route.segments.forEach((segment, index) => {
            const reveal = reveals[index];
            if (reveal === undefined) {
              return;
            }
            const drawn = segment.to.chapterIndex <= chapter;
            gsap.to(reveal, { attr: { 'stroke-dashoffset': drawn ? 0 : 1 }, ...tween('scroll.chart'), duration: reduced ? 0 : tween('scroll.chart').duration, overwrite: 'auto' });
            const dot = dots.get(segment.to.id);
            if (dot !== undefined) {
              gsap.to(dot, { opacity: drawn ? 1 : 0, ...tween('hover'), duration: reduced ? 0 : tween('hover').duration, overwrite: 'auto' });
            }
            if (drawn) {
              shipAt = segment.to;
            }
          });
          // A street map has no route: each point is marked once the story reaches its chapter.
          if (route.style === 'streets') {
            route.points.forEach(point => {
              const dot = dots.get(point.id);
              if (dot !== undefined) {
                gsap.to(dot, { opacity: point.chapterIndex <= chapter ? 1 : 0, ...tween('hover'), duration: reduced ? 0 : tween('hover').duration, overwrite: 'auto' });
              }
            });
          }
          const at = shipAt as { x: number; y: number } | null;
          if (at !== null) {
            ship?.setAttribute('transform', `translate(${at.x} ${at.y})`);
          }
        };
        if (chart !== null) {
          chart.dataset.visible = 'true';
        }

        const activate = (index: number) => {
          setTick(index);
          showPicture(pictureFor(index));
          drawChart(Math.min(index, count - 1));
          if (index < count) {
            // Leaving the question (or entering a chapter) lets the question's loop go.
            emitStoryEvent({ type: 'chapter-enter', chapter: story[index].id, direction: 'forward' });
          }
        };
        showPicture(0);
        drawChart(0);

        // A later picture takes over as its step reaches the same line a chapter does, and gives way on the way back.
        pictures.forEach((picture, at) => {
          const step = Number(picture.dataset.fromStep ?? 0);
          const chapter = Number(picture.dataset.chapter);
          const element = step === 0 ? null : stepAt(chapter, step);
          if (element === null) {
            return;
          }
          cleanups.push(
            ScrollTrigger.create({
              trigger: element,
              start: 'top 60%',
              onEnter: () => showPicture(at),
              onLeaveBack: () => showPicture(pictureFor(chapter)),
            }).kill
          );
        });

        articles.forEach((article, index) => {
          cleanups.push(
            ScrollTrigger.create({
              trigger: article,
              start: 'top 60%',
              end: 'bottom 60%',
              onToggle: self => self.isActive && activate(index),
            }).kill
          );

          // The groups of lines rise in as they come into view. The heading is written, letter by letter.
          all('[data-story="group"]', article).forEach(group => {
            if (reduced) {
              return;
            }
            const heading = group.querySelector<HTMLElement>('[data-story="heading"]');
            let letters: HTMLElement[] = [];
            let split: SplitText | null = null;
            if (heading !== null) {
              split = SplitText.create(heading, { type: 'words,chars' });
              letters = split.chars as HTMLElement[];
              gsap.set(letters, { opacity: 0 });
              cleanups.push(() => split?.revert());
            }
            gsap.set(group, { opacity: 0, y: MOTION['scroll.group'].y });
            const trigger = ScrollTrigger.create({
              trigger: group,
              start: 'top 88%',
              once: true,
              onEnter: () => {
                const reveal = () => {
                  gsap.to(group, { opacity: 1, y: 0, ...tween('scroll.group') });
                  if (letters.length > 0) {
                    const writing = gsap.timeline({ delay: 0.25 });
                    letters.forEach((letter, at) => {
                      writing.set(letter, { opacity: 1 }, at * SCROLL_PACE.headingLetter);
                      writing.call(emitStoryEvent, [{ type: 'pen' }], at * SCROLL_PACE.headingLetter);
                    });
                    cleanups.push(() => writing.kill());
                  }
                };
                const gate = gateRef.current;
                if (gate.on && !gate.released.has(index)) {
                  gate.held.set(index, [...(gate.held.get(index) ?? []), reveal]);
                } else {
                  reveal();
                }
              },
            });
            cleanups.push(() => trigger.kill());
          });
        });

        // The question: its line comes in once, is held, then the closing modal opens.
        const question = questionRef.current;
        if (question !== null) {
          const phrases = all('[data-story="phrase"]', question);
          if (!reduced) {
            gsap.set(phrases, { opacity: 0, y: MOTION['scroll.question'].y });
          }
          // Read mode: fully on screen for 1s arms the next scroll. No timer opens anything.
          const checkFull = () => {
            if (!questionOn.current || playingNow()) {
              return;
            }
            const rect = question.getBoundingClientRect();
            const full = rect.top <= 2 && rect.bottom >= window.innerHeight - 2;
            if (!full) {
              armTimer.current?.kill();
              armTimer.current = null;
              armed.current = false;
            } else if (armTimer.current === null && !armed.current) {
              armTimer.current = gsap.delayedCall(QUESTION_ARM_DELAY, () => {
                armed.current = true;
              });
            }
          };
          const advance = () => {
            if (armed.current && questionOn.current && !playingNow() && !forkOpenRef.current && !dismissedRef.current) {
              openFork();
            }
          };
          let touchY: number | null = null;
          const onWheel = (event: WheelEvent) => event.deltaY > 0 && advance();
          const onKey = (event: KeyboardEvent) => event.key === 'PageDown' && advance();
          const onTouchStart = (event: TouchEvent) => {
            touchY = event.touches[0]?.clientY ?? null;
          };
          const onTouchMove = (event: TouchEvent) => {
            const y = event.touches[0]?.clientY;
            if (touchY !== null && y !== undefined && touchY - y > 20) {
              advance();
            }
          };
          window.addEventListener('scroll', checkFull, { passive: true });
          window.addEventListener('wheel', onWheel, { passive: true });
          window.addEventListener('keydown', onKey);
          window.addEventListener('touchstart', onTouchStart, { passive: true });
          window.addEventListener('touchmove', onTouchMove, { passive: true });
          cleanups.push(() => {
            window.removeEventListener('scroll', checkFull);
            window.removeEventListener('wheel', onWheel);
            window.removeEventListener('keydown', onKey);
            window.removeEventListener('touchstart', onTouchStart);
            window.removeEventListener('touchmove', onTouchMove);
            armTimer.current?.kill();
            armTimer.current = null;
            armed.current = false;
          });
          const play = () => {
            activate(count);
            phrases.forEach((phrase, at) => {
              if (reduced) {
                gsap.set(phrase, { opacity: 1 });
              } else {
                gsap.to(phrase, { opacity: 1, y: 0, ...tween('scroll.question'), delay: at * STEP.base });
              }
              emitStoryEvent({ type: 'question-line', index: at, direction: 'forward' });
            });
            setQuestionPlayed(true);
            questionOn.current = true;
            holdTimer.current?.kill();
            armTimer.current?.kill();
            armed.current = false;
            if (playingNow()) {
              // "Play the story": the question is read aloud; 1.5s after the clip the modal opens by itself.
              const spoken = questionClip !== null ? narrator.play(questionClip) : null;
              const opens = () => {
                if (questionOn.current && !forkOpenRef.current && !dismissedRef.current) {
                  openFork();
                }
              };
              if (spoken !== null && narrator.current(questionClip as string) !== null) {
                void spoken.then(() => {
                  if (questionOn.current) {
                    holdTimer.current = gsap.delayedCall(QUESTION_OPEN_DELAY, opens);
                  }
                });
              } else {
                holdTimer.current = gsap.delayedCall(tween('scroll.question').duration + phrases.length * STEP.base + QUESTION_OPEN_DELAY, opens);
              }
            } else {
              checkFull();
            }
          };
          const trigger = ScrollTrigger.create({
            trigger: question,
            start: 'top 40%',
            onEnter: play,
            onLeaveBack: () => {
              holdTimer.current?.kill();
              armTimer.current?.kill();
              armTimer.current = null;
              armed.current = false;
              questionOn.current = false;
              dismissedRef.current = false;
              setQuestionPlayed(false);
              if (!reduced) {
                gsap.set(phrases, { opacity: 0, y: MOTION['scroll.question'].y });
              }
            },
          });
          cleanups.push(() => trigger.kill());
          if (trigger.isActive || trigger.progress > 0) {
            play();
          }
        }

        // The page's height changes after the triggers are measured (the fonts arriving, headings re-wrapping). Without
        // a new measure the question's start can lie past the end of the page and never be reached.
        if (typeof ResizeObserver === 'function') {
          const resized = new ResizeObserver(() => ScrollTrigger.refresh());
          resized.observe(root);
          cleanups.push(() => resized.disconnect());
        }

        return () => {
          holdTimer.current?.kill();
          cleanups.forEach(cleanup => cleanup());
        };
      });
      return () => mm.revert();
    },
    { scope: rootRef, dependencies: [story, route, count, canAnimate, openFork, questionClip, playingNow] }
  );

  const jumpToTick = (target: number) => {
    pausePlaying();
    const root = rootRef.current;
    const part =
      target >= count ? questionRef.current : root?.querySelectorAll<HTMLElement>('[data-story="chapter"]')[target];
    if (part == null) {
      return;
    }
    const y = part.getBoundingClientRect().top + window.scrollY;
    if (reducedMotion || !canAnimate) {
      jumpToY(y);
    } else {
      scrollToY(y, { ease: tween('layout').ease, duration: STEP.scene });
    }
  };

  return (
    <PortalProvider references={references} sources={sources} onOpen={pausePlaying}>
      <section
        ref={rootRef}
        aria-label="The story"
        data-story="root"
        data-mode="scroll"
        data-tone="night-ink"
        className="relative bg-night"
      >
        {/* The pictures, fixed behind the text: the chapter's own fades in over the one before. */}
        <div data-story="pictures" className="fixed inset-0 z-0 bg-night">
          {pictureList.map((picture, index) => {
            const image = picture.image;
            const sources = image === undefined ? null : imageSources(image.src);
            const grade = grades[picture.chapter];
            return (
              <figure
                key={picture.key}
                data-story="picture"
                data-index={index}
                data-chapter={picture.chapter}
                data-from-step={picture.fromStep}
                data-fit={image?.fit ?? 'cover'}
                className="absolute inset-0 m-0 overflow-hidden"
                style={index === 0 ? undefined : { opacity: 0 }}
              >
                {image !== undefined && (
                  <>
                    <img
                      src={image.src}
                      srcSet={sources?.srcSet}
                      sizes={sources?.srcSet === undefined ? undefined : sources.sizes}
                      alt={image.alt}
                      loading={index < 2 ? 'eager' : 'lazy'}
                      decoding="async"
                      draggable={false}
                      className={
                        image.fit === 'contain'
                          ? 'h-full w-full object-contain object-center p-[6svh] lg:object-[88%_center] lg:py-[calc(var(--case-header)+4svh)] lg:pr-[6vw] lg:pl-[46%]'
                          : 'h-full w-full object-cover object-[70%_center]'
                      }
                      style={{ filter: grade.filter }}
                    />
                    <div aria-hidden="true" className="absolute inset-0 bg-ghost-night mix-blend-color" style={{ opacity: grade.tint }} />
                    {picture.darker && <div aria-hidden="true" data-story="darker" className="absolute inset-0 bg-night/60" />}
                    {image.caption !== undefined && (
                      <p className="absolute top-[calc(var(--case-header)+0.75rem)] right-4 max-w-[40%] rounded-[2px] bg-night/85 px-2 py-1 font-voice text-[0.75rem] tracking-[0.06em] text-night-ink max-lg:hidden">
                        {image.caption}
                      </p>
                    )}
                  </>
                )}
              </figure>
            );
          })}
          {/* The text's own dark: a soft gradient from the left over the picture on a laptop; the whole picture, darkened, on a phone. */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-night/80 lg:bg-[linear-gradient(to_right,rgb(13_19_23/0.96)_0%,rgb(13_19_23/0.9)_46%,rgb(13_19_23/0.55)_58%,rgb(13_19_23/0)_76%)]"
          />
        </div>

        {story.map((section, index) => {
          const headingId = `story-${section.id}`;
          const emphasis = section.emphasis ?? [];
          return (
            <article
              key={section.id}
              data-story="chapter"
              data-chapter={section.id}
              data-index={index}
              aria-labelledby={headingId}
              className="relative z-10"
            >
              <div className="min-h-svh pt-[calc(var(--case-header)+clamp(3rem,12svh,7rem))] pb-[28svh]">
              <div className={COLUMN}>
                <div
                  data-story="group"
                  data-voice-unit={hasVoice ? 'title' : undefined}
                  data-voice-chapter={index}
                  data-voice-src={voiceClips[index].title ?? undefined}
                >
                  {section.kicker !== undefined && (
                    <p data-story="kicker" className="font-voice text-[0.8125rem] tracking-[0.2em] text-ghost-night uppercase">
                      {section.kicker}
                    </p>
                  )}
                  <h2 id={headingId} className="mt-3 font-legend text-[clamp(2.5rem,1.6rem+3vw,4.5rem)] leading-[1.05] text-night-ink">
                    <span data-story="heading">{section.heading}</span>
                  </h2>
                </div>
                {section.body.map((paragraph, paragraphIndex) => (
                  <div
                    key={paragraphIndex}
                    data-story="group"
                    data-story-step={paragraphIndex}
                    data-voice-unit={hasVoice ? 'step' : undefined}
                    data-voice-chapter={index}
                    data-voice-src={voiceClips[index].steps[paragraphIndex] ?? undefined}
                    className="flex flex-col gap-[0.6em] font-record text-[1.125rem] leading-[1.7] text-pretty text-night-ink/90 lg:text-[clamp(1.375rem,1.1rem+0.5vw,1.5rem)] lg:leading-[1.75]"
                  >
                    {paragraph.split('\n').map((line, lineIndex) => (
                      <Line key={lineIndex} text={line} emphasis={emphasis} />
                    ))}
                  </div>
                ))}
                {section.narration !== undefined && (
                  <div data-story="group">
                    <ListenButton narration={section.narration} />
                  </div>
                )}
              </div>
              </div>
            </article>
          );
        })}

        {/* The question: one line on black, then the closing modal. */}
        {centralQuestion !== undefined && hasQuestion && (
          <div ref={questionRef} data-story="question-screen" className="relative z-20">
            <CentralQuestion question={centralQuestion} emphasis={centralQuestionEmphasis} lines={centralQuestionLines} narration={centralQuestionNarration} />
            {hasFork && <ScrollCue active={questionPlayed} className="absolute inset-x-0 bottom-[4svh]" />}
          </div>
        )}

        {fork !== undefined && (
          <Fork
            {...fork}
            open={forkOpen}
            onClose={() => {
              dismissedRef.current = true;
              forkOpenRef.current = false;
              setForkOpen(false);
            }}
          />
        )}

        <VoyageChart route={route} variant="live" upTo={tick} onExpand={pausePlaying} />
        <ScrollPlayControl player={player} hidden={forkOpen || tick >= count || reducedMotion || !canAnimate} />
        <StoryRail labels={railLabels} current={tick} hidden={forkOpen} onJump={jumpToTick} />
      </section>
    </PortalProvider>
  );
}

