// Draws the loch: matt white frost, painted rings, and dark glassy lanes that mirror the bank.
import * as THREE from 'three';
import { litByTheSameSun, SHADE_GLSL } from '../sun-and-shade/shade-in-the-shaders.js';
import { HOUSE, LINES, SHEET } from '../rules/sheet-house-and-hog-lines.js';
import { cloudyNoise } from './cloudy-noise.js';

export function iceSurface(ice, look = ICE_LOOK) {
  const map = new THREE.DataTexture(new Uint8Array(ice.columns * ice.rows * 2), ice.columns, ice.rows, THREE.RGFormat);
  map.minFilter = map.magFilter = THREE.LinearFilter;
  map.needsUpdate = true;
  const uniforms = {
    iceMap: { value: map },
    iceSize: { value: new THREE.Vector2(ice.columns, ice.rows) },
    noiseMap: { value: cloudyNoise() },
    mirrorMap: { value: null },
    mirrorMatrix: { value: new THREE.Matrix4() },
    footprints: { value: Array.from({ length: MOST_FOOTPRINTS }, () => new THREE.Vector4()) },
    footprintCount: { value: 0 },
    glassDeep: { value: new THREE.Color(look.glassDeep) },
    glassPale: { value: new THREE.Color(look.glassPale) },
    frost: { value: new THREE.Color(look.frost) },
    ringOuter: { value: new THREE.Color(look.ringOuter) },
    ringInner: { value: new THREE.Color(look.ringInner) },
    buttonPaint: { value: new THREE.Color(look.button) },
    mirrorStrength: { value: look.mirror },
  };
  const material = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9, metalness: 0 });
  litByTheSameSun(material, function icePaint(shader) {
    Object.assign(shader.uniforms, uniforms);
    shader.fragmentShader = shader.fragmentShader
      .replace(SHADE_GLSL, `${SHADE_GLSL}\n${ICE_GLSL}`)
      .replace('#include <color_fragment>', 'vec3 world = whereInTheWorld(); Ice ice = lookAtTheIce( vec2( world.x, -world.z ) ); diffuseColor.rgb = ice.color;')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = ice.rough;')
      .replace('#include <normal_fragment_maps>', 'normal = normalize( normal + ( viewMatrix * vec4( ice.bump.x, 0.0, -ice.bump.y, 0.0 ) ).xyz );')
      .replace('#include <opaque_fragment>', `
        outgoingLight *= ice.contact;
        vec4 seen = mirrorMatrix * vec4( world, 1.0 );
        vec2 at = seen.xy / seen.w + ice.bump * 0.05;
        vec3 mirrored = texture2D( mirrorMap, at ).rgb * vec3( 0.52, 0.90, 0.92 );
        // A bright low sky must not wash the lane out: glass stays darker than frost from every side.
        mirrored /= 1.0 + 1.5 * max( mirrored.r, max( mirrored.g, mirrored.b ) );
        float facing = clamp( dot( normalize( vViewPosition ), normal ), 0.0, 1.0 );
        // Seen from low down the lane mirrors more, but its own deep colour stays: glass over dark water, never a grey stripe.
        mirrored *= mix( vec3( 1.0 ), vec3( 0.42, 0.72, 0.74 ), smoothstep( 0.45, 0.9, 1.0 - facing ) );
        float sheen = ice.glass * mirrorStrength * ( 0.5 + 0.5 * pow( 1.0 - facing, 3.0 ) );
        outgoingLight = mix( outgoingLight, mirrored, clamp( sheen, 0.0, 0.92 ) );
        outgoingLight += ice.sparkle * directLight.color * 0.35;
        #include <opaque_fragment>`);
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(260, 260), material);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.z = 18;
  mesh.receiveShadow = true;
  mesh.name = 'ice';
  return {
    mesh, uniforms,
    watch(other) { ice = other; },
    showPolish() {
      const bytes = map.image.data;
      for (let i = 0; i < ice.polish.length; i++) {
        bytes[i * 2] = ice.polish[i] * 255;
        bytes[i * 2 + 1] = ice.fresh[i] * 255;
      }
      map.needsUpdate = true;
    },
    setFootprints(list) {
      const count = Math.min(MOST_FOOTPRINTS, list.length);
      for (let i = 0; i < count; i++) uniforms.footprints.value[i].set(list[i].x, list[i].y, list[i].radius, list[i].dark);
      uniforms.footprintCount.value = count;
    },
  };
}

export const ICE_LOOK = {
  frost: '#f3f7f9', glassDeep: '#02302f', glassPale: '#0a6460',
  ringOuter: '#123c9b', ringInner: '#123c9b', button: '#bf4a1c', mirror: 0.9,
};

