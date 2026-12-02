// src/lib/sound/playlist.ts
// The playlist player behind the app's music (app-music.ts): a list of real tracks streamed through <audio> elements,
// played as a quiet bed. Shuffled: every track once in a random order, then a fresh order, never the same track twice
// in a row. It fades in when started, out when stopped, and crossfades from one track to the next as a track nears its
// end; that crossfade is the only moment two elements sound together. Stopping always ends in a pause on a timer of its
// own, so a track never outlives its stop even if no animation frame runs (a hidden tab).
// Nothing here starts by itself: app-music.ts decides when it plays, from the header's sound switch.
import gsap from 'gsap';
import { tween } from '@/lib/motion';
import { artistFromCredit } from '@/lib/music-import';
import type { Track } from '@/types/case';

/** The artist of a track: its stored name, or parsed from its credit. */
export function artistOf(track: Track): string {
  return track.artist ?? artistFromCredit(track.credit);
}

/** What the music button's tooltip says: "Play music", or "Now playing · Alana Jordan" (the artist only). */
export function musicTip(track: Track | null, playing: boolean): string {
  return playing && track !== null ? `Now playing · ${artistOf(track)}` : 'Play music';
}

/**
 * A shuffled order of `tracks` (Fisher–Yates). When `last` is given and there is a choice, the order does not start
 * with it, so a new round never repeats the track that ended the last one.
 */
export function shuffleOrder(tracks: readonly Track[], last: Track | null, random: () => number = Math.random): Track[] {
  const order = [...tracks];
  for (let i = order.length - 1; i > 0; i -= 1) {
    const j = Math.min(i, Math.floor(random() * (i + 1)));
    [order[i], order[j]] = [order[j], order[i]];
  }
  if (last !== null && order.length > 1 && order[0].src === last.src) {
    order.push(order.shift() as Track);
  }
  return order;
}

interface Slot {
  track: Track;
  audio: HTMLAudioElement;
  leaving: boolean;
  pauseTimer: ReturnType<typeof setTimeout> | null;
  onTime: () => void;
  onEnded: () => void;
}

export interface PlaylistOptions {
  /** Makes the element for a track; null where the browser has none. Tests pass a fake. */
  createAudio?: (src: string) => HTMLAudioElement | null;
  random?: () => number;
  /** The bed level, 0 to 1, before the master. */
  volume: number;
  /** The master over the bed (the header's slider, the voice's duck): read each time a level is set. */
  scale?: () => number;
}

function browserAudio(src: string): HTMLAudioElement | null {
  if (typeof Audio === 'undefined') {
    return null;
  }
  const audio = new Audio();
  audio.preload = 'auto';
  audio.src = src;
  return audio;
}

export class PlaylistPlayer {
  private readonly tracks: readonly Track[];
  private readonly createAudio: (src: string) => HTMLAudioElement | null;
  private readonly random: () => number;
  private readonly scale: () => number;
  private volume: number;
  private current: Slot | null = null;
  /** Every element still sounding: the current one and, during a crossfade or a fade out, the one leaving. */
  private readonly sounding = new Set<Slot>();
  private queue: Track[] = [];
  private last: Track | null = null;
  private on = false;
  private readonly listeners = new Set<() => void>();
  private readonly onVisibility = () => {
    if (!this.on || this.current === null) {
      return;
    }
    if (document.hidden) {
      this.current.audio.pause();
    } else {
      void Promise.resolve(this.current.audio.play()).catch(() => undefined);
    }
  };

  constructor(tracks: readonly Track[], options: PlaylistOptions) {
    this.tracks = tracks;
    this.volume = options.volume;
    this.scale = options.scale ?? (() => 1);
    this.random = options.random ?? Math.random;
    this.createAudio = options.createAudio ?? browserAudio;
  }

  get playing(): boolean {
    return this.on;
  }

  /** The track playing now (or fading out). */
  get track(): Track | null {
    return this.current?.track ?? null;
  }

  /** The bed level, before the master. */
  get level(): number {
    return this.volume;
  }

  /** How far through the current track it is, 0 to 1 (0 when nothing plays): the button's ring fills with it. */
  progress(): number {
    const audio = this.current?.audio;
    if (audio === undefined || !Number.isFinite(audio.duration) || audio.duration <= 0) {
      return 0;
    }
    return Math.min(Math.max(audio.currentTime / audio.duration, 0), 1);
  }

  onChange(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => void this.listeners.delete(listener);
  }

  private emit(): void {
    this.listeners.forEach(listener => listener());
  }

  /** The level a playing track aims at: its bed level times the master. */
  private target(): number {
    return Math.min(1, Math.max(0, this.volume * this.scale()));
  }

  /** A new bed level (the report's calmer one): the track playing glides there. */
  setLevel(volume: number, seconds = tween('landing.musicIn').duration): void {
    this.volume = volume;
    this.refresh(seconds);
  }

