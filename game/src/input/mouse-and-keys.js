// Keyboard and mouse in one place: what is held, where the mouse is, and one listener for what was pressed.
export function mouseAndKeys(target) {
  const input = { x: innerWidth / 2, y: innerHeight / 2, held: false, keys: new Set(), on: () => {}, moved: 0 };
  const tell = (name, event) => input.on(name, event);
  addEventListener('pointermove', (e) => { input.x = e.clientX; input.y = e.clientY; input.moved++; });
  target.addEventListener('pointerdown', (e) => {
    if (e.button === 2) { tell('back', e); return; }
    if (e.button !== 0) return;
    input.held = true;
    tell('press', e);
  });
  addEventListener('pointerup', (e) => { if (e.button === 0 && input.held) { input.held = false; tell('release', e); } });
  target.addEventListener('contextmenu', (e) => e.preventDefault());
  addEventListener('wheel', () => tell('handle'), { passive: true });
  addEventListener('blur', () => { if (input.held) { input.held = false; tell('release'); } input.keys.clear(); tell('blur'); });
  addEventListener('keydown', (e) => {
    if (e.repeat) return;
    input.keys.add(e.code);
    if (e.code === 'Space') { e.preventDefault(); input.held = true; tell('press', e); return; }
    if (e.code === 'Escape') tell('back', e);
    if (e.code === 'KeyQ' || e.code === 'KeyE') tell('handle', e);
    if (e.code === 'KeyP') tell('pause', e);
    if (e.code === 'KeyB') tell('brushes', e);
    if (e.code === 'KeyM') tell('map', e);
    if (e.code === 'KeyU') tell('undo', e);
    const number = e.code.match(/^Digit([1-6])$/);
    if (number) tell(`call-${number[1]}`, e);
  });
  addEventListener('keyup', (e) => {
    input.keys.delete(e.code);
    if (e.code === 'Space' && input.held) { input.held = false; tell('release', e); }
  });
  return input;
}
