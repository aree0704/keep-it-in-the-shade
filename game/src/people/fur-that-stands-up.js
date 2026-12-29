// Fur and wool that stand away from the body: thin coats laid over the skin, each a little farther out and with fewer hairs.
import * as THREE from 'three';
import { litByTheSameSun, SHADE_GLSL } from '../sun-and-shade/shade-in-the-shaders.js';
import { cloudyNoise } from '../ice/cloudy-noise.js';

const COATS = 7;
let stuff = null;

// Lays the coats over a mesh (skinned or not). `show(n)` keeps the first n of them; far from the eye none is needed.
export function furThatStandsUp(mesh, skeleton = null) {
  stuff ??= Array.from({ length: COATS }, (_, i) => coat((i + 1) / COATS));
  const coats = stuff.map((material, i) => {
    const layer = skeleton ? new THREE.SkinnedMesh(mesh.geometry, material) : new THREE.Mesh(mesh.geometry, material);
    layer.receiveShadow = true;
    layer.frustumCulled = false;
    layer.visible = false;
    layer.renderOrder = 1 + i;
    layer.userData.notMirrored = true;
    if (skeleton) layer.bind(skeleton, new THREE.Matrix4());
    mesh.parent.add(layer);
    layer.position.copy(mesh.position);
    return layer;
  });
  return {
    show(count, geometry) {
      const every = count >= COATS ? 1 : 2;
      coats.forEach((layer, i) => {
        layer.visible = count > 0 && (i + 1) % every === 0;
        if (layer.geometry !== geometry) layer.geometry = geometry;
      });
    },
  };
}

function coat(height) {
  const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, metalness: 0, alphaToCoverage: true });
  return litByTheSameSun(material, function standingFur(shader) {
    shader.uniforms.woolNoise = { value: cloudyNoise() };
    shader.uniforms.height = { value: height };
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>
        attribute float cloth; uniform float height; varying float vCloth; varying vec3 vRest; varying vec3 vWay;
        // Short on the face and the boots, longest on the cheeks and the back; wool has only a little fuzz.
        float furLength( vec3 p ) {
          float face = smoothstep( 0.88, 0.93, p.y ) * smoothstep( 0.03, 0.12, p.z );
          float boots = 1.0 - smoothstep( 0.07, 0.13, p.y );
          return mix( 0.021, 0.008, smoothstep( 0.4, 0.6, cloth ) ) * ( 1.0 - 0.82 * face ) * ( 1.0 - boots );
        }`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vCloth = cloth; vRest = position; vWay = objectNormal;
        float grown = furLength( position ) * height;
        transformed += objectNormal * grown + vec3( 0.0, -0.45 * grown * height, 0.0 );`);
    shader.fragmentShader = shader.fragmentShader
      .replace(SHADE_GLSL, `${SHADE_GLSL}\n${HAIR_GLSL}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        float knit = smoothstep( 0.45, 0.55, vCloth );
        vec2 hair = hairAt( vRest, vWay, height, knit );
        if ( hair.x < 0.02 ) discard;
        diffuseColor.a = hair.x;
        diffuseColor.rgb *= mix( 0.62, 1.22, height ) * ( 0.8 + 0.4 * hair.y );`)
      .replace('#include <opaque_fragment>', `
        float rim = pow( 1.0 - clamp( dot( normalize( vViewPosition ), normal ), 0.0, 1.0 ), 2.0 );
        float open = sunReaching( whereInTheWorld() );
        outgoingLight += diffuseColor.rgb * rim * mix( vec3( 0.38, 0.52, 0.70 ), vec3( 1.0, 0.70, 0.40 ), open ) * 0.75;
        #include <opaque_fragment>`);
  }, 0.56);
}

const HAIR_GLSL = /* glsl */`
varying float vCloth; varying vec3 vRest; varying vec3 vWay; uniform sampler2D woolNoise; uniform float height;
// One hair to a cell of the skin, seen flat from the side it grows to; x: how much of it is here, y: how light it is.
vec2 hairAt( vec3 p, vec3 way, float up, float knit ) {
  vec3 a = abs( way );
  vec2 q = a.x > a.y && a.x > a.z ? p.yz : ( a.y > a.z ? p.xz : p.xy );
  vec2 lean = vec2( texture2D( woolNoise, q * 0.9 ).r, texture2D( woolNoise, q * 0.9 + 0.4 ).g ) - 0.5;
  q = ( q + lean * 0.012 * up ) * mix( 185.0, 150.0, knit );
  vec2 cell = floor( q );
  vec3 h = fract( sin( vec3( dot( cell, vec2( 127.1, 311.7 ) ), dot( cell, vec2( 269.5, 183.3 ) ), dot( cell, vec2( 419.2, 371.9 ) ) ) ) * 43758.5453 );
  float long_ = mix( 0.35 + 0.65 * h.z, h.z * h.z, knit );
  float d = length( q - cell - 0.5 - ( h.xy - 0.5 ) * 0.4 );
  float thick = mix( 0.72, 0.42, knit ) * ( 1.0 - 0.75 * up / max( long_, 0.01 ) );
  float soft = clamp( fwidth( q.x ) + fwidth( q.y ), 0.08, 0.7 );
  float here = up < long_ ? 1.0 - smoothstep( thick - soft, thick + soft * 0.5, d ) : 0.0;
  return vec2( here, h.x );
}
`;
