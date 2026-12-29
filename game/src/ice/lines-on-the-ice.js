// Thin lines laid on the ice: the called path, the path without brushes, and the dotted edge of the shade at the next end.
import * as THREE from 'three';

export function linesOnTheIce(scene) {
  const lines = new Map();
  const chalked = new Map();
  return {
    // points: [[x, y], ...]; dash: metres of line and gap; fade: share at the start that fades in; grow: how wide it is at its end, as a share of its start
    lay(name, points, { color = '#ffffff', wide = 0.035, dash = [0, 0], strength = 1, height = 0.006, fade = 0, grow = 1 } = {}) {
      this.lift(name);
      if (!points || points.length < 2) return;
      // A line that is laid again takes up its old chalk: a new one would have to be compiled at every move of the mouse.
      const mesh = chalked.get(name) ?? new THREE.Mesh(undefined, chalk());
      chalked.set(name, mesh);
      const { uniforms } = mesh.material;
      uniforms.color.value.set(color);
      uniforms.dash.value.set(dash[0], dash[0] + dash[1]);
      uniforms.strength.value = strength;
      uniforms.fade.value = fade;
      mesh.geometry = ribbon(points, wide, grow);
      mesh.position.y = height;
      mesh.renderOrder = 3;
      mesh.userData.notMirrored = true;
      lines.set(name, mesh);
      scene.add(mesh);
    },
    // Something that stands on the ice as part of a drawing, such as a ghost stone; it is kept, not thrown away.
    stand(name, object) {
      lines.set(name, object);
      scene.add(object);
    },
    lift(name) {
      const mesh = lines.get(name);
      if (!mesh) return;
      scene.remove(mesh);
      lines.delete(name);
      if (chalked.get(name) === mesh) mesh.geometry.dispose();
    },
    liftAll() { for (const name of [...lines.keys()]) this.lift(name); },
  };
}

function ribbon(points, wide, grow) {
  const positions = [];
  const along = [];
  const faces = [];
  let run = 0;
  const total = points.reduce((sum, p, i) => sum + (i ? Math.hypot(p[0] - points[i - 1][0], p[1] - points[i - 1][1]) : 0), 0) || 1;
  points.forEach((p, i) => {
    const a = points[Math.max(0, i - 1)];
    const b = points[Math.min(points.length - 1, i + 1)];
    const length = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    if (i) run += Math.hypot(p[0] - points[i - 1][0], p[1] - points[i - 1][1]);
    const half = wide / 2 * (1 + (grow - 1) * (run / total) ** 2);
    const nx = -(b[1] - a[1]) / length * half;
    const ny = (b[0] - a[0]) / length * half;
    positions.push(p[0] + nx, 0, -(p[1] + ny), p[0] - nx, 0, -(p[1] - ny));
    along.push(run, -1, run / total, run, 1, run / total);
    if (i) { const n = i * 2; faces.push(n - 2, n - 1, n, n - 1, n + 1, n); }
  });
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('along', new THREE.Float32BufferAttribute(along, 3));
  geometry.setIndex(faces);
  return geometry;
}

function chalk() {
  return new THREE.ShaderMaterial({
    uniforms: { color: { value: new THREE.Color() }, dash: { value: new THREE.Vector2() }, strength: { value: 1 }, fade: { value: 0 } },
    transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2,
    vertexShader: 'attribute vec3 along; varying vec3 vAlong; void main() { vAlong = along; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 ); }',
    fragmentShader: /* glsl */`
      varying vec3 vAlong; uniform vec3 color; uniform vec2 dash; uniform float strength, fade;
      void main() {
        float on = 1.0;
        if ( dash.x > 0.0 ) {
          float at = mod( vAlong.x, dash.y );
          float blur = fwidth( vAlong.x );
          on = smoothstep( 0.0, blur, at ) * smoothstep( dash.x + blur, dash.x, at );
        }
        on *= smoothstep( 1.0, 0.72, abs( vAlong.y ) );
        if ( fade > 0.0 ) on *= smoothstep( 0.0, fade, vAlong.z );
        gl_FragColor = vec4( color, on * strength );
      }`,
  });
}
