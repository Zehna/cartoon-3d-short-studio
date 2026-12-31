import * as THREE from "three";

/**
 * Deterministic 3D Particle Dust & Impact Puff System.
 * Computes exact positions analytically from (timeMs - at_ms), ensuring 100% seekable renders.
 */
export class ParticleDustSystem {
  constructor(scene, poolSize = 48) {
    this.group = new THREE.Group();
    this.group.name = "fx_particle_dust";
    scene.add(this.group);

    const geo = new THREE.SphereGeometry(0.14, 8, 8);
    this.pool = [];
    for (let i = 0; i < poolSize; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: "#e6d2b5",
        transparent: true,
        opacity: 0.75,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.visible = false;
      this.group.add(mesh);
      this.pool.push(mesh);
    }
  }

  _hash(n) {
    const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
    return x - Math.floor(x);
  }

  update(particlesCfg = [], timeMs = 0) {
    this.pool.forEach((m) => (m.visible = false));
    let cursor = 0;

    for (const evt of particlesCfg) {
      const elapsed = timeMs - (evt.at_ms || 0);
      const dur = evt.duration_ms || 750;
      if (elapsed < 0 || elapsed > dur) continue;

      const t = elapsed / dur; // 0..1
      const count = Math.min(evt.count || 12, this.pool.length - cursor);
      const [ox, oy, oz] = evt.pos || [0, 0.15, 0];
      const radius = evt.radius || 1.1;
      const color = evt.color || "#e6d2b5";

      for (let i = 0; i < count; i++) {
        const mesh = this.pool[cursor++];
        const seed = (evt.at_ms || 1) * 0.01 + i * 13.37;
        const angle = (i / count) * Math.PI * 2 + this._hash(seed) * 0.5;
        const speed = 0.55 + this._hash(seed + 1.1) * 0.75;
        const lift = 0.35 + this._hash(seed + 2.3) * 0.7;

        const spread = (1 - Math.pow(1 - t, 2)) * radius * speed;
        mesh.position.set(
          ox + Math.cos(angle) * spread,
          oy + Math.sin(t * Math.PI * 0.75) * lift + t * 0.25,
          oz + Math.sin(angle) * spread
        );
        const scale = (0.5 + t * 1.45) * (1 - t * 0.35);
        mesh.scale.setScalar(scale);
        mesh.material.color.set(color);
        mesh.material.opacity = Math.max(0, (1 - t) * 0.72);
        mesh.visible = true;
      }
    }
  }
}
