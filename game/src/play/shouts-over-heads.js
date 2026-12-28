// A word over the head of the one who shouts it, for a moment.
let current = null;

export function shoutOver(word, where = null, seconds = 1.3) {
  const place = document.getElementById('skip-shouts');
  if (!word) { current = null; place.replaceChildren(); return; }
  const bubble = document.createElement('div');
  bubble.textContent = word;
  place.replaceChildren(bubble);
  current = { bubble, where, until: performance.now() + seconds * 1000 };
  followTheHead();
}

export function followTheHead() {
  if (!current) return;
  if (performance.now() > current.until) { shoutOver(null); return; }
  const at = current.where();
  current.bubble.hidden = !at.seen;
  current.bubble.style.left = `${Math.round(at.x)}px`;
  current.bubble.style.top = `${Math.round(at.y)}px`;
}
