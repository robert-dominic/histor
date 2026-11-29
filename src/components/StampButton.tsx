// src/components/StampButton.tsx
// The main button of a case card: a rust rubber-stamp mark with the action in capitals. Pressing it plays the stamp
// sound with a quick press (the mark drops, then settles), then continues (`onPress`). Under reduced motion there
// is no press: the sound plays and it continues at once. It carries its own sound, so the global click is off.
import { useRef, type ButtonHTMLAttributes, type Ref } from 'react';
import gsap from 'gsap';
import { MOTION_QUERIES } from '@/lib/motion';
import { emitStoryEvent } from '@/lib/story-events';

interface StampButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'onClick'> {
  /** Called once the stamp has pressed in. */
  onPress: () => void;
  buttonRef?: Ref<HTMLButtonElement>;
}

/** How long the press takes before the action continues, in seconds. */
const PRESS = { down: 0.09, up: 0.14 } as const;

export default function StampButton({ onPress, buttonRef, children, className = '', ...rest }: StampButtonProps) {
  const localRef = useRef<HTMLButtonElement | null>(null);
  const pressed = useRef(false);

  const press = () => {
    if (pressed.current) {
      return;
    }
    pressed.current = true;
    const reduced = typeof window.matchMedia !== 'function' || window.matchMedia(MOTION_QUERIES.reduced).matches;
    const target = localRef.current;
    if (reduced || target === null) {
      emitStoryEvent({ type: 'stamp-hit' });
      onPress();
      return;
    }
    gsap
      .timeline({
        onComplete: () => {
          pressed.current = false;
          onPress();
        },
      })
      .to(target, { scale: 0.86, ease: 'power2.in', duration: PRESS.down })
      .call(emitStoryEvent, [{ type: 'stamp-hit' }])
      .to(target, { scale: 1, ease: 'power2.out', duration: PRESS.up });
  };

  return (
    <button
      {...rest}
      ref={node => {
        localRef.current = node;
        if (typeof buttonRef === 'function') {
          buttonRef(node);
        } else if (buttonRef != null) {
          (buttonRef as { current: HTMLButtonElement | null }).current = node;
        }
      }}
      type="button"
      data-ui-sound="off"
      data-stamp-button=""
      onClick={press}
      className={`stamp-button ${className}`}
    >
      {children}
    </button>
  );
}
