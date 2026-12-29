// The land around the ice: flat loch in the middle, a low snowy bank on both sides, white hills far away.
import * as THREE from 'three';
import { litByTheSameSun, SHADE_GLSL } from '../sun-and-shade/shade-in-the-shaders.js';
import { cloudyNoise } from '../ice/cloudy-noise.js';

export function groundHeight(x, y) {
  const wave = Math.sin(y * 0.31 + Math.sign(x) * 1.7) * 0.35 + Math.sin(y * 0.83 + 2.1) * 0.16 + Math.sin(y * 2.3 + x * 0.9) * 0.11 + Math.sin(y * 3.9 + Math.sign(x)) * 0.05;
  const side = Math.abs(x) - 3.75 - wave;
  const end = Math.max(y - 26, -y - 66);
  const inland = Math.max(side, end);
  if (inland <= 0) return -0.12;
  const lip = 0.16 * ease(inland / 0.5);
  const bank = 0.75 * ease(inland / 9);
  const lumps = 0.1 * Math.sin(x * 1.3 + y * 0.7) * Math.sin(y * 1.1 - x * 0.4) * ease(inland / 2);
  const hills = inland > 30 ? 26 * ease((inland - 30) / 90) * (0.6 + 0.4 * Math.sin(x * 0.021 + y * 0.034 + 1) * Math.sin(y * 0.027 - x * 0.012)) : 0;
  return -0.12 + 0.12 * ease(inland / 0.2) + lip + bank + lumps + hills;
}

function ease(t) {
  const s = Math.min(1, Math.max(0, t));
  return s * s * (3 - 2 * s);
}

export function snowyLand() {
  const xs = spread(150, 76);
  const ys = [];
  for (let i = 0; i <= 70; i++) ys.push(-190 + 320 * i / 70);
  for (let y = -44; y <= 10; y += 0.6) ys.push(y);
  ys.sort((a, b) => a - b);
  const positions = [];
  const faces = [];
  for (const y of ys) for (const x of xs) positions.push(x, groundHeight(x, y), -y);
  const w = xs.length;
  for (let r = 0; r < ys.length - 1; r++) for (let c = 0; c < w - 1; c++) {
    const i = r * w + c;
    faces.push(i, i + 1, i + w, i + 1, i + w + 1, i + w);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setIndex(faces);
  geometry.computeVertexNormals();
  const land = new THREE.Mesh(geometry, snow());
  land.receiveShadow = true;
  land.name = 'land';
  return land;
}

function spread(far, count) {
  const list = [];
  for (let i = -count; i <= count; i++) {
    const t = i / count;
    list.push(Math.sign(t) * (Math.abs(t) * 14 + Math.pow(Math.abs(t), 3.2) * (far - 14)));
  }
  return list;
}

export function snow() {
  const material = new THREE.MeshStandardMaterial({ color: '#f6f8fa', roughness: 0.95 });
  return litByTheSameSun(material, function driftedSnow(shader) {
    shader.uniforms.snowNoise = { value: cloudyNoise() };
    shader.fragmentShader = shader.fragmentShader
      .replace(SHADE_GLSL, `${SHADE_GLSL}\nuniform sampler2D snowNoise;`)
      .replace('#include <color_fragment>', `
        vec3 here = whereInTheWorld();
        vec4 broad = texture2D( snowNoise, here.xz * 0.045 );
        vec4 near_ = texture2D( snowNoise, here.xz * 0.6 );
        diffuseColor.rgb *= 0.94 + 0.08 * broad.r;
        // Close by: ridges the wind has combed into the snow, blue in their hollows, and the tracks of those who came to watch.
        float close = 1.0 - smoothstep( 14.0, 34.0, length( here - cameraPosition ) );
        vec2 bent = here.xz + ( broad.rg - 0.5 ) * 3.0;
        float ridge = texture2D( snowNoise, vec2( bent.x * 0.55 + bent.y * 0.16, bent.y * 0.17 ) ).g * 0.65 + near_.b * 0.35;
        float hollow = smoothstep( 0.56, 0.34, ridge ) * close;
        diffuseColor.rgb *= 1.0 - hollow * vec3( 0.17, 0.10, 0.045 );
        diffuseColor.rgb += smoothstep( 0.58, 0.72, ridge ) * close * 0.045;
        float way = abs( here.x ) - 5.75 - 0.5 * sin( here.z * 0.37 ) - 0.16 * sin( here.z * 1.1 );
        float pace = here.z / 0.34;
        float foot = floor( pace );
        vec2 print_ = vec2( way - ( mod( foot, 2.0 ) - 0.5 ) * 0.22, ( pace - foot - 0.5 ) * 0.34 );
        float trodden = ( 1.0 - smoothstep( 0.045, 0.075, length( print_ * vec2( 1.25, 0.8 ) ) ) ) * close;
        diffuseColor.rgb *= 1.0 - trodden * vec3( 0.34, 0.22, 0.10 );
        // Where the snow runs out on the ice it is thin, and the ice shows through.
        float thin = 1.0 - smoothstep( 0.0, 0.13, here.y + ( near_.r - 0.5 ) * 0.1 );
        diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.80, 0.89, 0.94 ), thin * 0.75 );
        float far = smoothstep( 60.0, 130.0, length( here.xz ) );
        float heather = smoothstep( 0.5, 0.62, broad.g + broad.b * 0.35 - 0.12 ) * far;
        diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.32, 0.36, 0.40 ), heather * 0.75 );
        diffuseColor.rgb *= mix( vec3( 0.69, 0.86, 1.07 ), vec3( 1.07, 0.975, 0.87 ), sunReaching( here ) );`)
      .replace('#include <normal_fragment_maps>', `
        normal = normalize( normal + ( viewMatrix * vec4( ( near_.r - 0.5 ) * 0.42 + ( broad.a - 0.5 ) * 0.4, 0.0, ( near_.g - 0.5 ) * 0.42 + ( broad.b - 0.5 ) * 0.4, 0.0 ) ).xyz );`);
  });
}
