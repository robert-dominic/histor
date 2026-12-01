// src/features/legends/VolumeControls.tsx
// The small bar under the volume: Previous page, Contents, Next page, and where the reader is. The turns sound for
// themselves (volume-turn), so the buttons keep the app's click out.

interface VolumeControlsProps {
  label: string;
  canPrev: boolean;
  canNext: boolean;
  onPrev: () => void;
  onContents: () => void;
  onNext: () => void;
}

const BUTTON =
  'min-h-10 rounded-sm px-2 font-voice text-[0.875rem] tracking-[0.06em] text-night-ink underline decoration-night-ink/40 underline-offset-4 transition-[color,opacity,scale] duration-150 ease-out hover:decoration-night-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brass active:scale-[0.97] disabled:cursor-default disabled:no-underline disabled:opacity-40';

export default function VolumeControls({ label, canPrev, canNext, onPrev, onContents, onNext }: VolumeControlsProps) {
  return (
    <nav aria-label="Turn the pages" data-volume-controls="true" className="relative z-[23] flex flex-wrap items-center justify-center gap-x-3 gap-y-1 sm:gap-x-5">
      <button type="button" data-ui-sound="off" onClick={onPrev} disabled={!canPrev} className={BUTTON}>
        Previous page
      </button>
      <button type="button" data-ui-sound="off" onClick={onContents} className={BUTTON}>
        Contents
      </button>
      <button type="button" data-ui-sound="off" onClick={onNext} disabled={!canNext} className={BUTTON}>
        Next page
      </button>
      <p data-volume-label="true" aria-live="polite" className="min-w-[9.5em] text-center font-voice text-[0.8125rem] text-night-ink/80 tabular-nums">
        {label}
      </p>
    </nav>
  );
}
