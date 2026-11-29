// src/lib/story-position.ts
// Where the reader was in a case's story, kept in sessionStorage so a reload puts them back exactly there, with no play
// modal and no hook. A reload is told apart from entering the case from elsewhere by two things together: the browser
// says the page was reloaded, and the case was still "live" (its page was open when the page went away). Leaving the
// case by any link clears "live", so coming back later is an entry again. Every read and write is wrapped: without
// storage a reload is simply an entry.

export interface StoryPosition {
  /** The chapter on screen (its index), or the number of chapters for the question screen. */
  chapter: number;
  /** How far through that chapter's height the top of the screen is, 0 to 1. */
  fraction: number;
}

const liveKey = (caseId: string) => `histor:story-live:${caseId}`;
const positionKey = (caseId: string) => `histor:story-position:${caseId}`;

/** True when this page load is a reload (read once: it never changes for the life of the page). */
export function pageWasReloaded(): boolean {
  try {
    const entry = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined;
    return entry?.type === 'reload';
  } catch {
    return false;
  }
}

/** The case's page is open now. */
export function markCaseLive(caseId: string): void {
  try {
    sessionStorage.setItem(liveKey(caseId), '1');
  } catch {
    // Storage unavailable: a reload is an entry.
  }
}

/** The case's page has been left by navigation: the next arrival is an entry. */
export function clearCaseLive(caseId: string): void {
  try {
    sessionStorage.removeItem(liveKey(caseId));
    sessionStorage.removeItem(positionKey(caseId));
  } catch {
    // Nothing to clear.
  }
}

/** Whether this arrival at the case is a reload of its page. Pass `reloaded` (the page's own, read once) in tests. */
export function isCaseReload(caseId: string, reloaded: boolean = pageWasReloaded()): boolean {
  try {
    return reloaded && sessionStorage.getItem(liveKey(caseId)) === '1';
  } catch {
    return false;
  }
}

export function savePosition(caseId: string, position: StoryPosition): void {
  try {
    sessionStorage.setItem(positionKey(caseId), JSON.stringify(position));
  } catch {
    // Not remembered.
  }
}

/** The saved position, or null when there is none or it is broken. */
export function loadPosition(caseId: string): StoryPosition | null {
  try {
    const raw = sessionStorage.getItem(positionKey(caseId));
    if (raw === null) {
      return null;
    }
    const value = JSON.parse(raw) as Record<string, unknown>;
    const { chapter, fraction } = value;
    if (typeof chapter !== 'number' || typeof fraction !== 'number' || !Number.isFinite(chapter) || !Number.isFinite(fraction)) {
      return null;
    }
    return { chapter: Math.max(0, Math.floor(chapter)), fraction: Math.min(1, Math.max(0, fraction)) };
  } catch {
    return null;
  }
}
