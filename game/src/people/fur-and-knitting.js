// The stuff animals are made of: soft fur with a light rim, and knitted wool with rows of stitches.
import * as THREE from 'three';
import { litByTheSameSun, SHADE_GLSL } from '../sun-and-shade/shade-in-the-shaders.js';
import { cloudyNoise } from '../ice/cloudy-noise.js';

export function furAndKnitting({ stitches = 1 } = {}) {
  const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82, metalness: 0 });
  material.userData.variant = `-${stitches}`;
  return litByTheSameSun(material, function furAndWool(shader) {
    shader.uniforms.woolNoise = { value: cloudyNoise() };
    shader.uniforms.stitches = { value: stitches };
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float cloth; varying float vCloth; varying vec3 vRest;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvCloth = cloth; vRest = position;');
    shader.fragmentShader = shader.fragmentShader
      .replace(SHADE_GLSL, `${SHADE_GLSL}\n${WOOL_GLSL}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        float knit = smoothstep( 0.45, 0.55, vCloth );
        vec2 stitch = stitchAt( vRest );
        float strands = texture2D( woolNoise, vec2( atan( vRest.x, vRest.z ) * 1.9 + vRest.x * 2.0, vRest.y * 0.8 ) ).g;
        float tuft = texture2D( woolNoise, vRest.xy * 1.7 + vRest.z ).r;
        diffuseColor.rgb *= mix( 0.78 + 0.34 * strands + 0.16 * ( tuft - 0.5 ), stitch.x, knit );`)
      .replace('#include <opaque_fragment>', `
        float rim = pow( 1.0 - clamp( dot( normalize( vViewPosition ), normal ), 0.0, 1.0 ), 2.6 );
        float open = sunReaching( whereInTheWorld() );
        outgoingLight += diffuseColor.rgb * rim * mix( vec3( 0.38, 0.52, 0.70 ), vec3( 1.0, 0.70, 0.40 ), open ) * 0.62;
        #include <opaque_fragment>`);
  }, 0.56);
}

const WOOL_GLSL = /* glsl */`
varying float vCloth; varying vec3 vRest; uniform sampler2D woolNoise; uniform float stitches;
vec2 stitchAt( vec3 p ) {
  float around = atan( p.x, p.z ) * 11.0 * stitches;
  float up = p.y * 62.0 * stitches;
  float column = fract( around ) - 0.5;
  float row = fract( up + abs( column ) * 1.5 ) - 0.5;
  float leg = smoothstep( 0.52, 0.12, abs( row ) ) * smoothstep( 0.02, 0.16, abs( column ) ) * smoothstep( 0.5, 0.36, abs( column ) );
  float seen = 1.0 - smoothstep( 0.25, 0.9, fwidth( up ) );
  return vec2( mix( 0.93, 0.66 + 0.46 * leg, seen ), leg );
}
`;
