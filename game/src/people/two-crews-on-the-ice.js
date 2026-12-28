// Puts both crews where the play wants them: thrower in the hack, sweepers before the stone, skips behind the rings.
import { animalInHatAndScarf } from './animal-in-hat-and-scarf.js';
import { brushInTheHands } from './brush-in-the-hands.js';
import { POSES } from './curling-poses.js';

const SIZE = 1.24;

export function twoCrews(scene, rivalKind) {
  const crews = { red: crewOf('red', 'otter', scene), gold: crewOf('gold', rivalKind, scene) };
  const feet = [];

  // view: { side, broom, aim, stone, sweeping, offset, brushes, phase, time, seconds, mood }
  function stand(view) {
    feet.length = 0;
    for (const crew of Object.values(crews)) for (const one of Object.values(crew)) one.root.visible = false;
    const t = view.time;
    const mine = crews[view.side];
    const other = crews[view.side === 'red' ? 'gold' : 'red'];
    const stone = view.stone;
    if (stone && view.phase === 'running') {
      const speed = Math.hypot(stone.vx, stone.vy) || 1;
      sweeperAt(mine.sweeperA, stone, view, 1, t, speed);
      sweeperAt(mine.sweeperB, stone, view, -1, t + 0.09, speed);
      put(mine.thrower, stone.releasedX ?? 0, Math.min(-26.4, -29 + view.seconds * 0.9), 0, POSES.slide(t, { spread: Math.max(0.2, 1 - view.seconds * 0.12) }), 'grit');
    } else {
      put(mine.sweeperA, 0.85, -36.2, -0.25, POSES.watch(t, { lean: 0.3 }), 'smile');
      put(mine.sweeperB, -0.85, -36, 0.25, POSES.watch(t + 1, { lean: -0.3 }), 'smile');
      const pushed = view.phase === 'pushing' ? Math.min(1, view.seconds / 2.6) : 0;
      put(mine.thrower, 0, -38.6 + pushed * 1.2, 0, pushed ? POSES.slide(t, { spread: pushed }) : POSES.crouch(), pushed ? 'grit' : 'smile');
    }
    if (view.phase === 'count' || view.chase) { gather(view, mine, other, t); return; }
    const shout = view.sweeping ? 1 : 0;
    const [skipX, skipY, skipTurn] = view.skipAt ?? [(view.broom ?? 0) - 0.05, 0.75, Math.PI];
    put(mine.skip, skipX, skipY, skipTurn, POSES.holdBroom(t, { shout, reach: 0.5 }), shout ? 'shout' : 'smile');
    put(other.skip, view.side === 'red' ? 1.35 : -1.35, 2.75, Math.PI + (view.side === 'red' ? 0.25 : -0.25), POSES.watch(t + 2, { lean: 0.2 }), view.sweeping ? 'groan' : 'smile');
    const wing = view.side === 'red' ? 1 : -1;
    put(other.sweeperA, wing * 3.0, -8.6, -wing * 1.35, POSES.watch(t + 3, { lean: 0.2 }), 'smile');
    put(other.sweeperB, wing * 3.05, -9.7, -wing * 1.2, POSES.watch(t + 4, { lean: -0.3 }), 'grit');
    put(other.thrower, wing * 3.0, -10.9, -wing * 1.3, POSES.watch(t + 5, { lean: 0.1 }), 'smile');
  }

  // Everybody comes to the rings: to count, or to see where the stones fly.
  function gather(view, mine, other, t) {
    if (view.chase) {
      put(mine.sweeperA, 0.95, -3.35, -0.35, POSES.cheer(t), 'shout');
      put(mine.sweeperB, -0.85, -3.1, 0.3, POSES.sweep(t, { reachZ: 0.62, effort: 0.1 }), 'shout');
      put(mine.skip, -1.75, -0.7, 1.9, POSES.point(t), 'shout');
      put(other.skip, 1.95, -1.6, -1.35, POSES.groan(t), 'groan');
      return;
    }
    const red = view.side === 'red' ? mine : other;
    const gold = view.side === 'red' ? other : mine;
    put(red.skip, 0.55, 1.35, Math.PI + 0.35, POSES.point(t), 'smile');
    put(gold.skip, -0.55, -1.75, 0.3, POSES.measure(t), 'grit');
    put(red.sweeperA, 1.55, -1.75, -0.65, POSES.cheer(t), 'shout');
    put(red.sweeperB, 0.75, -2.15, -0.25, POSES.cheer(t + 0.25), 'shout');
    put(gold.sweeperA, -1.65, -1.6, 0.7, POSES.groan(t), 'groan');
    put(gold.sweeperB, -2.15, -0.9, 1.1, POSES.watch(t), 'groan');
  }

  function sweeperAt(one, stone, view, wing, t, speed) {
    const ahead = 0.34;
    const bx = stone.x + stone.vx / speed * ahead + (view.offset ?? 0) + wing * 0.105;
    const by = stone.y + stone.vy / speed * (ahead + (wing > 0 ? 0.1 : -0.02));
    const angle = -wing * 0.95;
    const far = 0.66;
    const x = bx - Math.sin(angle) * far * SIZE;
    const y = by - Math.cos(angle) * far * SIZE;
    const working = view.sweeping && (view.brushes !== 1 || wing > 0);
    const pose = POSES.sweep(t, { reachZ: far, effort: working ? 1 : 0.06, stride: stone.y * 5 + wing });
    if (!working) pose.brush.head[1] = 0.1;
    put(one, x, y, angle, pose, working ? (wing > 0 ? 'shout' : 'grit') : 'smile');
  }

  // Facing 0 looks up the sheet towards the house (+y); positive turns to +x.
  function put(one, x, y, facing, pose, face) {
    one.root.visible = true;
    one.root.position.set(x, 0, -y);
    one.root.scale.setScalar(SIZE);
    one.root.rotation.y = Math.atan2(Math.sin(facing), -Math.cos(facing));
    one.pose(pose);
    one.face(face);
    one.brush.visible = Boolean(pose.brush);
    if (pose.brush) one.brush.userData.hold(pose.brush);
    feet.push({ x, y, radius: 0.27, dark: 0.42 });
  }
  return { crews, feet, stand, put };
}

function crewOf(side, kind, scene) {
  const crew = {};
  for (const role of ['thrower', 'sweeperA', 'sweeperB', 'skip']) {
    const one = animalInHatAndScarf(kind, side);
    one.brush = brushInTheHands(side);
    one.root.add(one.brush);
    scene.add(one.root);
    crew[role] = one;
  }
  return crew;
}
