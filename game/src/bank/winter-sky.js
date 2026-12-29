// A clear winter sky with a low honey sun, and the picture of it that stones and lanes reflect.
import * as THREE from 'three';
import { cloudyNoise } from '../ice/cloudy-noise.js';

export function winterSky() {
  const uniforms = { sunAt: { value: new THREE.Vector3(0, 0.3, 1) }, low: { value: 0 }, cloudMap: { value: cloudyNoise() } };
  const dome = new THREE.Mesh(new THREE.SphereGeometry(230, 40, 24), new THREE.ShaderMaterial({
    uniforms, side: THREE.BackSide, depthWrite: false, toneMapped: false,
    vertexShader: 'varying vec3 way; void main() { way = normalize( position ); gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 ); }',
    fragmentShader: /* glsl */`
      varying vec3 way; uniform vec3 sunAt; uniform float low; uniform sampler2D cloudMap;
      void main() {
        vec3 d = normalize( way );
        float up = clamp( d.y, 0.0, 1.0 );
        vec3 top = mix( vec3( 0.10, 0.30, 0.56 ), vec3( 0.10, 0.25, 0.48 ), low );
        vec3 middle = mix( vec3( 0.36, 0.62, 0.86 ), vec3( 0.46, 0.60, 0.76 ), low );
        vec3 rim = mix( vec3( 0.80, 0.88, 0.93 ), vec3( 1.10, 0.80, 0.52 ), low );
        vec3 c = mix( middle, top, smoothstep( 0.12, 0.75, up ) );
        c = mix( rim, c, smoothstep( 0.0, 0.26, up ) );
        // A few long streaks of high cloud: they give the glassy lanes something to mirror.
        vec2 q = d.xz / ( up + 0.16 );
        vec4 a = texture2D( cloudMap, vec2( q.x * 0.33 + q.y * 0.10, q.y * 0.13 - q.x * 0.03 ) + 0.21 );
        vec4 b = texture2D( cloudMap, vec2( q.x * 1.1 + q.y * 0.35, q.y * 0.45 ) );
        float streak = smoothstep( 0.46, 0.80, a.r * 0.74 + b.g * 0.26 ) * smoothstep( 0.04, 0.22, up );
        vec3 lit = mix( vec3( 0.86, 0.90, 0.94 ), vec3( 1.04, 0.80, 0.62 ), low );
        c = mix( c, lit, streak * mix( 0.7, 0.36, smoothstep( 0.4, 0.9, up ) ) );
        float near_ = max( dot( d, sunAt ), 0.0 );
        c += vec3( 1.0, 0.72, 0.38 ) * ( pow( near_, 9.0 ) * 0.42 + pow( near_, 90.0 ) * 0.9 );
        c += vec3( 9.0, 7.6, 5.4 ) * smoothstep( 0.9993, 0.9997, near_ );
        gl_FragColor = vec4( c, 1.0 );
      }`,
  }));
  dome.name = 'sky';
  dome.frustumCulled = false;
  return { dome, uniforms };
}

export function reflectTheSky(renderer, scene, sky) {
  const maker = new THREE.PMREMGenerator(renderer);
  const only = new THREE.Scene();
  only.add(sky.dome.clone());
  const ground = new THREE.Mesh(new THREE.CircleGeometry(200, 24).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#c8dbe8' }));
  ground.position.y = -3;
  only.add(ground);
  const made = maker.fromScene(only, 0, 0.5, 400);
  scene.environment = made.texture;
  maker.dispose();
  return made;
}