const MOST_FOOTPRINTS = 48;

const ICE_GLSL = /* glsl */`
uniform sampler2D iceMap, noiseMap, mirrorMap;
uniform vec2 iceSize;
uniform mat4 mirrorMatrix;
uniform vec4 footprints[${MOST_FOOTPRINTS}];
uniform int footprintCount;
uniform vec3 glassDeep, glassPale, frost, ringOuter, ringInner, buttonPaint;
uniform float mirrorStrength;
struct Ice { vec3 color; float rough; float glass; vec2 bump; float contact; float sparkle; };

vec2 smoothIce( vec2 uv ) {
  vec2 p = uv * iceSize - 0.5;
  vec2 i = floor( p ), f = p - i;
  vec2 w0 = ( 1.0 - f ) * ( 1.0 - f ) * ( 1.0 - f ) / 6.0;
  vec2 w1 = ( 4.0 - 6.0 * f * f + 3.0 * f * f * f ) / 6.0;
  vec2 w3 = f * f * f / 6.0;
  vec2 w2 = 1.0 - w0 - w1 - w3;
  vec2 s0 = w0 + w1, s1 = w2 + w3;
  vec2 a = ( i - 0.5 + w1 / s0 ) / iceSize, b = ( i + 1.5 + w3 / s1 ) / iceSize;
  return ( texture2D( iceMap, a ).rg * s0.x + texture2D( iceMap, vec2( b.x, a.y ) ).rg * s1.x ) * s0.y
       + ( texture2D( iceMap, vec2( a.x, b.y ) ).rg * s0.x + texture2D( iceMap, b ).rg * s1.x ) * s1.y;
}
float band( float d, float edge, float blur ) { return 1.0 - smoothstep( edge - blur, edge + blur, d ); }
float stripe( float d, float half_, float blur ) { return 1.0 - smoothstep( half_ - blur, half_ + blur, abs( d ) ); }

// Flat white bubbles that rose from the bed of the loch and froze on their way up: one in every third cell.
float frozenBubbles( vec2 p, float cell, float most ) {
  vec2 c = floor( p / cell );
  vec3 h = fract( sin( vec3( dot( c, vec2( 127.1, 311.7 ) ), dot( c, vec2( 269.5, 183.3 ) ), dot( c, vec2( 419.2, 371.9 ) ) ) ) * 43758.5453 );
  float radius = most * h.z * h.z;
  float d = length( p - ( c + 0.25 + 0.5 * h.xy ) * cell );
  float soft = max( fwidth( d ), 0.002 );
  return step( 0.36, h.z ) * ( 1.0 - smoothstep( radius - soft, radius + soft, d ) ) * ( 0.55 + 0.45 * smoothstep( 0.3, 1.0, d / max( radius, 0.001 ) ) );
}

vec4 paintedHouse( vec2 p, float blur ) {
  float d = length( p );
  vec4 paint = vec4( 0.0 );
  float outer = band( d, ${HOUSE.twelveFoot.toFixed(2)}, blur ) - band( d, ${HOUSE.eightFoot.toFixed(2)}, blur );
  float inner = band( d, ${HOUSE.fourFoot.toFixed(2)}, blur ) - band( d, ${HOUSE.button.toFixed(2)}, blur );
  paint = mix( paint, vec4( ringOuter, 1.0 ), outer );
  paint = mix( paint, vec4( ringInner, 1.0 ), inner );
  paint = mix( paint, vec4( buttonPaint, 1.0 ), band( d, ${HOUSE.button.toFixed(2)}, blur ) );
  return paint;
}

Ice lookAtTheIce( vec2 p ) {
  Ice ice;
  float blur = max( length( fwidth( p ) ) * 0.6, 0.004 );
  vec4 fine = texture2D( noiseMap, p * 0.9 );
  vec4 wide = texture2D( noiseMap, p * 0.071 + 0.37 );
  vec4 grain = texture2D( noiseMap, p * 4.7 );
  float onSheet = stripe( p.x, ${SHEET.halfWidth.toFixed(2)}, 0.02 ) * step( ${SHEET.start.toFixed(1)}, p.y ) * step( p.y, ${SHEET.end.toFixed(1)} );
  vec2 uv = vec2( ( p.x + ${SHEET.halfWidth.toFixed(2)} ) / ${SHEET.width.toFixed(1)}, ( p.y - ( ${SHEET.start.toFixed(1)} ) ) / ${SHEET.length.toFixed(1)} );
  vec2 polish = onSheet > 0.0 ? smoothIce( uv ) * onSheet : vec2( 0.0 );
  float sun = sunOnTheSheet( p, 0.0, sunPlan );

  // In the shade the lane is one clean pane; in the sun it breaks up into grains of frost.
  float grains = ( grain.r * 0.55 + fine.g * 0.45 - 0.5 ) * 1.5;
  float wet = min( 1.0, polish.g * 1.4 );
  float edge = polish.r + wet * 0.3 + grains * mix( 0.05, 0.62, sun * ( 1.0 - wet * 0.8 ) ) * ( 1.0 - polish.r * polish.r * 0.55 );
  ice.glass = smoothstep( 0.2, mix( 0.42, 0.62, sun * ( 1.0 - wet ) ), edge );

  // Matt frost: soft clouds, the long marks of the scraper along the sheet, and small feathers of rime.
  vec4 scraped = texture2D( noiseMap, vec2( p.x * 1.9, p.y * 0.055 ) + 0.13 );
  vec4 feather = texture2D( noiseMap, vec2( p.x * 2.3 + p.y * 0.5, p.y * 1.7 - p.x * 0.4 ) );
  vec3 frosted = frost * ( 0.955 + 0.13 * ( wide.r - 0.5 ) + 0.07 * ( fine.r - 0.5 ) );
  frosted *= 1.0 - 0.11 * smoothstep( 0.52, 0.78, scraped.r ) * onSheet;
  frosted += 0.055 * smoothstep( 0.55, 0.85, feather.g );
  float crystals = smoothstep( 0.45, 0.85, grain.g ) * 0.05;
  frosted -= crystals * vec3( 0.9, 0.5, 0.28 );
  // Old cracks that healed: pale seams under the frost, wandering across the loch.
  vec2 bent = p + ( wide.gb - 0.5 ) * 1.6;
  float seam = abs( texture2D( noiseMap, bent * 0.043 + 0.71 ).g - 0.5 );
  float seamWide = 0.0035 + fwidth( seam );
  float healed = ( 1.0 - smoothstep( 0.0, seamWide * 1.6, seam ) ) * smoothstep( 0.35, 0.6, wide.a );
  frosted -= healed * vec3( 0.17, 0.10, 0.055 );
  // Frost flowers: loose rosettes of rime, thickest where nobody has swept for days.
  float rosette = smoothstep( 0.50, 0.72, texture2D( noiseMap, bent * 0.31 + 0.19 ).r ) * smoothstep( 0.42, 0.7, feather.r );
  frosted -= ( 1.0 - rosette ) * 0.045 * vec3( 1.0, 0.72, 0.45 );

  vec4 paint = paintedHouse( p, blur ) + paintedHouse( p - vec2( 0.0, ${LINES.throwingTee.toFixed(2)} ), blur );
  vec3 linePaint = ringOuter * 0.8;
  float lines = stripe( p.x, 0.012, blur ) * step( ${LINES.hack.toFixed(2)}, p.y ) * step( p.y, ${LINES.back.toFixed(2)} )
    + stripe( p.y, 0.012, blur ) + stripe( p.y - ${LINES.back.toFixed(2)}, 0.012, blur )
    + stripe( p.y - ( ${LINES.throwingTee.toFixed(2)} ), 0.012, blur );
  float hog = stripe( p.y - ( ${LINES.hog.toFixed(2)} ), 0.05, blur ) + stripe( p.y - ( ${LINES.throwingHog.toFixed(2)} ), 0.05, blur );
  paint = mix( paint, vec4( linePaint, 0.8 ), clamp( lines, 0.0, 1.0 ) * ( 1.0 - paint.a ) * onSheet );
  paint = mix( paint, vec4( ringOuter, 1.0 ), clamp( hog, 0.0, 1.0 ) * onSheet );
  frosted = mix( frosted, mix( paint.rgb, frost, 0.03 + 0.13 * fine.b * feather.g ), paint.a );

  // Clear ice is deep: what lies in it is seen farther down the line of sight, so it shifts as the eye moves.
  float depth = wide.g * 0.6 + fine.b * 0.4;
  vec3 deep = mix( glassDeep, glassPale, smoothstep( 0.35, 0.8, depth ) * 0.7 );
  if ( ice.glass > 0.02 ) {
    vec3 sight = whereInTheWorld() - cameraPosition;
    vec2 down = vec2( sight.x, -sight.z ) / max( -sight.y, 0.2 ) * 0.7;
    float fracture = 0.0;
    for ( int i = 0; i < 5; i ++ ) {
      vec2 q = p + down * float( i ) * 0.022;
      float vein = smoothstep( 0.011, 0.0, abs( texture2D( noiseMap, q * 0.071 + 0.37 ).b - 0.5 ) ) + 0.6 * smoothstep( 0.010, 0.0, abs( texture2D( noiseMap, q * 0.19 ).a - 0.5 ) );
      fracture = max( fracture, vein * ( i == 0 ? 0.62 : 0.34 - 0.06 * float( i ) ) );
    }
    deep += fracture * vec3( 0.30, 0.50, 0.52 );
    deep += ( frozenBubbles( p + down * 0.03, 0.17, 0.035 ) * 0.42 + frozenBubbles( p + down * 0.12 + 7.3, 0.23, 0.045 ) * 0.22 + frozenBubbles( p + down * 0.24 + 3.1, 0.31, 0.06 ) * 0.10 ) * vec3( 0.52, 0.74, 0.76 );
  }
  deep = mix( deep, paint.rgb * 0.62, paint.a * 0.92 );

  // Off the sheet the loch keeps its own skin of wind-packed snow and old ice.
  float away = 1.0 - onSheet;
  float drift = smoothstep( 0.25, 0.75, wide.r * 0.7 + fine.r * 0.3 );
  vec3 wild = mix( vec3( 0.66, 0.79, 0.85 ), vec3( 0.95, 0.965, 0.98 ), drift );
  frosted = mix( frosted, wild, away );
  // Two painted side lines, and outside them the low bank of snow that the scraper pushed off the sheet.
  float over = abs( p.x ) - ${SHEET.halfWidth.toFixed(2)};
  float along = step( ${SHEET.start.toFixed(1)}, p.y ) * step( p.y, ${SHEET.end.toFixed(1)} );
  frosted = mix( frosted, ringOuter, stripe( over + 0.035, 0.022, blur ) * along * 0.85 );
  float lumps = ( fine.g - 0.5 ) * 0.34 + ( grain.r - 0.5 ) * 0.16;
  float heap = smoothstep( 0.0, 0.16, over + lumps * 0.3 ) * ( 1.0 - smoothstep( 0.30, 0.52, over + lumps ) ) * along * away;
  float litSide = sign( p.x ) * sunPlan.x > 0.0 ? 1.0 : -1.0;
  float slope_ = ( 0.26 + lumps * 0.4 - over ) * 5.0 * litSide;
  frosted = mix( frosted, vec3( 1.0 ) * ( 0.99 - 0.13 * clamp( slope_, -0.4, 1.0 ) ), heap * 0.9 );

  // Shade on white ice is luminous blue; the paint and the stones keep their own colours.
  frosted *= mix( mix( vec3( 0.61, 0.82, 1.08 ), vec3( 0.86, 0.94, 1.05 ), paint.a ), vec3( 1.12, 0.965, 0.79 ), sun );
  // The brushes push the rime aside: a thin white ridge of powder lies along both edges of a lane.
  float powder = smoothstep( 0.02, 0.12, polish.r ) * ( 1.0 - smoothstep( 0.16, 0.40, polish.r ) ) * ( 0.45 + 0.9 * grain.r ) * onSheet;
  frosted = mix( frosted, vec3( 1.02 ) * mix( vec3( 0.86, 0.95, 1.08 ), vec3( 1.05, 1.0, 0.94 ), sun ), clamp( powder, 0.0, 0.85 ) );
  // The lane lies a hair lower than the frost: the side next to the sun is in its own small shadow, the far side catches light.
  float towards = onSheet > 0.0 ? texture2D( iceMap, uv + sunPlan.xy * 0.055 / vec2( ${SHEET.width.toFixed(1)}, ${SHEET.length.toFixed(1)} ) ).r - polish.r : 0.0;
  deep *= 1.0 - 0.55 * clamp( -towards * 2.4, 0.0, 1.0 );
  deep += vec3( 0.10, 0.20, 0.21 ) * clamp( towards * 2.0, 0.0, 1.0 );
  ice.color = mix( frosted, deep, ice.glass );
  ice.rough = mix( 0.88, 0.09, ice.glass );
  ice.bump = ( fine.rg - 0.5 ) * mix( 0.10, 0.012, ice.glass ) + ( grain.rb - 0.5 ) * mix( 0.12, 0.0, ice.glass );
  ice.sparkle = ( 1.0 - ice.glass ) * smoothstep( 0.80, 0.9, texture2D( noiseMap, p * 9.3 ).b ) * 0.8;
  float contact = 1.0;
  for ( int i = 0; i < footprintCount; i ++ ) {
    vec4 f = footprints[ i ];
    float d = length( p - f.xy );
    contact *= 1.0 - f.w * ( 1.0 - smoothstep( f.z * 0.7, f.z * 2.1, d ) );
  }
  ice.contact = contact;
  return ice;
}
`;
