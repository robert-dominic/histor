// src/components/ScrollCue.tsx
// The landing's scroll indicator: "SCROLL" over a thin line with a light running down it. Decorative.
interface ScrollCueProps {
  /** Shown (faded in) or hidden. */
  active?: boolean;
  className?: string;
}

export default function ScrollCue({ active = true, className = '' }: ScrollCueProps) {
  return (
    <div
      aria-hidden="true"
      data-story="scroll-cue"
      className={`pointer-events-none flex flex-col items-center gap-3 transition-opacity duration-500 ${active ? 'opacity-100' : 'opacity-0'} ${className}`}
    >
      <span className="font-voice text-[0.6875rem] tracking-[0.3em] text-night-ink/60 uppercase">Scroll</span>
      <span className="landing-cue-line relative block h-12 w-px overflow-hidden bg-night-ink/20" />
    </div>
  );
}
