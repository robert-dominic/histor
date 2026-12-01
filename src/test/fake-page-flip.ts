// src/test/fake-page-flip.ts
// A stand-in for StPageFlip in tests (jsdom lays nothing out and has no frames to animate). It keeps the library's
// rules for a book with a cover: the cover alone, then pairs, then the back cover alone in landscape, or one page at a
// time in portrait. A turn lands at once and reports itself as the library does: 'flipping', then 'flip', then 'read'.
// Tests install it with `vi.mock('page-flip', () => import('@/test/fake-page-flip'))`.

import type { FlipSetting, FlippingState, Orientation, PageFlipEvent } from 'page-flip';
import { volumeSpreads } from '@/lib/legend-volume';

type Handler = (event: PageFlipEvent<unknown>) => void;

export const created: FakePageFlip[] = [];

/** Two pages side by side unless a test asks for portrait. */
export const fakeLayout = { orientation: 'landscape' as Orientation };

export class FakePageFlip {
  readonly block: HTMLElement;
  readonly settings: FlipSetting;
  readonly calls: string[] = [];
  items: HTMLElement[] = [];
  current = 0;
  destroyed = false;
  private handlers = new Map<string, Handler[]>();
  private state: FlippingState = 'read';

  constructor(block: HTMLElement, setting: Partial<FlipSetting>) {
    this.block = block;
    this.settings = { flippingTime: 1000, startPage: 0, ...setting } as FlipSetting;
    created.push(this);
  }

  private spreads(): number[][] {
    return volumeSpreads(this.items.length, { covers: true, landscape: fakeLayout.orientation === 'landscape' });
  }

  private trigger(name: string, data: unknown) {
    for (const handler of this.handlers.get(name) ?? []) {
      handler({ data, object: this as never });
    }
  }

  private show(index: number) {
    const spread = this.spreads().find(each => each.includes(index)) ?? [0];
    this.current = spread[0];
    this.items.forEach((item, at) => {
      item.style.display = spread.includes(at) ? 'block' : 'none';
    });
    this.trigger('flip', this.current);
  }

  private turnTo(index: number) {
    this.state = 'flipping';
    this.trigger('changeState', 'flipping');
    this.show(index);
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
    this.block.append(...items);
    this.show(this.settings.startPage);
  }
  destroy() {
    this.destroyed = true;
    this.block.remove();
  }
  update() {}
  flipNext() {
    this.calls.push(`next@${this.settings.flippingTime}`);
    const spreads = this.spreads();
    const at = spreads.findIndex(each => each.includes(this.current));
    if (at < spreads.length - 1) {
      this.turnTo(spreads[at + 1][0]);
    }
  }
  flipPrev() {
    this.calls.push('prev');
    const spreads = this.spreads();
    const at = spreads.findIndex(each => each.includes(this.current));
    if (at > 0) {
      this.turnTo(spreads[at - 1][0]);
    }
  }
  flip(page: number) {
    this.calls.push(`flip:${page}`);
    const spreads = this.spreads();
    if (!spreads[spreads.findIndex(each => each.includes(this.current))]?.includes(page)) {
      this.turnTo(page);
    }
  }
  turnToPage(page: number) {
    this.calls.push(`turnTo:${page}`);
    this.show(page);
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
