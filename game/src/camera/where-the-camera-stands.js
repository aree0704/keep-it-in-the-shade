// Where the camera stands for each part of play, and how it walks from one place to the next.
import * as THREE from 'three';

// Each place: eye x, height, y; looking at x, height, y; lens in degrees. y runs along the sheet, the tee is 0.
export const PLACES = {
  call: () => [-1.1, 10.4, 5.8, 0.0, 0, -1.5, 37.5],
  plan: () => [0, 13.4, -2.05, 0, 0, -2.0, 40],
  push: () => [-1.15, 1.5, -33.4, 0.1, 0.62, -38.2, 38],
  run: (stone) => {
    const near = smooth((stone.y + 15) / 8);
    const house = [-1.9, 8.8, 5.0, 0.02, 0, -1.9, 37];
    const beside = [-1.7, 4.3, stone.y + 7.2, stone.x * 0.6, 0.2, stone.y + 0.9, 40];
    return house.map((h, i) => beside[i] + (h - beside[i]) * near);
  },
  // Over the rings to the board on the bank: the stick, the stones that count, the card being hung.
  count: (far = -1) => [-far * 1.5, 3.9, -4.6, far * 0.86, 0.92, 0.7, 45.5],
  // The quiet minute is seen over the heads of the watchers: the whole sheet, the shade that moves, the lanes that die.
  rest: (far = -1) => [far * 9.8, 9.4, 1.2, -far * 1.0, 0, -8.6, 50],
  title: (stone, t) => [-1.4 + Math.sin(t * 0.07) * 1.1, 4.3 + Math.sin(t * 0.05) * 0.4, 5.6, 0.25, 0.4, -4.6, 44],
};

export function cameraWalk(camera) {
  const now = PLACES.call();
  const look = new THREE.Vector3();
  function set(p) {
    camera.position.set(p[0], p[1], -p[2]);
    camera.lookAt(look.set(p[3], p[4], -p[5]));
    if (Math.abs(camera.fov - p[6]) > 0.01) { camera.fov = p[6]; camera.updateProjectionMatrix(); }
  }
  let jolt = 0;
  let since = 0;
  return {
    // A hard knock is felt through the ice: the camera dips by a few centimetres and is still again in a third of a second.
    feel(force) { jolt = Math.min(0.09, force * 0.032); since = 0; },
    jump(place) { place.forEach((v, i) => { now[i] = v; }); set(now); },
    walk(place, dt, pace = 2.6) {
      const share = 1 - Math.exp(-dt * pace);
      place.forEach((v, i) => { now[i] += (v - now[i]) * share; });
      set(now);
      since += dt;
      if (jolt > 0.001) camera.position.y -= jolt * Math.exp(-since * 11) * Math.cos(since * 46);
      if (since > 0.5) jolt = 0;
    },
  };
}

// The point of the ice under the mouse, in sheet coordinates.
export function iceUnderTheMouse(camera, px, py, width, height) {
  const ray = new THREE.Vector3(px / width * 2 - 1, 1 - py / height * 2, 0.5).unproject(camera).sub(camera.position);
  if (ray.y >= -1e-4) return null;
  const t = -camera.position.y / ray.y;
  return { x: camera.position.x + ray.x * t, y: -(camera.position.z + ray.z * t) };
}

export function onTheScreen(camera, x, height, y, width, high) {
  const p = new THREE.Vector3(x, height, -y).project(camera);
  return { x: (p.x + 1) / 2 * width, y: (1 - p.y) / 2 * high, seen: p.z < 1 };
}

function smooth(t) {
  const s = Math.min(1, Math.max(0, t));
  return s * s * (3 - 2 * s);
}
