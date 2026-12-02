// src/lib/sound/app-music.ts
// The app's music: one playlist (every track in src/lib/music-library.ts), one player, for the whole app. It belongs
// to the sound system, not to a page, so it carries on across page changes without restarting, and there is never a
// second player to overlap it. No case has music of its own.
// It plays while four things hold: the header's sound switch is on, the sound has started (a gesture unlocked it), the
// reader has asked for music (every music page asks: the landing, /credits, /sources, the story once its hook has ended,
// the legends, the report), and no thinking page holds it quiet. So it starts on the first gesture, or when the switch
// is turned on, if no track has started yet. The desk and the verdict are the thinking pages: there it fades out over
// about 1.5s and pauses where it is, and back on a music page the same track fades in from there. The case's hook holds
// it quiet the same way while it plays (it has sounds of its own). Off at the switch, it fades out
// quickly and pauses; on again, it comes back at the master level (unless a thinking page holds it quiet).
// It dips under the narrator's voice, and the report asks for a calmer level while it is open.
import type { SoundEngine } from '@/lib/sound/engine';
import { SOUND } from '@/lib/sound/levels';
import type { Narrator } from '@/lib/sound/narration';
import { PlaylistPlayer } from '@/lib/sound/playlist';
import { MUSIC_LIBRARY } from '@/lib/music-library';
import type { Track } from '@/types/case';

/** The one app playlist: every track, landing and story folders alike, with its credit. */
export const APP_PLAYLIST: readonly Track[] = MUSIC_LIBRARY;

/** How loud the music is: a quiet bed at about 15%. */
export const MUSIC_VOLUME = 0.15;
/** The report's calmer level: the same playlist at about 10%. */
export const CALM_MUSIC_VOLUME = 0.1;

export interface AppMusicOptions {
  tracks?: readonly Track[];
  createAudio?: (src: string) => HTMLAudioElement | null;
  random?: () => number;
}

export class AppMusic {
  readonly player: PlaylistPlayer;
  private readonly engine: SoundEngine;
  private readonly narrator: Narrator;
  private wanted = false;
  private connected = false;
  private calmHolds = 0;
  private quietHolds = 0;

  constructor(engine: SoundEngine, narrator: Narrator, options: AppMusicOptions = {}) {
    this.engine = engine;
    this.narrator = narrator;
    this.player = new PlaylistPlayer(options.tracks ?? APP_PLAYLIST, {
      createAudio: options.createAudio,
      random: options.random,
      volume: MUSIC_VOLUME,
      scale: () => engine.musicScale(),
    });
  }

  get playing(): boolean {
    return this.player.playing;
  }

  get track(): Track | null {
    return this.player.track;
  }

  /** True once the reader has asked for music (until the page is reloaded, or the app taken down). */
  get requested(): boolean {
    return this.wanted;
  }

  onChange(listener: () => void): () => void {
    return this.player.onChange(listener);
  }

  /**
   * Connects the music to the sound switch and the narrator, for the life of the app (App.tsx). Returns the function
   * that disconnects it, which silences the music at once.
   */
  connect(): () => void {
    this.connected = true;
    const unEngine = this.engine.subscribe(() => {
      this.follow();
      this.player.refresh();
    });
    const unVoice = this.narrator.subscribe(() => this.player.refresh(this.narrator.playing === null ? SOUND.duckOut : SOUND.duckIn));
    // A browser may refuse the first play before a gesture: the next click or key lets it through.
    const retry = () => this.player.resume();
    window.addEventListener('pointerdown', retry, true);
    window.addEventListener('keydown', retry, true);
    this.follow();
    return () => {
      // The app is taken down: silent at once, and a new app starts from nothing asked for.
      this.connected = false;
      this.wanted = false;
      unEngine();
      unVoice();
      window.removeEventListener('pointerdown', retry, true);
      window.removeEventListener('keydown', retry, true);
      this.player.halt();
    };
  }

  /** The reader has asked for music: it plays from now on while the switch is on and the sound has started. */
  request(): void {
    this.wanted = true;
    this.follow();
  }

  /**
   * The report's calmer level while it is open: the music glides down to `CALM_MUSIC_VOLUME`, and back once every
   * hold has been let go. Returns the function that lets go.
   */
  calm(): () => void {
    this.calmHolds += 1;
    this.applyLevel();
    let held = true;
    return () => {
      if (held) {
        held = false;
        this.calmHolds -= 1;
        this.applyLevel();
      }
    };
  }

  /**
   * A thinking page (the desk, the verdict) while it is open: the music fades out over about 1.5s and pauses where it
   * is. Once every hold has been let go, the same track fades back in from there, if the switch is on. Returns the
   * function that lets go.
   */
  quiet(): () => void {
    this.quietHolds += 1;
    this.follow();
    let held = true;
    return () => {
      if (held) {
        held = false;
        this.quietHolds -= 1;
        this.follow();
      }
    };
  }

  /** True while a thinking page holds the music quiet. */
  get quieted(): boolean {
    return this.quietHolds > 0;
  }

  private applyLevel(): void {
    const level = this.calmHolds > 0 ? CALM_MUSIC_VOLUME : MUSIC_VOLUME;
    if (level !== this.player.level) {
      this.player.setLevel(level);
    }
  }

  /**
   * Plays while it is wanted, the switch is on, the sound has started and no thinking page holds it quiet; otherwise
   * it fades out and pauses.
   */
  private follow(): void {
    if (!this.connected) {
      return;
    }
    if (this.wanted && this.engine.running && this.quietHolds === 0) {
      this.player.start();
    } else {
      // A thinking page: out over the usual 1.5s. Turned off at the switch: out as quickly as the effects go.
      this.player.stop(this.engine.isOn('effects') ? undefined : SOUND.toggleFade);
    }
  }
}
