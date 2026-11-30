// src/features/story/voice-highlight.ts
// The moving highlight: while a step's clip plays, its words light up one after another in time with the voice (the
// estimate is `wordStarts`, from the clip's length). The word being spoken is lit warm, the words before it a little
// dimmed. It uses the CSS Custom Highlight API, so the text and its portal triggers are never touched; a browser
// without it simply has no highlight. One animation-frame loop runs only while a clip plays.
import type { Narrator } from '@/lib/sound/narration';
import { wordAt, wordStarts } from '@/lib/voice-timing';

interface Word {
  node: Text;
  from: number;
  to: number;
  text: string;
}

interface HighlightRegistry {
  set(name: string, highlight: unknown): void;
  delete(name: string): void;
}

const NOW = 'voice-now';
const READ = 'voice-read';

function registry(): { highlights: HighlightRegistry; Highlight: new (...ranges: Range[]) => unknown } | null {
  const css = (globalThis as { CSS?: { highlights?: HighlightRegistry } }).CSS;
  const Highlight = (globalThis as { Highlight?: new (...ranges: Range[]) => unknown }).Highlight;
  return css?.highlights === undefined || Highlight === undefined ? null : { highlights: css.highlights, Highlight };
}

/** The words of an element, in reading order, with where each sits in its text node. */
export function wordsOf(container: HTMLElement): Word[] {
  const words: Word[] = [];
  const walker = document.createTreeWalker(container, NodeFilter.SHOW_TEXT);
  for (let node = walker.nextNode(); node !== null; node = walker.nextNode()) {
    const text = node as Text;
    for (const match of text.data.matchAll(/\S+/g)) {
      words.push({ node: text, from: match.index, to: match.index + match[0].length, text: match[0] });
    }
  }
  return words;
}

/** Starts the highlight on `container` for the clip the narrator is playing; returns the function that ends it. */
export function startVoiceHighlight(container: HTMLElement, narrator: Narrator): () => void {
  const api = registry();
  if (api === null) {
    return () => undefined;
  }
  const words = wordsOf(container);
  let starts: number[] = [];
  let shown = -2;
  let frame = 0;
  const clear = () => {
    api.highlights.delete(NOW);
    api.highlights.delete(READ);
  };
  const show = (index: number) => {
    clear();
    if (index < 0 || index >= words.length) {
      return;
    }
    const now = new Range();
    now.setStart(words[index].node, words[index].from);
    now.setEnd(words[index].node, words[index].to);
    api.highlights.set(NOW, new api.Highlight(now));
    if (index > 0) {
      const read = new Range();
      read.setStart(words[0].node, words[0].from);
      read.setEnd(words[index - 1].node, words[index - 1].to);
      api.highlights.set(READ, new api.Highlight(read));
    }
  };
  const tick = () => {
    const progress = narrator.progress();
    if (progress !== null && progress.duration > 0) {
      if (starts.length === 0) {
        starts = wordStarts(words.map(word => word.text), progress.duration);
      }
      const index = wordAt(starts, progress.time);
      if (index !== shown) {
        shown = index;
        show(index);
      }
    }
    frame = requestAnimationFrame(tick);
  };
  frame = requestAnimationFrame(tick);
  return () => {
    cancelAnimationFrame(frame);
    clear();
  };
}
