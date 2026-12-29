// What throws the shade: snowy pines, old stone towers and round hills, built to exactly the silhouettes the rules use.
import * as THREE from 'three';
import { litByTheSameSun, SHADE_GLSL } from '../sun-and-shade/shade-in-the-shaders.js';
import { cloudyNoise } from '../ice/cloudy-noise.js';
import { snow } from './lie-of-the-land.js';
import { plantPines } from './snowy-pine.js';

export function pinesAndTower(casters) {
  const group = new THREE.Group();
  const pines = casters.filter((c) => c.kind === 'pine');
  if (pines.length) group.add(...plantPines(pines));
  for (const c of casters) {
    if (c.kind === 'tower') group.add(oldTower(c));
    if (c.kind === 'hill') group.add(roundHill(c));
  }
  return group;
}

// Woods that throw no shade on the sheet: a dark band on the slopes behind both banks and beyond the ends.
export function farWoods(loch) {
  const places = [];
  const sunny = Math.sign(loch.casters.reduce((sum, c) => sum + c.x, 0)) || 1;
  const chance = (n, m) => { const v = Math.sin(n * m) * 43758.5453; return v - Math.floor(v); };
  for (let i = 0; i < 120; i++) {
    const u = chance(i + 1, 78.233);
    const v = chance(i + 1, 12.9898);
    places.push({ x: -sunny * (17 + u * 26), y: -75 + v * 105, radius: 2.2 + u * 1.3, height: 11 + v * 8 });
  }
  for (let i = 0; i < 90; i++) {
    const u = chance(i + 1, 39.425);
    const v = chance(i + 1, 91.17);
    places.push({ x: (u - 0.5) * 120, y: i % 2 ? 46 + v * 26 : -84 - v * 26, radius: 2.4 + v, height: 10 + u * 9 });
  }
  return plantPines(places, { far: true });
}

function oldTower({ x, y, radius, height }) {
  const tower = new THREE.Group();
  const wall = rubble();
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.97, radius, height - 0.9, 40), wall);
  shaft.position.y = (height - 0.9) / 2;
  const ledge = new THREE.Mesh(new THREE.CylinderGeometry(radius * 1.06, radius * 0.98, 0.35, 40), wall);
  ledge.position.y = height - 1.05;
  tower.add(shaft, ledge);
  const teeth = Math.round(radius * 5);
  for (let i = 0; i < teeth; i++) {
    const a = i / teeth * Math.PI * 2;
    const broken = i % 5 === 2;
    const tooth = new THREE.Mesh(new THREE.BoxGeometry(radius * 0.72, broken ? 0.5 : 0.9, 0.34), wall);
    tooth.position.set(Math.cos(a) * radius * 0.92, height - 0.45, Math.sin(a) * radius * 0.92);
    tooth.rotation.y = Math.PI / 2 - a;
    const cap = new THREE.Mesh(new THREE.BoxGeometry(radius * 0.74, 0.09, 0.37), snow());
    cap.position.set(tooth.position.x, tooth.position.y + (broken ? 0.27 : 0.48), tooth.position.z);
    cap.rotation.y = tooth.rotation.y;
    tower.add(tooth, cap);
  }
  const night = litByTheSameSun(new THREE.MeshStandardMaterial({ color: '#241f1d', roughness: 1 }));
  for (let i = 0; i < 6; i++) {
    const a = Math.PI + (i % 3 - 1) * 0.8;
    const slit = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.95, 0.16), night);
    slit.position.set(Math.cos(a) * radius * 0.97, 2.6 + i * height * 0.12, Math.sin(a) * radius * 0.97);
    slit.rotation.y = -a;
    tower.add(slit);
  }
  tower.position.set(x, 0, -y);
  return tower;
}

let stoneWall = null;
function rubble() {
  if (stoneWall) return stoneWall;
  stoneWall = litByTheSameSun(new THREE.MeshStandardMaterial({ color: '#c3a686', roughness: 0.92 }), function rubbleWall(shader) {
    shader.uniforms.wallNoise = { value: cloudyNoise() };
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vWall;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvWall = vec2( atan( position.x, position.z ) * 3.2, position.y );');
    shader.fragmentShader = shader.fragmentShader
      .replace(SHADE_GLSL, `${SHADE_GLSL}\nvarying vec2 vWall; uniform sampler2D wallNoise;`)
      .replace('#include <color_fragment>', `
        vec2 q = vWall * vec2( 1.7, 2.6 );
        q.x += 0.5 * mod( floor( q.y ), 2.0 ) + texture2D( wallNoise, vec2( floor( q.y ) * 0.13, 0.4 ) ).r * 0.8;
        vec2 cellAt = floor( q ), inside = abs( fract( q ) - 0.5 );
        vec4 each = texture2D( wallNoise, cellAt * 0.173 + 0.21 );
        float joint = smoothstep( 0.40, 0.47, max( inside.x, inside.y ) );
        float rough = texture2D( wallNoise, vWall * 0.7 ).g;
        diffuseColor.rgb *= ( 0.62 + 0.62 * each.r ) * ( 0.82 + 0.36 * rough );
        diffuseColor.rgb = mix( diffuseColor.rgb, diffuseColor.rgb * vec3( 0.86, 0.95, 1.05 ), each.g );
        diffuseColor.rgb *= 1.0 - joint * 0.5;`);
  });
  return stoneWall;
}

function roundHill({ x, y, radius, height }) {
  const mound = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2), snow());
  mound.scale.set(radius, height, radius);
  mound.position.set(x, 0, -y);
  return mound;
}
