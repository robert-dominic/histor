// src/test/fake-page-flip.ts
// A stand-in for StPageFlip in tests (jsdom lays nothing out and has no frames to animate). It keeps the library's
// rules: with a cover, the cover alone and then pairs; without, pairs from the first page (landscape); or one page at a
// time in portrait. A turn lands at once and reports itself as the library does: 'flipping', then 'flip', then 'read'.
//
// It also keeps the library's quirks that the volume has to work around:
// - Every turn in code goes through the flip controller (`getFlipController()`), and a jump (`flip(page)`) first moves
//   the spread it starts from to the one beside the target, as the library's flipToPage does.
// - In portrait, the controller's previous-page turn aims at a point that is not on a page corner, so with
//   `disableFlipByClick` on it does nothing (and a jump back is left half done).
// Tests install it with `vi.mock('page-flip', () => import('@/test/fake-page-flip'))`.

import type { FlipCorner, FlipSetting, FlippingState, Orientation, PageFlipEvent } from 'page-flip';
import { volumeSpreads } from '@/lib/legend-volume';

type Handler = (event: PageFlipEvent<unknown>) => void;

export const created: FakePageFlip[] = [];

/** Two pages side by side unless a test asks for portrait. */
export const fakeLayout = { orientation: 'landscape' as Orientation };

export class FakePageFlip {
  readonly block: HTMLElement;
  readonly settings: FlipSetting;
  readonly calls: string[] = [];
  /** The time each turn that really happened took (its `flippingTime` when it started), in order. */
  readonly turns: number[] = [];
  items: HTMLElement[] = [];
  current = 0;
  destroyed = false;
  private spreadIndex = 0;
  private densities: ('soft' | 'hard')[] = [];
  private handlers = new Map<string, Handler[]>();
  private state: FlippingState = 'read';
  private readonly controller = {
    flipNext: (corner: FlipCorner) => {
      void corner;
      this.turnBy(1);
    },
    flipPrev: (corner: FlipCorner) => {
      void corner;
      if (fakeLayout.orientation === 'portrait' && this.settings.disableFlipByClick) {
        return;
      }
      this.turnBy(-1);
    },
  };

  constructor(block: HTMLElement, setting: Partial<FlipSetting>) {
    this.block = block;
    this.settings = { flippingTime: 1000, startPage: 0, showCover: false, ...setting } as FlipSetting;
    created.push(this);
  }

  private spreads(): number[][] {
    return volumeSpreads(this.items.length, { cover: this.settings.showCover, landscape: fakeLayout.orientation === 'landscape' });
  }

  private spreadOfPage(page: number): number {
    return this.spreads().findIndex(each => each.includes(page));
  }

  private trigger(name: string, data: unknown) {
    for (const handler of this.handlers.get(name) ?? []) {
      handler({ data, object: this as never });
    }
  }

  private showSpread() {
    const spread = this.spreads()[this.spreadIndex] ?? [0];
    this.current = spread[0];
    this.items.forEach((item, at) => {
      item.style.display = spread.includes(at) ? 'block' : 'none';
    });
    this.trigger('flip', this.current);
  }

  private turnBy(step: number) {
    const target = this.spreadIndex + step;
    if (target < 0 || target >= this.spreads().length) {
      return;
    }
    this.turns.push(this.settings.flippingTime);
    this.state = 'flipping';
    this.trigger('changeState', 'flipping');
    this.spreadIndex = target;
    this.showSpread();
    this.state = 'read';
    this.trigger('changeState', 'read');
  }

  on(name: string, handler: Handler) {
    this.handlers.set(name, [...(this.handlers.get(name) ?? []), handler]);
    return this;
  }
  off(name: string) {
    this.handlers.delete(name);
  }
  loadFromHTML(items: HTMLElement[]) {
    this.items = items;
    this.densities = items.map(item => (item.dataset.density === 'hard' ? 'hard' : 'soft'));
    this.block.append(...items);
    this.spreadIndex = Math.max(0, this.spreadOfPage(this.settings.startPage));
    this.showSpread();
  }
  destroy() {
    this.destroyed = true;
    this.block.remove();
  }
  update() {}
  flipNext(corner: FlipCorner = 'top') {
    this.calls.push(`next@${this.settings.flippingTime}`);
    this.getFlipController().flipNext(corner);
  }
  flipPrev(corner: FlipCorner = 'top') {
    this.calls.push('prev');
    this.getFlipController().flipPrev(corner);
  }
  flip(page: number, corner: FlipCorner = 'top') {
    this.calls.push(`flip:${page}`);
    const next = this.spreadOfPage(page);
    if (next > this.spreadIndex) {
      this.spreadIndex = next - 1;
      this.getFlipController().flipNext(corner);
    } else if (next >= 0 && next < this.spreadIndex) {
      this.spreadIndex = next + 1;
      this.getFlipController().flipPrev(corner);
    }
  }
  turnToPage(page: number) {
    this.calls.push(`turnTo:${page}`);
    const at = this.spreadOfPage(page);
    if (at >= 0) {
      this.spreadIndex = at;
      this.showSpread();
    }
  }
  getFlipController() {
    return this.controller;
  }
  getPage(index: number) {
    return {
      setDensity: (density: 'soft' | 'hard') => {
        this.densities[index] = density;
      },
      getDensity: () => this.densities[index] ?? 'soft',
    };
  }
  getCurrentPageIndex() {
    return this.current;
  }
  getPageCount() {
    return this.items.length;
  }
  getState() {
    return this.state;
  }
  getOrientation() {
    return fakeLayout.orientation;
  }
  getSettings() {
    return this.settings;
  }
  getRender() {
    return { finishAnimation: () => undefined, render: () => undefined };
  }
}

export { FakePageFlip as PageFlip };
