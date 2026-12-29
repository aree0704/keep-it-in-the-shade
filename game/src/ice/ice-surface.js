// Draws the loch: matt white frost, painted rings, and dark glassy lanes that mirror the bank.
import * as THREE from 'three';
import { litByTheSameSun, SHADE_GLSL } from '../sun-and-shade/shade-in-the-shaders.js';
import { HOUSE, LINES, SHEET } from '../rules/sheet-house-and-hog-lines.js';
import { cloudyNoise } from './cloudy-noise.js';

export function iceSurface(ice, look = ICE_LOOK) {
  const map = new THREE.DataTexture(new Uint8Array(ice.columns * ice.rows * 4), ice.columns, ice.rows, THREE.RGBAFormat);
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
        vec3 mirrored = texture2D( mirrorMap, at ).rgb;
        // Pines stand dark in the glass and the sky between them clear; but the lane stays darker than frost from every side.
        mirrored *= vec3( 0.26, 0.80, 0.82 );
        mirrored /= 1.0 + 0.9 * max( mirrored.r, max( mirrored.g, mirrored.b ) );
        float facing = clamp( dot( normalize( vViewPosition ), normal ), 0.0, 1.0 );
        // Seen from low down the lane is almost all mirror. The dark of the pines stays, the pale sky is held back by the deep water.
        float low_ = smoothstep( 0.45, 0.9, 1.0 - facing );
        mirrored = mix( mirrored, mirrored * mirrored * vec3( 1.25, 1.55, 1.5 ), low_ );
        float sheen = ice.glass * ice.glass * mirrorStrength * ( 0.40 + 0.58 * low_ );
        outgoingLight = mix( outgoingLight, mirrored, clamp( sheen, 0.0, 0.92 ) );
        // Polish has a grain: seen from above the bright sky is drawn out into long gleams along the way of the brushes.
        outgoingLight += ice.gleam * vec3( 0.17, 0.42, 0.45 ) * ( 1.0 - low_ );
        outgoingLight += ice.sparkle * directLight.color * 0.35;
        // Stones and people throw the same blue shade as the trees: what the shadow map takes from the sunlit ice is tinted like the shade.
        float open_ = max( directionalLight.color.r * ice.sun, 0.001 );
        float thrown_ = ice.sun * ( 1.0 - clamp( directLight.color.r / open_, 0.0, 1.0 ) );
        outgoingLight *= mix( vec3( 1.0 ), mix( vec3( 0.60, 0.83, 1.16 ), vec3( 0.72, 0.80, 0.92 ), max( ice.paint, ice.glass ) ), thrown_ );
        if ( mirrorStrength > 5.0 ) outgoingLight = texture2D( mirrorMap, seen.xy / seen.w ).rgb;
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
        bytes[i * 4] = ice.polish[i] * 255;
        bytes[i * 4 + 1] = ice.fresh[i] * 255;
        bytes[i * 4 + 2] = ice.worn[i] * 255;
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
  frost: '#f3f7f9', glassDeep: '#022d38', glassPale: '#0a6570',
  ringOuter: '#123c9b', ringInner: '#123c9b', button: '#f3f7f9', mirror: 0.9,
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
struct Ice { vec3 color; float rough; float glass; vec2 bump; float contact; float sparkle; float gleam; float sun; float paint; };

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
float chance( float n ) { return fract( sin( n * 127.1 + 11.7 ) * 43758.5453 ); }

// One layer of brush strokes laid slantwise across a lane: how far each one reaches out, how deep it polished, where it ends.
vec3 brushStrokes( vec2 p, float slant, float salt ) {
  float q = ( p.y + slant * p.x + 0.09 * sin( p.y * 2.3 + salt ) ) / 0.31 + salt;
  float k = floor( q ), f = ( q - k ) * 2.0 - 1.0;
  float seen = 1.0 - smoothstep( 0.35, 1.1, fwidth( q ) );
  float roundEnd = sqrt( max( 0.0, 1.0 - f * f ) );
  return vec3( mix( 0.4, chance( k + salt * 17.0 ) * roundEnd, seen ), ( chance( k * 1.7 + salt ) - 0.5 ) * seen, smoothstep( 0.72, 1.0, abs( f ) ) * seen );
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

// Pebble: the droplets that the ice maker sprinkles before a match. x: lit or shaded side of a drop, y: the drop itself, z: its luck.
vec3 pebble( vec2 p, vec2 towardsSun, vec2 astray ) {
  vec2 q = p / 0.052 + astray;
  q.x += 0.5 * mod( floor( q.y ), 2.0 );
  float seen = 1.0 - smoothstep( 0.35, 1.0, length( fwidth( p / 0.052 ) ) );
  vec2 c = floor( q );
  vec3 h = fract( sin( vec3( dot( c, vec2( 127.1, 311.7 ) ), dot( c, vec2( 269.5, 183.3 ) ), dot( c, vec2( 419.2, 371.9 ) ) ) ) * 43758.5453 );
  vec2 d = ( q - c - 0.5 - ( h.xy - 0.5 ) * 0.34 ) / ( 0.20 + 0.18 * h.z );
  float drop = 1.0 - smoothstep( 0.6, 1.15, length( d ) );
  return vec3( drop * dot( d, normalize( towardsSun + 1e-4 ) ) * seen, ( 1.0 - smoothstep( 0.25, 0.7, length( d ) ) ) * seen, h.x );
}

// Whoever plays here walks back along the side of the sheet on paws: one broad pad and three toes, left and right in turn.
float pawPrints( vec2 p, float way, float salt, float ahead ) {
  float along = p.y * ahead / 0.52 + salt;
  float k = floor( along );
  float x = p.x - way - 0.13 * sin( p.y * 0.83 + salt ) - 0.07 * sin( p.y * 2.1 + salt * 3.0 );
  vec2 d = vec2( x * ahead - ( mod( k, 2.0 ) * 2.0 - 1.0 ) * 0.14, ( along - k - 0.45 - 0.12 * chance( k + salt ) ) * 0.52 ) / 1.5;
  float pad = length( ( d + vec2( 0.0, 0.022 ) ) / vec2( 0.066, 0.054 ) );
  float toes = min( length( d - vec2( 0.0, 0.074 ) ), length( vec2( abs( d.x ) - 0.052, d.y - 0.052 ) ) ) / 0.025;
  float shape = min( pad, toes );
  float soft = max( 0.18, fwidth( p.y ) * 14.0 );
  return 1.0 - smoothstep( 1.0 - soft, 1.0 + soft, shape );
}

vec4 paintedHouse( vec2 p, float blur ) {
  float d = length( p );
  vec4 paint = vec4( 0.0 );
  float outer = band( d, ${HOUSE.twelveFoot.toFixed(2)}, blur ) - band( d, ${HOUSE.eightFoot.toFixed(2)}, blur );
  float inner = band( d, ${HOUSE.fourFoot.toFixed(2)}, blur ) - band( d, ${HOUSE.button.toFixed(2)}, blur );
  paint = mix( paint, vec4( ringOuter, 1.0 ), outer );
  paint = mix( paint, vec4( ringInner, 1.0 ), inner );
  // The button is white paint with the two centre lines crossing in it: nobody takes it for a stone.
  float cross_ = max( stripe( p.x, 0.012, blur ), stripe( p.y, 0.012, blur ) );
  paint = mix( paint, vec4( mix( buttonPaint, ringOuter, cross_ * 0.85 ), 1.0 ), band( d, ${HOUSE.button.toFixed(2)}, blur ) );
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

  // A lane is made of strokes: two layers of them, slanted against each other, each one ending where its brush turned round.
  vec3 there = brushStrokes( p, 0.95, 0.0 ), back = brushStrokes( p, -0.8, 5.3 );
  if ( onSheet > 0.0 ) {
    vec2 aside = vec2( 0.09 / ${SHEET.width.toFixed(1)}, 0.0 );
    float slopeAcross = smoothIce( uv + aside ).r - smoothIce( uv - aside ).r;
    float inwards = slopeAcross / ( abs( slopeAcross ) + 0.06 );
    // Only a breath of the single strokes is left at the rim: a lane has the long smooth edge of poured glass.
    float reach = max( there.x, back.x ) * 0.026 - 0.008;
    polish = smoothIce( uv + vec2( inwards * reach / ${SHEET.width.toFixed(1)}, 0.0 ) ) * onSheet;
  }

  // In the shade frost turns to glass softly, stroke by stroke; in the sun the glass breaks up into grains of frost.
  float grains = ( grain.r * 0.6 + fine.g * 0.4 - 0.5 ) * 1.7;
  float bristles = texture2D( noiseMap, vec2( ( p.x - 0.5 * p.y ) * 0.5, ( p.y + 0.95 * p.x ) * 5.0 ) ).b - 0.5;
  float wet = min( 1.0, polish.g * 1.4 );
  float eaten = sun * ( 1.0 - wet * 0.85 );
  float swept = smoothstep( 0.01, 0.09, polish.r );
  float edge = polish.r + wet * 0.22 + swept * mix( bristles * 0.08, grains * 0.85, eaten ) * ( 1.0 - polish.r * polish.r * 0.55 );
  ice.glass = smoothstep( mix( 0.08, 0.26, eaten ), mix( 0.40, 0.46, eaten ), edge );
  // From its rim inwards the lane clears: a milky skin first, then black water-clear glass.
  float clear_ = smoothstep( 0.24, 0.60, edge );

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
  // Wind has blown the rime into long loose drifts across the sheet; between them the loch shows through a little darker.
  vec2 blown = vec2( bent.x * 0.34 + bent.y * 0.10, bent.y * 0.10 - bent.x * 0.05 );
  float drifts = texture2D( noiseMap, blown + 0.43 ).b * 0.7 + feather.b * 0.3;
  frosted *= 1.0 - 0.13 * smoothstep( 0.56, 0.36, drifts ) * vec3( 1.0, 0.72, 0.5 );
  frosted += 0.05 * smoothstep( 0.60, 0.78, drifts );
  // The traffic of the day: where stones ran and brushes worked, the rime is thin and the ice a little greyer, drawn out along the way.
  float worn = onSheet > 0.0 ? texture2D( iceMap, uv ).b * onSheet : 0.0;
  float scuffs = texture2D( noiseMap, vec2( p.x * 2.6 + p.y * 0.03, p.y * 0.09 ) + 0.52 ).g * 0.6 + bristles * 0.35 + 0.17;
  worn *= smoothstep( 0.28, 0.62, scuffs );
  frosted *= 1.0 - worn * mix( vec3( 0.40, 0.23, 0.11 ), vec3( 0.27, 0.15, 0.07 ), sun );

  vec4 paint = paintedHouse( p, blur ) + paintedHouse( p - vec2( 0.0, ${LINES.throwingTee.toFixed(2)} ), blur );
  vec3 linePaint = ringOuter * 0.8;
  float lines = stripe( p.x, 0.012, blur ) * step( ${LINES.hack.toFixed(2)}, p.y ) * step( p.y, ${LINES.back.toFixed(2)} )
    + stripe( p.y, 0.012, blur ) + stripe( p.y - ${LINES.back.toFixed(2)}, 0.012, blur )
    + stripe( p.y - ( ${LINES.throwingTee.toFixed(2)} ), 0.012, blur );
  float hog = stripe( p.y - ( ${LINES.hog.toFixed(2)} ), 0.05, blur ) + stripe( p.y - ( ${LINES.throwingHog.toFixed(2)} ), 0.05, blur );
  paint = mix( paint, vec4( linePaint, 0.8 ), clamp( lines, 0.0, 1.0 ) * ( 1.0 - paint.a ) * onSheet );
  paint = mix( paint, vec4( ringOuter, 1.0 ), clamp( hog, 0.0, 1.0 ) * onSheet );
  frosted = mix( frosted, mix( paint.rgb, frost, 0.02 + 0.10 * smoothstep( 0.3, 0.8, wide.g * 0.6 + feather.g * 0.4 ) ) * ( 0.96 + 0.08 * fine.r ), paint.a );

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
  // Where strokes overlap the glass is a shade clearer or milkier; the turn of each stroke leaves a hair of rime.
  float strokes = there.y * 0.6 + back.y * 0.5;
  deep *= 1.0 + strokes * 0.5;
  deep += max( there.z, back.z * 0.8 ) * 0.035 * vec3( 0.6, 0.9, 0.95 ) * fine.a;
  deep = mix( vec3( 0.16, 0.40, 0.47 ) * ( 0.85 + 0.3 * fine.g ), deep, clear_ );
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
  if ( away > 0.5 && over < 2.4 ) {
    float prints = max( max( pawPrints( p, 3.18, 0.3, 1.0 ), pawPrints( p, -3.30, 1.7, 1.0 ) ), max( pawPrints( p, 3.86, 4.1, -1.0 ), pawPrints( p, -4.02, 2.9, -1.0 ) ) );
    // Here and there the wind has blown them full again.
    prints *= 0.15 + 0.85 * smoothstep( 0.40, 0.56, wide.b * 0.7 + fine.a * 0.3 );
    frosted *= 1.0 - prints * along * vec3( 0.48, 0.28, 0.12 );
  }

  // Shade on white ice is luminous blue; the paint and the stones keep their own colours.
  frosted *= mix( mix( vec3( 0.61, 0.82, 1.08 ), vec3( 0.86, 0.94, 1.05 ), paint.a ), vec3( 1.13, 0.972, 0.80 ), sun );
  // Where the wind took the rime, the blue of the loch comes up through the sunlit ice.
  frosted *= mix( vec3( 1.0 ), vec3( 0.79, 0.94, 1.08 ), sun * smoothstep( 0.54, 0.36, drifts ) * ( 1.0 - paint.a ) * onSheet );
  vec3 drops = pebble( p, sunPlan.xy, ( wide.ba - 0.5 ) * 9.0 ) * onSheet;
  frosted *= 1.0 + drops.x * mix( 0.12, 0.34, sun ) * ( 1.0 - paint.a * 0.45 ) * ( 1.0 - worn * 0.7 );
  // The brushes push the rime aside: a thin white ridge of powder lies along both edges of a lane.
  float powder = smoothstep( 0.01, 0.10, polish.r ) * ( 1.0 - smoothstep( 0.12, 0.34, polish.r ) ) * smoothstep( 0.34, 0.72, grain.r * 0.5 + max( there.x, back.x ) * 0.5 ) * onSheet;
  frosted = mix( frosted, vec3( 1.02 ) * mix( vec3( 0.86, 0.95, 1.08 ), vec3( 1.05, 1.0, 0.94 ), sun ), clamp( powder, 0.0, 0.85 ) );
  // The lane lies a hair lower than the frost: the side next to the sun is in its own small shadow, the far side catches light.
  float towards = onSheet > 0.0 ? texture2D( iceMap, uv + sunPlan.xy * 0.055 / vec2( ${SHEET.width.toFixed(1)}, ${SHEET.length.toFixed(1)} ) ).r - polish.r : 0.0;
  deep *= 1.0 - 0.55 * clamp( -towards * 2.4, 0.0, 1.0 );
  deep += vec3( 0.10, 0.20, 0.21 ) * clamp( towards * 2.0, 0.0, 1.0 );
  ice.color = mix( frosted, deep, ice.glass );
  ice.rough = mix( 0.88, 0.09, ice.glass );
  ice.bump = ( fine.rg - 0.5 ) * mix( 0.10, 0.03, ice.glass ) + ( grain.rb - 0.5 ) * mix( 0.12, 0.0, ice.glass );
  // Each stroke lies at its own slight tilt, so that the mirrored pines break from stroke to stroke.
  ice.bump += vec2( back.y * 0.06, strokes * 0.16 ) * ice.glass;
  float grainOfPolish = texture2D( noiseMap, vec2( p.x * 1.15 + 0.05 * wide.g, p.y * 0.034 ) + 0.61 ).r * 0.65 + texture2D( noiseMap, vec2( p.x * 3.1, p.y * 0.06 ) + 0.27 ).g * 0.35;
  ice.gleam = clear_ * ice.glass * smoothstep( 0.50, 0.72, grainOfPolish ) * ( 1.0 - paint.a * 0.6 ) * 0.42;
  ice.sparkle = ( 1.0 - ice.glass ) * smoothstep( 0.80, 0.9, texture2D( noiseMap, p * 9.3 ).b ) * 0.8;
  // One drop in thirty stands just right and throws the sun back.
  ice.sparkle += ( 1.0 - ice.glass ) * sun * drops.y * step( 0.975, drops.z ) * ( 4.0 - 2.6 * paint.a );
  // The sun is eating here: melt between the last grains of glass glitters.
  float melting = sun * smoothstep( 0.03, 0.14, polish.r ) * ( 1.0 - smoothstep( 0.45, 0.8, polish.r ) );
  ice.sparkle += melting * smoothstep( 0.74, 0.84, texture2D( noiseMap, p * 6.1 + 0.37 ).a ) * 7.0;
  float contact = 1.0;
  for ( int i = 0; i < footprintCount; i ++ ) {
    vec4 f = footprints[ i ];
    float d = length( p - f.xy );
    contact *= 1.0 - f.w * ( 1.0 - smoothstep( f.z * 0.7, f.z * 2.1, d ) );
  }
  ice.contact = contact;
  ice.sun = sun;
  ice.paint = paint.a;
  return ice;
}
`;
