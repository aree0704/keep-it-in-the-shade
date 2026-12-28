// Renders the bank, the people and the stones upside down, so that polished lanes can mirror them.
import * as THREE from 'three';

export function iceMirror(width = 768, height = 480) {
  const target = new THREE.WebGLRenderTarget(width, height, { type: THREE.HalfFloatType });
  const eye = new THREE.PerspectiveCamera();
  const looking = new THREE.Vector3();
  const above = new THREE.Vector3();
  const spin = new THREE.Matrix4();
  const toTexture = new THREE.Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1);
  return {
    target,
    resize(w, h) { target.setSize(Math.max(2, w >> 1), Math.max(2, h >> 1)); },
    render(renderer, scene, camera, surface) {
      camera.updateMatrixWorld();
      spin.extractRotation(camera.matrixWorld);
      looking.set(0, 0, -1).applyMatrix4(spin);
      above.set(0, 1, 0).applyMatrix4(spin);
      eye.position.setFromMatrixPosition(camera.matrixWorld);
      eye.position.y *= -1;
      eye.up.set(above.x, -above.y, above.z);
      eye.lookAt(eye.position.x + looking.x, eye.position.y - looking.y, eye.position.z + looking.z);
      eye.near = camera.near;
      eye.far = camera.far;
      eye.projectionMatrix.copy(camera.projectionMatrix);
      eye.projectionMatrixInverse.copy(camera.projectionMatrixInverse);
      eye.updateMatrixWorld();
      surface.uniforms.mirrorMatrix.value.copy(toTexture).multiply(eye.projectionMatrix).multiply(eye.matrixWorldInverse);
      surface.uniforms.mirrorMap.value = null;
      const hidden = [];
      scene.traverse((o) => { if ((o.name === 'ice' || o.userData.notMirrored) && o.visible) { o.visible = false; hidden.push(o); } });
      const shadows = renderer.shadowMap.autoUpdate;
      renderer.shadowMap.autoUpdate = false;
      renderer.setRenderTarget(target);
      renderer.clear();
      renderer.render(scene, eye);
      renderer.setRenderTarget(null);
      renderer.shadowMap.autoUpdate = shadows;
      for (const o of hidden) o.visible = true;
      surface.uniforms.mirrorMap.value = target.texture;
    },
  };
}
