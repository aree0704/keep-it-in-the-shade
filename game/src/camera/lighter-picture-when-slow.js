// Watches how long the frames take and asks for a lighter picture when the machine cannot keep up; it never asks for a heavier one.
const STEPS = [1, 0.75, 0.5];
const SLOW = 1 / 38;
const WATCHED = 90;
const LONGEST = 4;

export function lighterPictureWhenSlow(lighten) {
  let frames = 0;
  let sum = 0;
  // seconds: how long the last frame took; detail: what the picture has now
  return function watch(seconds, detail) {
    // One long frame, while a loch is built or the tab slept, must not weigh more than a slow one.
    frames++;
    sum += Math.min(seconds, 0.25);
    if (frames < WATCHED && sum < LONGEST) return;
    const slow = sum / frames > SLOW;
    frames = 0;
    sum = 0;
    const next = STEPS.find((step) => step < detail);
    if (slow && next) lighten(next);
  };
}
