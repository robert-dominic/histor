// src/types/page-flip.d.ts
// The parts of StPageFlip (npm "page-flip", MIT) that the legends volume uses. The package ships no types.

declare module 'page-flip' {
  export type FlipCorner = 'top' | 'bottom';
  export type FlippingState = 'user_fold' | 'fold_corner' | 'flipping' | 'read';
  export type Orientation = 'portrait' | 'landscape';

  export interface FlipSetting {
    startPage: number;
    size: 'fixed' | 'stretch';
    width: number;
    height: number;
    minWidth: number;
    maxWidth: number;
    minHeight: number;
    maxHeight: number;
    drawShadow: boolean;
    /** Milliseconds. Read at the start of every turn, so it may be changed between turns. */
    flippingTime: number;
    usePortrait: boolean;
    startZIndex: number;
    autoSize: boolean;
    maxShadowOpacity: number;
    showCover: boolean;
    mobileScrollSupport: boolean;
    clickEventForward: boolean;
    useMouseEvents: boolean;
    swipeDistance: number;
    showPageCorners: boolean;
    disableFlipByClick: boolean;
  }

  export interface PageFlipEvent<T> {
    data: T;
    object: PageFlip;
  }

  export interface PageFlipRender {
    /** Ends the running turn at once, as if it had played out. */
    finishAnimation(): void;
  }

  /** The book's turning logic. Its two methods are what every turn in code, and a swipe, goes through. */
  export interface PageFlipController {
    flipNext(corner: FlipCorner): void;
    flipPrev(corner: FlipCorner): void;
  }

  export interface PageFlipPage {
    /** 'hard' turns like a board, 'soft' curls like paper. */
    setDensity(density: 'soft' | 'hard'): void;
    getDensity(): 'soft' | 'hard';
  }

  export class PageFlip {
    constructor(block: HTMLElement, setting: Partial<FlipSetting>);
    loadFromHTML(items: HTMLElement[]): void;
    /** Removes the book's own elements and `block` from the document. */
    destroy(): void;
    update(): void;
    on(event: 'flip', callback: (event: PageFlipEvent<number>) => void): PageFlip;
    on(event: 'changeState', callback: (event: PageFlipEvent<FlippingState>) => void): PageFlip;
    on(event: 'changeOrientation', callback: (event: PageFlipEvent<Orientation>) => void): PageFlip;
    on(event: 'init' | 'update', callback: (event: PageFlipEvent<{ page: number; mode: Orientation }>) => void): PageFlip;
    off(event: string): void;
    flipNext(corner?: FlipCorner): void;
    flipPrev(corner?: FlipCorner): void;
    /** Turns to `page` with one animated turn. */
    flip(page: number, corner?: FlipCorner): void;
    /** Shows `page` at once, without a turn. */
    turnToPage(page: number): void;
    getCurrentPageIndex(): number;
    getPageCount(): number;
    getState(): FlippingState;
    getOrientation(): Orientation;
    getSettings(): FlipSetting;
    getRender(): PageFlipRender;
    getFlipController(): PageFlipController;
    getPage(index: number): PageFlipPage;
  }
}
