// src/lib/story-reading.ts
// Whether the story is reading itself ("Play the story" scrolling): the face keeps away while it does.
let reading = false;
export function setStoryReading(on: boolean): void {
  reading = on;
}
export function isStoryReading(): boolean {
  return reading;
}
