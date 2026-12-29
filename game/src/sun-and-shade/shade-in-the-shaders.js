// Gives every material the same shade the rules use: the sunlight of each pixel is cut by the silhouettes on the bank.
import * as THREE from 'three';

// `share`: a low sun hits upright things five times harder than the ice; they take only a part of it, or they burn out.
export function litByTheSameSun(material, extend, share = 1) {
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, SHADE_UNIFORMS);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\n${SHADE_GLSL}`)
      .replace('#include <lights_fragment_begin>', THREE.ShaderChunk.lights_fragment_begin.replace(
        'getDirectionalLightInfo( directionalLight, directLight );',
        'getDirectionalLightInfo( directionalLight, directLight ); directLight.color *= sunReaching( whereInTheWorld() ) * SUN_SHARE;',
      ).replaceAll('SUN_SHARE', share.toFixed(2)));
    extend?.(shader);
  };
  material.customProgramCacheKey = () => `${extend?.name ?? 'shade'}-${material.type}-${share}${material.userData.variant ?? ''}`;
  return material;
}

export const MOST_CASTERS = 48;

export const SHADE_UNIFORMS = {
  casters: { value: Array.from({ length: MOST_CASTERS }, () => new THREE.Vector4()) },
  casterShapes: { value: new Float32Array(MOST_CASTERS) },
  casterCount: { value: 0 },
  sunPlan: { value: new THREE.Vector3(1, 0, 0.2) },
};

export function setTheShade(sun, casters) {
  const count = Math.min(MOST_CASTERS, casters.length);
  for (let i = 0; i < count; i++) {
    const c = casters[i];
    SHADE_UNIFORMS.casters.value[i].set(c.x, c.y, c.radius, c.height);
    SHADE_UNIFORMS.casterShapes.value[i] = c.shape;
  }
  SHADE_UNIFORMS.casterCount.value = count;
  SHADE_UNIFORMS.sunPlan.value.set(sun.towardsX, sun.towardsY, sun.slope);
}

export const SHADE_GLSL = /* glsl */`
uniform vec4 casters[${MOST_CASTERS}];
uniform float casterShapes[${MOST_CASTERS}];
uniform int casterCount;
uniform vec3 sunPlan;
vec3 whereInTheWorld() {
  return ( vec4( -vViewPosition, 0.0 ) * viewMatrix ).xyz + cameraPosition;
}
float sunOnTheSheet( vec2 p, float height, vec3 sun ) {
  float light = 1.0;
  for ( int i = 0; i < casterCount; i ++ ) {
    vec2 d = casters[ i ].xy - p;
    float along = dot( d, sun.xy );
    if ( along <= 0.0 ) continue;
    float across = abs( d.x * sun.y - d.y * sun.x );
    if ( across > casters[ i ].z + 1.2 ) continue;
    float t = ( height + along * sun.z ) / casters[ i ].w;
    if ( t >= 1.0 ) continue;
    float shape = casterShapes[ i ];
    float wide = shape > 1.5 ? sqrt( 1.0 - t * t ) : ( shape > 0.5 ? 1.0 : min( 1.0, 1.12 * ( 1.0 - t ) ) * ( 1.17 - 0.34 * fract( t * 44.0 ) ) );
    float halfWide = casters[ i ].z * wide;
    float penumbra = 0.03 + along * 0.007;
    light *= 1.0 - smoothstep( 0.0, 1.0, ( halfWide + penumbra - across ) / ( 2.0 * penumbra ) );
    if ( light < 0.004 ) return 0.0;
  }
  return light;
}
float sunReaching( vec3 world ) {
  return sunOnTheSheet( vec2( world.x, -world.z ), max( world.y, 0.0 ), sunPlan );
}
`;
