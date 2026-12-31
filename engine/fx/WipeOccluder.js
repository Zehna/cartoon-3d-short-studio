import * as THREE from "three";

/**
 * Foreground Object Whip-Wipe Transition.
 * Places a 3D prop (tree_trunk, crate_stack, or wooden_post) close to the camera lens
 * and sweeps it across the frame at shot boundaries to hide scene cuts seamlessly.
 */
export class WipeOccluder {
  constructor(camera) {
    this.camera = camera;
    this.group = new THREE.Group();
    this.group.name = "fx_wipe_occluder";
    this.group.visible = false;
    this.camera.add(this.group);

    this.meshes = {
      tree_trunk: this._buildTreeTrunk(),
      crate_stack: this._buildCrateStack(),
      wooden_post: this._buildWoodenPost(),
    };
    Object.values(this.meshes).forEach((m) => {
      m.visible = false;
      this.group.add(m);
    });
  }

  _buildTreeTrunk() {
    const mat = new THREE.MeshStandardMaterial({ color: "#6b4423", roughness: 0.95 });
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.48, 3.6, 10), mat);
    mesh.rotation.z = 0.06;
    return mesh;
  }

  _buildCrateStack() {
    const g = new THREE.Group();
    const boxMat = new THREE.MeshStandardMaterial({ color: "#b97a3a", roughness: 0.85 });
    const trimMat = new THREE.MeshStandardMaterial({ color: "#6e4219", roughness: 0.9 });
    for (let i = -2; i <= 2; i++) {
      const crate = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.62, 0.6), boxMat);
      crate.position.y = i * 0.64;
      g.add(crate);
      const band = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.08, 0.62), trimMat);
      band.position.y = i * 0.64;
      g.add(band);
    }
    return g;
  }

  _buildWoodenPost() {
    const mat = new THREE.MeshStandardMaterial({ color: "#8c5a2b", roughness: 0.9 });
    return new THREE.Mesh(new THREE.BoxGeometry(0.75, 3.6, 0.4), mat);
  }

  /**
   * Checks if timeMs falls inside the whip-wipe window of any shot seam.
   */
  update(shots, timeMs) {
    let activeWipe = null;
    let progress = 0;

    for (const shot of shots) {
      if (!shot.wipe) continue;
      const dur = shot.wipe.duration_ms || 260;
      const half = dur / 2;
      const seam = shot.end_ms;
      if (timeMs >= seam - half && timeMs <= seam + half) {
        activeWipe = shot.wipe;
        progress = (timeMs - (seam - half)) / dur; // 0..1 across seam
        break;
      }
    }

    if (!activeWipe) {
      this.group.visible = false;
      return;
    }

    this.group.visible = true;
    const type = activeWipe.type || "tree_trunk";
    Object.entries(this.meshes).forEach(([k, m]) => {
      m.visible = k === type;
    });

    // Smooth ease-in-out sweep across the lens at z = -1.05 in camera space
    const dir = activeWipe.direction === "right" ? 1 : -1;
    const eased = progress < 0.5 ? 2 * progress * progress : 1 - Math.pow(-2 * progress + 2, 2) / 2;
    const xPos = dir * (-0.8 + eased * 1.6); // tuned: occluder crosses visible frame, not empty space
    this.group.position.set(xPos, 0, -1.05);
  }
}
