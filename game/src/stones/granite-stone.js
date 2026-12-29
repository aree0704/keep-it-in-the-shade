// One curling stone: speckled granite, a worn running band, a broad collar and handle in the owner's colour.
import * as THREE from 'three';
import { litByTheSameSun, SHADE_GLSL } from '../sun-and-shade/shade-in-the-shaders.js';
import { cloudyNoise } from '../ice/cloudy-noise.js';

const PAINT = { red: '#d3141f', gold: '#ffcc00' };
// The handle is a shade lighter than the collar and lies in a dark bed: from far above it still reads as a handle.
const HANDLE = { red: '#ff4538', gold: '#ffe768' };
const BED = { red: '#4a0408', gold: '#6e4600' };
// Pale granite all round needs a broad collar in it, or the owner's colour gets lost from far above.
const COLLAR_WIDER = 1.08;
let parts = null;

export function graniteStone(side) {
  parts ??= makeParts();
  const stone = new THREE.Group();
  const add = (geometry, material) => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.castShadow = mesh.receiveShadow = true;
    stone.add(mesh);
    return mesh;
  };
  add(parts.body, parts.granite);
  add(parts.collar, parts.paint[side]);
  add(parts.bed, parts.beds[side]).castShadow = false;
  const handle = add(parts.handle, parts.handles[side]);
  handle.position.y = 0.128;
  stone.userData.side = side;
  return stone;
}

function makeParts() {
  const line = [[0.0001, 0.004], [0.062, 0.004], [0.068, 0], [0.082, 0.004], [0.112, 0.016], [0.134, 0.032], [0.1435, 0.05],
    [0.145, 0.058], [0.145, 0.07], [0.142, 0.08], [0.132, 0.096], [0.118, 0.108], [0.1, 0.116], [0.0001, 0.118]];
  const curve = new THREE.CatmullRomCurve3(line.map(([x, y]) => new THREE.Vector3(x, y, 0)), false, 'centripetal');
  const body = new THREE.LatheGeometry(curve.getPoints(60).map((p) => new THREE.Vector2(Math.max(0.0001, p.x), p.y)), 56);
  // The collar covers the shoulder of the stone, so that the owner is plain from far above.
  const collar = new THREE.LatheGeometry([
    [0.111, 0.108], [0.1125, 0.1125], [0.110, 0.1175], [0.103, 0.1215], [0.094, 0.1225], [0.090, 0.1200], [0.086, 0.1200], [0.082, 0.1235],
    [0.060, 0.1275], [0.046, 0.1285], [0.040, 0.1315], [0.030, 0.1330], [0.0001, 0.1335],
  ].map(([x, y]) => new THREE.Vector2(x * COLLAR_WIDER, y)), 64);
  const bend = new THREE.CatmullRomCurve3([[-0.006, 0, -0.052], [-0.004, 0.034, -0.05], [0, 0.05, -0.03], [0, 0.055, 0.02], [0, 0.054, 0.082]].map((p) => new THREE.Vector3(...p)));
  const handle = new THREE.TubeGeometry(bend, 30, 0.0195, 14);
  roundTheEnd(handle, bend, 30, 14);
  const both = (colors, make) => ({ red: make(colors.red), gold: make(colors.gold) });
  return { body, collar, handle, bed: bedOfTheHandle(), granite: granite(), paint: both(PAINT, paint), handles: both(HANDLE, paint), beds: both(BED, matt) };
}

// A flat rounded bar on top of the collar, a finger wider than the handle all round.
function bedOfTheHandle() {
  const half = 0.034;
  const shape = new THREE.Shape();
  shape.absarc(0, 0.062, half, 0, Math.PI, false);
  shape.absarc(0, -0.056, half, Math.PI, Math.PI * 2, false);
  return new THREE.ShapeGeometry(shape, 14).rotateX(-Math.PI / 2).scale(1, 1, -1).translate(0, 0.1342, 0);
}

function matt(color) {
  return litByTheSameSun(new THREE.MeshStandardMaterial({ color, roughness: 0.8, side: THREE.DoubleSide }), undefined, 0.5);
}

function roundTheEnd(tube, curve, along, around) {
  const p = tube.attributes.position;
  const centre = new THREE.Vector3();
  for (let i = 0; i <= along; i++) {
    const t = i / along;
    const thick = Math.sqrt(Math.max(0.0004, 1 - Math.pow(Math.max(0, (t - 0.86) / 0.14), 2))) * (1 + 0.22 * Math.sin(t * Math.PI));
    curve.getPointAt(t, centre);
    for (let j = 0; j <= around; j++) {
      const n = i * (around + 1) + j;
      p.setXYZ(n, centre.x + (p.getX(n) - centre.x) * thick, centre.y + (p.getY(n) - centre.y) * thick, centre.z + (p.getZ(n) - centre.z) * thick);
    }
  }
  tube.computeVertexNormals();
}

function paint(color) {
  return litByTheSameSun(new THREE.MeshPhysicalMaterial({ color, emissive: color, emissiveIntensity: 0.13, roughness: 0.36, clearcoat: 0.7, clearcoatRoughness: 0.18 }), undefined, 0.78);
}

function granite() {
  const material = new THREE.MeshStandardMaterial({ color: '#828d98', roughness: 0.3 });
  return litByTheSameSun(material, function speckle(shader) {
    shader.uniforms.stoneNoise = { value: cloudyNoise() };
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vRest;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvRest = position;');
    shader.fragmentShader = shader.fragmentShader
      .replace(SHADE_GLSL, `${SHADE_GLSL}\nvarying vec3 vRest; uniform sampler2D stoneNoise;`)
      .replace('#include <color_fragment>', `
        // Seen from above the speckle runs with the plan of the stone, seen from the side around its belly.
        vec2 around = vec2( atan( vRest.x, vRest.z ) * 0.145, vRest.y );
        vec2 where_ = vRest.y > 0.092 ? vRest.xz : around + 0.31;
        vec4 g = texture2D( stoneNoise, where_ * 5.0 );
        vec4 h = texture2D( stoneNoise, where_ * 21.0 + 0.17 );
        diffuseColor.rgb *= 0.78 + 0.45 * g.r;
        diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.035, 0.045, 0.06 ), smoothstep( 0.55, 0.68, h.g ) * 0.62 );
        diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.62, 0.56, 0.54 ), smoothstep( 0.62, 0.72, h.b ) * 0.5 );
        float worn = smoothstep( 0.050, 0.055, vRest.y ) * smoothstep( 0.078, 0.073, vRest.y );
        diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.50, 0.54, 0.58 ) * ( 0.8 + 0.4 * h.g ), worn * 0.8 );
        roughnessFactor = mix( roughnessFactor, 0.75, worn );`)
      .replace('#include <roughnessmap_fragment>', '')
      .replace('#include <map_fragment>', '#include <map_fragment>\nfloat roughnessFactor = roughness;');
  }, 0.62);
}