  /** The master or the duck changed: the track playing glides to its new level (at once with 0 seconds). */
  refresh(seconds = 0.25): void {
    const slot = this.current;
    if (!this.on || slot === null || slot.leaving) {
      return;
    }
    if (seconds <= 0) {
      gsap.killTweensOf(slot.audio);
      slot.audio.volume = this.target();
    } else {
      gsap.to(slot.audio, { volume: this.target(), duration: seconds, ease: tween('hover').ease, overwrite: true });
    }
  }

  /** Starts the music: a track fades in over about 3s. A track still fading out comes back up where it is. */
  start(): void {
    if (this.on || this.tracks.length === 0) {
      return;
    }
    this.on = true;
    document.addEventListener('visibilitychange', this.onVisibility);
    const slot = this.current;
    if (slot !== null && !slot.leaving) {
      this.cancelPause(slot);
      gsap.to(slot.audio, { volume: this.target(), ...tween('landing.musicIn'), overwrite: true });
      void Promise.resolve(slot.audio.play()).catch(() => undefined);
    } else {
      this.next();
    }
    this.emit();
  }

  /** Tries again to play the current track: the browser may have refused it before the reader's first gesture. */
  resume(): void {
    if (this.on && this.current !== null && !this.current.leaving && this.current.audio.paused) {
      void Promise.resolve(this.current.audio.play()).catch(() => undefined);
    }
  }

  /**
   * Stops the music: every element sounding fades out over `seconds` (1.5s by default), then pauses where it is. The
   * pause is on a timer, not an animation callback, so it happens even when no frame is drawn.
   */
  stop(seconds: number = tween('landing.musicOut').duration): void {
    if (!this.on) {
      return;
    }
    this.on = false;
    document.removeEventListener('visibilitychange', this.onVisibility);
    this.sounding.forEach(slot => this.fadeOut(slot, seconds));
    this.emit();
  }

  /** Silent at once: every element paused now, nothing left fading (the app is taken down). Can start again. */
  halt(): void {
    this.on = false;
    document.removeEventListener('visibilitychange', this.onVisibility);
    this.sounding.forEach(slot => {
      this.cancelPause(slot);
      gsap.killTweensOf(slot.audio);
      slot.audio.volume = 0;
      slot.audio.pause();
      this.detach(slot);
    });
    this.sounding.clear();
    this.current = null;
    this.emit();
  }

  /** How many elements are sounding now (playing, or fading out): never more than two, and two only in a crossfade. */
  get voices(): number {
    return [...this.sounding].filter(slot => !slot.audio.paused).length;
  }

  private fadeOut(slot: Slot, seconds: number): void {
    gsap.to(slot.audio, { volume: 0, duration: seconds, ease: tween('landing.musicOut').ease, overwrite: true });
    this.cancelPause(slot);
    slot.pauseTimer = setTimeout(() => {
      slot.pauseTimer = null;
      // Started again meanwhile: the current track plays on.
      if (this.on && slot === this.current) {
        return;
      }
      gsap.killTweensOf(slot.audio);
      slot.audio.pause();
      if (slot !== this.current) {
        this.sounding.delete(slot);
      }
    }, seconds * 1000 + 50);
  }

  private cancelPause(slot: Slot): void {
    if (slot.pauseTimer !== null) {
      clearTimeout(slot.pauseTimer);
      slot.pauseTimer = null;
    }
  }

  private detach(slot: Slot): void {
    slot.audio.removeEventListener('timeupdate', slot.onTime);
    slot.audio.removeEventListener('ended', slot.onEnded);
  }

  /** The next track of the shuffled order (a fresh order once every track has played). */
  private pick(): Track | null {
    if (this.tracks.length === 0) {
      return null;
    }
    if (this.queue.length === 0) {
      this.queue = shuffleOrder(this.tracks, this.last, this.random);
    }
    return this.queue.shift() ?? null;
  }

  /** On to the next track, crossfaded in over the one playing (if any). */
  private next(): void {
    const track = this.pick();
    if (track === null) {
      return;
    }
    const audio = this.createAudio(track.src);
    if (audio === null) {
      return;
    }
    const fade = tween('landing.musicIn');
    const leaving = this.current;
    const slot: Slot = {
      track,
      audio,
      leaving: false,
      pauseTimer: null,
      onTime: () => {
        // The crossfade starts as the track nears its end.
        if (this.current === slot && this.on && Number.isFinite(audio.duration) && audio.duration > 0 && audio.duration - audio.currentTime <= fade.duration) {
          audio.removeEventListener('timeupdate', slot.onTime);
          this.next();
        }
      },
      onEnded: () => {
        if (this.current === slot && this.on) {
          this.next();
        }
      },
    };
    audio.volume = 0;
    this.current = slot;
    this.last = track;
    this.sounding.add(slot);
    audio.addEventListener('timeupdate', slot.onTime);
    audio.addEventListener('ended', slot.onEnded);
    void Promise.resolve(audio.play()).catch(() => undefined);
    gsap.to(audio, { volume: this.target(), ...fade, overwrite: true });
    if (leaving !== null) {
      leaving.leaving = true;
      this.detach(leaving);
      this.fadeOut(leaving, fade.duration);
    }
    this.emit();
  }
}
