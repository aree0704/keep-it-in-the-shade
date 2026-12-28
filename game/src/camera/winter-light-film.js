// The last step of the picture: smooth edges, a gentle glow around the brightest ice, honey light and blue shade.
import * as THREE from 'three';

export function winterFilm(renderer, width, height) {
  const scene = new THREE.WebGLRenderTarget(width, height, { type: THREE.HalfFloatType, samples: 4 });
  const glows = [];
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2));
  quad.frustumCulled = false;
  const flat = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const pick = pass(PICK, { from: { value: null }, texel: { value: new THREE.Vector2() }, first: { value: 1 } });
  const spread = pass(SPREAD, { from: { value: null }, wider: { value: null }, texel: { value: new THREE.Vector2() } });
  const develop = pass(DEVELOP, {
    picture: { value: scene.texture }, glow: { value: null },
    exposure: { value: 1 }, glowStrength: { value: 0.16 }, corner: { value: 0.22 }, blurAll: { value: 0 },
  });

  function draw(material, target) {
    quad.material = material;
    renderer.setRenderTarget(target);
    renderer.render(quad, flat);
  }
  function resize(w, h) {
    scene.setSize(w, h);
    for (const g of glows) g.dispose();
    glows.length = 0;
    for (let i = 1; i <= 5; i++) {
      glows.push(new THREE.WebGLRenderTarget(Math.max(2, w >> i), Math.max(2, h >> i), { type: THREE.HalfFloatType }));
    }
  }
  resize(width, height);
  return {
    settings: develop.uniforms,
    resize,
    render(world, camera) {
      renderer.setRenderTarget(scene);
      renderer.clear();
      renderer.render(world, camera);
      let from = scene;
      glows.forEach((glow, i) => {
        pick.uniforms.from.value = from.texture;
        pick.uniforms.texel.value.set(1 / from.width, 1 / from.height);
        pick.uniforms.first.value = i === 0 ? 1 : 0;
        draw(pick, glow);
        from = glow;
      });
      for (let i = glows.length - 1; i > 0; i--) {
        spread.uniforms.from.value = glows[i].texture;
        spread.uniforms.texel.value.set(1 / glows[i].width, 1 / glows[i].height);
        draw(spread, glows[i - 1]);
      }
      develop.uniforms.picture.value = scene.texture;
      develop.uniforms.glow.value = glows[0].texture;
      draw(develop, null);
    },
  };
}

function pass(fragmentShader, uniforms) {
  const material = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: 'varying vec2 at; void main() { at = uv; gl_Position = vec4( position.xy, 0.0, 1.0 ); }',
    fragmentShader, depthTest: false, depthWrite: false, toneMapped: false,
  });
  if (fragmentShader === SPREAD) {
    material.blending = THREE.CustomBlending;
    material.blendSrc = THREE.OneFactor;
    material.blendDst = THREE.OneFactor;
  }
  return material;
}

const PICK = /* glsl */`
varying vec2 at; uniform sampler2D from; uniform vec2 texel; uniform float first;
vec3 look( vec2 o ) { return min( texture2D( from, at + o * texel ).rgb, vec3( 12.0 ) ); }
void main() {
  vec3 c = look( vec2( -1.0 ) ) + look( vec2( 1.0, -1.0 ) ) + look( vec2( -1.0, 1.0 ) ) + look( vec2( 1.0 ) );
  c *= 0.25;
  if ( first > 0.5 ) { float b = max( c.r, max( c.g, c.b ) ); c *= smoothstep( 0.95, 1.9, b ); }
  gl_FragColor = vec4( c, 1.0 );
}`;

const SPREAD = /* glsl */`
varying vec2 at; uniform sampler2D from; uniform vec2 texel;
void main() {
  vec3 c = texture2D( from, at ).rgb * 4.0;
  c += ( texture2D( from, at + vec2( texel.x, 0.0 ) ).rgb + texture2D( from, at - vec2( texel.x, 0.0 ) ).rgb ) * 2.0;
  c += ( texture2D( from, at + vec2( 0.0, texel.y ) ).rgb + texture2D( from, at - vec2( 0.0, texel.y ) ).rgb ) * 2.0;
  c += texture2D( from, at + texel ).rgb + texture2D( from, at - texel ).rgb;
  c += texture2D( from, at + vec2( texel.x, -texel.y ) ).rgb + texture2D( from, at + vec2( -texel.x, texel.y ) ).rgb;
  gl_FragColor = vec4( c / 16.0 * 0.8, 1.0 );
}`;

const DEVELOP = /* glsl */`
varying vec2 at; uniform sampler2D picture, glow; uniform float exposure, glowStrength, corner;
vec3 keepHue( vec3 c ) {
  float low = min( c.r, min( c.g, c.b ) );
  float lift = low < 0.08 ? low - 6.25 * low * low : 0.04;
  c -= lift;
  float peak = max( c.r, max( c.g, c.b ) );
  const float start = 0.72;
  if ( peak < start ) return c;
  float room = 1.0 - start;
  float next = 1.0 - room * room / ( peak + room - start );
  c *= next / peak;
  float fade = 1.0 - 1.0 / ( 0.18 * ( peak - next ) + 1.0 );
  return mix( c, vec3( next ), fade );
}
void main() {
  vec3 c = texture2D( picture, at ).rgb + texture2D( glow, at ).rgb * glowStrength;
  c *= exposure;
  c = keepHue( c );
  float light = dot( c, vec3( 0.2126, 0.7152, 0.0722 ) );
  c = mix( vec3( light ), c, 1.14 );
  c = mix( c, c * c * ( 3.0 - 2.0 * c ), 0.16 );
  vec2 d = at - 0.5;
  c *= 1.0 - corner * smoothstep( 0.35, 0.95, length( d * vec2( 1.15, 1.0 ) ) * 1.25 );
  c = clamp( c, 0.0, 1.0 );
  vec3 s = mix( c * 12.92, 1.055 * pow( c, vec3( 1.0 / 2.4 ) ) - 0.055, step( 0.0031308, c ) );
  float dither = fract( sin( dot( gl_FragCoord.xy, vec2( 12.9898, 78.233 ) ) ) * 43758.5453 ) / 255.0;
  gl_FragColor = vec4( s + dither - 0.5 / 255.0, 1.0 );
}`;
