// Puts both crews where the play wants them: thrower in the hack, sweepers before the stone, skips behind the rings.
import { animalInHatAndScarf } from './animal-in-hat-and-scarf.js';
import { brushInTheHands } from './brush-in-the-hands.js';
import { POSES } from './curling-poses.js';

const SIZE = 1.24;
const SWEEPER_SIZE = 1.0;
// Sweepers brush across the path but look up the sheet, to where the stone is going.
const GAZE = -0.75;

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
      // The sweepers wait to the left and right of the hack, so that the thrower is seen between them.
      put(mine.sweeperA, 1.5, -37.7, -0.45, POSES.watch(t, { lean: 0.3 }), 'smile');
      put(mine.sweeperB, -1.7, -38.5, 0.35, POSES.watch(t + 1, { lean: -0.3 }), 'smile');
      const pushed = view.phase === 'pushing' ? Math.min(1, view.seconds / 2.6) : 0;
      put(mine.thrower, 0, -38.6 + pushed * 1.2, 0, pushed ? POSES.slide(t, { spread: pushed }) : POSES.crouch(), pushed ? 'grit' : 'smile');
    }
    if (view.phase === 'count' || view.chase) { gather(view, mine, other, t); return; }
    const shout = view.sweeping ? 1 : 0;
    // The skips stand beside the rings, on the side of the picture where no board hangs.
    const [skipX, skipY, skipTurn] = view.skipAt ?? [-2.2, 0.3, Math.PI - 0.3];
    put(mine.skip, skipX, skipY, skipTurn, POSES.holdBroom(t, { shout, reach: 0.5 }), shout ? 'shout' : 'smile');
    const [waitX, waitY, waitTurn = Math.PI - 0.45] = view.otherSkipAt ?? [-3.1, 1.0];
    put(other.skip, waitX, waitY, waitTurn, POSES.watch(t + 2, { lean: 0.2 }), view.sweeping ? 'groan' : 'smile');
    const wing = view.side === 'red' ? 1 : -1;
    const back = view.waitFartherBack ?? 0;
    put(other.sweeperA, wing * 3.0, -8.6 - back, -wing * 1.35, POSES.watch(t + 3, { lean: 0.2 }), 'smile');
    put(other.sweeperB, wing * 3.05, -9.7 - back, -wing * 1.2, POSES.watch(t + 4, { lean: -0.3 }), 'grit');
    put(other.thrower, wing * 3.0, -10.9 - back, -wing * 1.3, POSES.watch(t + 5, { lean: 0.1 }), 'smile');
  }

  // Everybody comes to the rings: to count, or to see where the stones fly.
  function gather(view, mine, other, t) {
    if (view.chase) {
      mine.sweeperA.root.visible = false;
      put(mine.sweeperB, -0.62, -2.9, 0.1, POSES.sweep(t, { reachZ: 0.62, effort: 0.1 }), 'shout');
      put(other.skip, -1.75, -2.45, 0.5, POSES.groan(t), 'groan');
      return;
    }
    // The side that scored hangs its own card; one of the others lays the stick.
    const red = view.side === 'red' ? mine : other;
    const gold = view.side === 'red' ? other : mine;
    const [won, lost] = view.winner === 'gold' ? [gold, red] : [red, gold];
    const far = view.far ?? -1;
    // They look at the tee, or at a place in front of it, so that the camera sees a face and not the back of a hat.
    const round = (one, x, y, pose, face, [tx, ty] = [0, 0]) => put(one, far * x, y, Math.atan2(far * (tx - x), ty - y), pose, face);
    // The rings stay free, so that no stone is hidden: one kneels at their far edge to read the stick, the others stand around.
    round(lost.skip, 0.62, 2.3, POSES.measure(t), 'grit');
    round(won.skip, -2.3, 0.75, POSES.point(t), 'smile', [-0.9, -2.2]);
    round(won.sweeperB, 2.3, -1.45, POSES.cheer(t + 0.25), 'shout', [0.2, -4]);
    round(lost.sweeperA, -0.95, 2.6, POSES.groan(t), 'groan');
    round(lost.sweeperB, -1.9, 2.75, POSES.watch(t), 'groan');
    // The one who hung the card steps aside after a moment and turns round: nobody stands in front of the numbers.
    if (view.winner && view.seconds < 0.9) put(won.sweeperA, far * 2.55, 3.6, far * 1.9, POSES.hangCard(t), 'smile');
    else if (view.winner) round(won.sweeperA, 1.95, 3.45, POSES.cheer(t + 0.6), 'smile');
    else round(won.sweeperA, 2.0, -1.2, POSES.watch(t), 'smile');
  }

  function sweeperAt(one, stone, view, wing, t, speed) {
    // One brush works well ahead of the other and to its own side: two heads that never meet, and open ice between them and the stone.
    const ahead = wing > 0 ? 0.8 : 0.52;
    const bx = stone.x + stone.vx / speed * ahead + (view.offset ?? 0) + wing * 0.17;
    const by = stone.y + stone.vy / speed * ahead;
    // They keep well off the line and reach in with long arms, so that the stone and its road lie open between them.
    const angle = -wing * (view.sweepersTurn ?? 1.25);
    const far = 0.86;
    const x = bx - Math.sin(angle) * far * SWEEPER_SIZE;
    const y = by - Math.cos(angle) * far * SWEEPER_SIZE;
    const working = view.sweeping && (view.brushes !== 1 || wing > 0);
    const pose = POSES.sweep(t, { reachZ: far, effort: working ? 1 : 0.06, stride: stone.y * 5 + wing, gaze: wing * GAZE });
    if (!working) pose.brush.head[1] = 0.1;
    put(one, x, y, angle, pose, working ? (wing > 0 ? 'shout' : 'grit') : 'smile', SWEEPER_SIZE);
  }

  // Facing 0 looks up the sheet towards the house (+y); positive turns to +x.
  function put(one, x, y, facing, pose, face, size = SIZE) {
    one.root.visible = true;
    one.root.position.set(x, 0, -y);
    one.root.scale.setScalar(size);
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
