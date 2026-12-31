import * as THREE from "three";

function easeInOut(t) {
  return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
}

export class CameraRig {
  constructor(camera) {
    this.camera = camera;
    this.raycaster = new THREE.Raycaster();
  }

  applyShot(shot, timeMs) {
    const camCfg = shot.camera;
    const dur = Math.max(1, shot.end_ms - shot.start_ms);
    const rawT = Math.min(1, Math.max(0, (timeMs - shot.start_ms) / dur));
    const t = camCfg.ease === "linear" ? rawT : easeInOut(rawT);

    const from = new THREE.Vector3(...camCfg.from);
    const to = new THREE.Vector3(...(camCfg.to || camCfg.from));
    this.camera.position.lerpVectors(from, to, t);

    // Deterministic Impulse Camera Shake (no Math.random())
    let shakeX = 0;
    let shakeY = 0;
    for (const shk of shot.shakes || []) {
      const dt = timeMs - (shk.at_ms || 0);
      const sdur = shk.duration_ms || 350;
      if (dt >= 0 && dt <= sdur) {
        const decay = 1 - dt / sdur;
        const amp = (shk.intensity || 0.14) * decay * decay;
        const sec = dt / 1000;
        shakeX += Math.sin(sec * 78.0) * amp;
        shakeY += Math.cos(sec * 94.0) * amp * 0.85;
      }
    }

    this.camera.position.x += shakeX;
    this.camera.position.y += shakeY;
    this.camera.fov = camCfg.fov || 42;
    this.camera.updateProjectionMatrix();

    const [lx, ly, lz] = camCfg.lookAt || [0, 1.2, 0];
    this.camera.lookAt(lx + shakeX * 0.4, ly + shakeY * 0.4, lz);
  }

  checkOcclusion(targetPos, sceneObjects) {
    const dir = new THREE.Vector3().subVectors(targetPos, this.camera.position);
    const dist = dir.length();
    this.raycaster.set(this.camera.position, dir.normalize());
    const hits = this.raycaster.intersectObjects(sceneObjects, true);
    const blocker = hits.find(
      (h) =>
        h.distance < dist - 0.25 &&
        !h.object.name.startsWith("actor_") &&
        !h.object.name.startsWith("fx_")
    );
    return blocker ? blocker.object.name || "unnamed_mesh" : null;
  }
}
