// Breath, ice dust and steam: small soft puffs that rise, spread and fade.
import * as THREE from 'three';

const MOST = 420;

export function breathInTheAir() {
  const puffs = Array.from({ length: MOST }, () => ({ life: 0, last: 1, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, size: 0, dust: 0 }));
  const position = new Float32Array(MOST * 3);
  const look = new Float32Array(MOST * 3);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(position, 3));
  geometry.setAttribute('look', new THREE.BufferAttribute(look, 3));
  const points = new THREE.Points(geometry, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, toneMapped: false, uniforms: { tall: { value: 800 } },
    vertexShader: `attribute vec3 look; varying vec2 vLook; uniform float tall;
      void main() { vec4 p = modelViewMatrix * vec4( position, 1.0 ); vLook = look.yz; gl_Position = projectionMatrix * p; gl_PointSize = look.x * tall * projectionMatrix[ 1 ][ 1 ] / max( 0.1, -p.z ); }`,
    fragmentShader: `varying vec2 vLook;
      void main() { float d = length( gl_PointCoord - 0.5 ) * 2.0; float a = vLook.x * ( vLook.y > 0.5 ? smoothstep( 1.0, 0.5, d ) : pow( max( 0.0, 1.0 - d ), 1.6 ) );
      gl_FragColor = vec4( mix( vec3( 0.93, 0.97, 1.0 ), vec3( 1.0, 1.0, 1.0 ), vLook.y ), a ); }`,
  }));
  points.frustumCulled = false;
  points.userData.notMirrored = true;
  points.renderOrder = 5;
  let next = 0;
  const throwOne = (p) => { Object.assign(puffs[next], p, { life: p.last }); next = (next + 1) % MOST; };
  return {
    points,
    setHeight(tall) { points.material.uniforms.tall.value = tall; },
    exhale(x, height, y, wayX, wayY) {
      throwOne({ x, y: height, z: -y, vx: wayX * 0.28, vy: 0.12, vz: -wayY * 0.28, size: 0.16, last: 1.1, dust: 0 });
    },
    dust(x, y, amount, force, chance = Math.random) {
      for (let i = 0; i < amount; i++) {
        const a = chance() * Math.PI * 2;
        const v = (0.3 + chance()) * force;
        const grain = chance();
        throwOne({ x, y: 0.03 + chance() * 0.05, z: -y, vx: Math.cos(a) * v, vy: 0.25 + chance() * 0.7 * force, vz: Math.sin(a) * v, size: 0.005 + grain * grain * 0.013, last: 0.35 + chance() * 0.45, dust: 1 });
      }
      // A hard knock also lifts a little cloud of rime that hangs over the ice for a moment.
      for (let i = 0; i < Math.min(9, Math.floor(amount / 16)); i++) {
        const a = chance() * Math.PI * 2;
        throwOne({ x: x + Math.cos(a) * 0.12, y: 0.05 + chance() * 0.06, z: -y + Math.sin(a) * 0.12, vx: Math.cos(a) * force * 0.5, vy: 0.12, vz: Math.sin(a) * force * 0.5, size: 0.2 + chance() * 0.16, last: 0.8, dust: 0 });
      }
    },
    move(dt) {
      puffs.forEach((p, i) => {
        if (p.life > 0) {
          p.life -= dt;
          p.x += p.vx * dt; p.y = Math.max(0.01, p.y + p.vy * dt); p.z += p.vz * dt;
          if (p.dust) p.vy -= 3.2 * dt; else { p.vx *= 1 - dt; p.vz *= 1 - dt; }
        }
        const t = p.life > 0 ? p.life / p.last : 0;
        position.set([p.x, p.y, p.z], i * 3);
        look.set([t > 0 ? p.size * (p.dust ? 1 : 1.9 - t) : 0, t > 0 ? (p.dust ? 0.95 * t : 0.3 * t) : 0, p.dust], i * 3);
      });
      geometry.attributes.position.needsUpdate = geometry.attributes.look.needsUpdate = true;
    },
  };
}
