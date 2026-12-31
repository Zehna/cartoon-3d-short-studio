import * as THREE from "three";

/**
 * Ensures any 3D mesh, group, or 2D billboard sits flush on groundY (zero floating).
 */
export function snapToGround(object3D, groundY = 0) {
  object3D.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(object3D);
  if (!box.isEmpty()) {
    object3D.position.y += groundY - box.min.y;
    object3D.updateMatrixWorld(true);
  }
  return object3D;
}
