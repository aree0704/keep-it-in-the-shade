// Renders the bank, the people and the stones upside down, so that polished lanes can mirror them.
import * as THREE from 'three';

// Ice is never as flat as a pane: seen from high above it draws the far woods out into long upright shapes. So the woods
// are mirrored this much taller, while the sky, the stones and the people keep their height.
const DRAWN_OUT = 7.5;

export function iceMirror(width = 768, height = 480) {
  const target = new THREE.WebGLRenderTarget(width, height, { type: THREE.HalfFloatType });
  const eye = new THREE.PerspectiveCamera();
  eye.matrixWorldAutoUpdate = false;
  const looking = new THREE.Vector3();
  const above = new THREE.Vector3();
  const ahead = new THREE.Vector3();
  const spin = new THREE.Matrix4();
  const taller = new THREE.Matrix4();
  const toTexture = new THREE.Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1);

  function turnTheEyeOver(camera) {
    camera.updateMatrixWorld();
    spin.extractRotation(camera.matrixWorld);
    looking.set(0, 0, -1).applyMatrix4(spin);
    above.set(0, 1, 0).applyMatrix4(spin);
    eye.position.setFromMatrixPosition(camera.matrixWorld);
    eye.position.y *= -1;
    eye.up.set(above.x, -above.y, above.z);
    ahead.set(eye.position.x + looking.x, eye.position.y - looking.y, eye.position.z + looking.z);
    eye.quaternion.setFromRotationMatrix(spin.lookAt(eye.position, ahead, eye.up));
    eye.near = camera.near;
    eye.far = camera.far;
    eye.projectionMatrix.copy(camera.projectionMatrix);
    eye.projectionMatrixInverse.copy(camera.projectionMatrixInverse);
    eye.updateMatrix();
  }

  function stretch(times) {
    eye.matrixWorldInverse.copy(eye.matrix).invert().multiply(taller.makeScale(1, times, 1));
    eye.matrixWorld.copy(eye.matrixWorldInverse).invert();
  }

  return {
    target,
    resize(w, h) { target.setSize(Math.max(2, w >> 1), Math.max(2, h >> 1)); },
    render(renderer, scene, camera, surface) {
      turnTheEyeOver(camera);
      stretch(1);
      // A point of the ice has no height, so it finds its place in the picture whether the woods are drawn out or not.
      surface.uniforms.mirrorMatrix.value.copy(toTexture).multiply(eye.projectionMatrix).multiply(eye.matrixWorldInverse);
      surface.uniforms.mirrorMap.value = null;
      const hidden = [];
      scene.traverse((o) => { if ((o.name === 'ice' || o.userData.notMirrored) && o.visible) { o.visible = false; hidden.push(o); } });
      const shown = scene.children.filter((o) => o.visible && !o.isLight);
      const layers = [['sky', 1], ['woods', 1 + (DRAWN_OUT - 1) * THREE.MathUtils.smoothstep(-looking.y, 0.35, 0.8)], [undefined, 1]];
      const { autoUpdate } = renderer.shadowMap;
      const { autoClear } = renderer;
      renderer.shadowMap.autoUpdate = false;
      renderer.autoClear = false;
      renderer.setRenderTarget(target);
      renderer.clear();
      for (const [layer, times] of layers) {
        for (const o of shown) o.visible = o.userData.farAway === layer;
        stretch(times);
        renderer.clearDepth();
        renderer.render(scene, eye);
      }
      renderer.setRenderTarget(null);
      renderer.autoClear = autoClear;
      renderer.shadowMap.autoUpdate = autoUpdate;
      for (const o of [...shown, ...hidden]) o.visible = true;
      surface.uniforms.mirrorMap.value = target.texture;
    },
  };
}
