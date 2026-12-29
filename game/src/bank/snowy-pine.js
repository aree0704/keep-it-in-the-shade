// Snowy pines: tiers of drooping boughs with ragged needle edges and a load of snow; a plain kind for the woods far off.
import * as THREE from 'three';
import { litByTheSameSun, SHADE_GLSL } from '../sun-and-shade/shade-in-the-shaders.js';
import { cloudyNoise } from '../ice/cloudy-noise.js';

export function plantPines(places, { far = false } = {}) {
  const trees = new THREE.InstancedMesh(pineShape(far), needles(), places.length);
  const spot = new THREE.Object3D();
  const tint = new THREE.Color();
  places.forEach((p, i) => {
    spot.position.set(p.x, 0, -p.y);
    spot.scale.set(p.radius, p.height, p.radius);
    spot.rotation.y = i * 2.4;
    spot.updateMatrix();
    trees.setMatrixAt(i, spot.matrix);
    trees.setColorAt(i, tint.setHSL(0.36 + 0.05 * Math.sin(i * 7), 0.1, 0.88 + 0.12 * Math.sin(i * 3.7)));
  });
  trees.castShadow = false;
  trees.receiveShadow = false;
  trees.frustumCulled = false;
  return [trees];
}

const shapes = new Map();

// A pine of height 1 and radius 1. Each bough is a drooping strip; its needles are cut out by the shader.
function pineShape(far) {
  if (shapes.has(far)) return shapes.get(far);
  const positions = [];
  const normals = [];
  const boughs = [];
  const faces = [];
  const chance = (n) => { const v = Math.sin(n * 127.1 + 3.7) * 43758.5453; return v - Math.floor(v); };
  const tiers = far ? 8 : 18;
  const rows = far ? [0, 1] : [0, 0.4, 0.75, 1];
  let n = 0;
  for (let t = 0; t < tiers; t++) {
    const low = 0.06 + 0.9 * Math.pow(t / tiers, 0.93);
    const wide = Math.min(1, 1.1 * (1 - low));
    const count = Math.max(4, Math.round((far ? 7 : 12) - t * (far ? 0.4 : 0.42)));
    for (let b = 0; b < count; b++) {
      n++;
      const a = (b + chance(n) * 0.6) / count * Math.PI * 2 + t * 1.1;
      const long = wide * (0.8 + 0.22 * chance(n + 500));
      const half = long * (far ? 0.62 : 0.4 + 0.12 * chance(n + 90));
      const y = low + (chance(n + 300) - 0.5) * 0.022;
      const rise = 0.055 + 0.035 * chance(n + 700);
      const [cos, sin] = [Math.cos(a), Math.sin(a)];
      const base = positions.length / 3;
      for (const v of rows) for (const u of [-1, 0, 1]) {
        const out = long * v;
        const across = half * u * (1 - 0.35 * v);
        const up = rise * (1 - v * v * 1.25) - (u ? 0.022 : 0) * (0.4 + v);
        positions.push(cos * out - sin * across, y + up, sin * out + cos * across);
        const tilt = u * 0.5;
        const nx = cos * 0.42 - sin * tilt;
        const nz = sin * 0.42 + cos * tilt;
        const long_ = Math.hypot(nx, 0.8, nz);
        normals.push(nx / long_, 0.8 / long_, nz / long_);
        boughs.push(u, v, chance(n + 200), t / tiers);
      }
      for (let k = 0; k < rows.length - 1; k++) {
        const c = base + k * 3;
        faces.push(c, c + 1, c + 3, c + 1, c + 4, c + 3, c + 1, c + 2, c + 4, c + 2, c + 5, c + 4);
      }
    }
  }
  // A dark heart, so that no light shows through, and a trunk. Their fourth number is below nought.
  const cone = (bottom, top, r0, r1, mark, sides) => {
    const base = positions.length / 3;
    for (let i = 0; i <= sides; i++) {
      const a = i / sides * Math.PI * 2;
      for (const [y, r] of [[bottom, r0], [top, r1]]) {
        positions.push(Math.cos(a) * r, y, Math.sin(a) * r);
        normals.push(Math.cos(a), 0, Math.sin(a));
        boughs.push(0, 0.5, 0, mark);
      }
    }
    for (let i = 0; i < sides; i++) { const c = base + i * 2; faces.push(c, c + 1, c + 2, c + 1, c + 3, c + 2); }
  };
  cone(0.09, 0.98, 0.46, 0.004, -1, far ? 6 : 10);
  cone(0, 0.12, 0.08, 0.065, -2, far ? 4 : 8);
  const shape = new THREE.BufferGeometry();
  shape.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  shape.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  shape.setAttribute('bough', new THREE.Float32BufferAttribute(boughs, 4));
  shape.setIndex(faces);
  shapes.set(far, shape);
  return shape;
}

let needleStuff = null;
function needles() {
  if (needleStuff) return needleStuff;
  const material = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.92, side: THREE.DoubleSide, alphaToCoverage: true });
  needleStuff = litByTheSameSun(material, function pineNeedles(shader) {
    shader.uniforms.needleNoise = { value: cloudyNoise() };
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec4 bough; varying vec4 vBough; varying float vTree;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvBough = bough; vTree = instanceMatrix[ 3 ].x * 1.7 + instanceMatrix[ 3 ].z;');
    shader.fragmentShader = shader.fragmentShader
      .replace(SHADE_GLSL, `${SHADE_GLSL}\nvarying vec4 vBough; varying float vTree; uniform sampler2D needleNoise;`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        float u = abs( vBough.x ), v = vBough.y;
        vec4 mix_ = texture2D( needleNoise, vec2( vBough.x * 0.23 + vBough.z * 3.1, v * 0.31 + vBough.w * 2.3 + vTree * 0.07 ) );
        if ( vBough.w > -0.5 ) {
          // Twigs point forward from the middle of the bough; between them the light comes through.
          float twig = v * 8.0 - u * 2.6 + vBough.z;
          float tooth = abs( fract( twig ) - 0.5 ) * 2.0;
          float outline = ( 0.35 + 0.65 * smoothstep( 0.0, 0.3, v ) ) * pow( 1.0 - v * 0.96, 0.62 );
          float reach = outline * ( 0.46 + 0.62 * tooth ) + 0.05;
          float soft = max( fwidth( u ), 0.03 );
          diffuseColor.a = smoothstep( reach + soft, reach - soft, u );
          if ( diffuseColor.a < 0.3 ) discard;
          float tips = clamp( u / max( reach, 0.05 ) * 0.6 + v * 0.5, 0.0, 1.0 );
          vec3 green = mix( vec3( 0.022, 0.060, 0.043 ), vec3( 0.075, 0.150, 0.085 ), tips );
          green *= 0.7 + 0.6 * tooth;
          float load = 1.18 - u / max( outline, 0.05 ) * 0.95 - v * 0.22 + ( mix_.r - 0.5 ) * 1.5 + ( vBough.z - 0.5 ) * 0.8;
          float snowOn = smoothstep( 0.52, 0.66, load ) * ( gl_FrontFacing ? 1.0 : 0.15 );
          diffuseColor.rgb *= mix( green, vec3( 0.90, 0.94, 0.98 ), snowOn );
        } else {
          diffuseColor.rgb = vBough.w > -1.5 ? vec3( 0.012, 0.032, 0.026 ) : vec3( 0.10, 0.065, 0.042 ) * ( 0.6 + 0.8 * mix_.g );
        }`);
  });
  return needleStuff;
}
