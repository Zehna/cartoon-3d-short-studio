import * as THREE from "three";
import { CharacterRig2D } from "./CharacterRig2D.js";
import { snapToGround } from "../world/grounding.js";

export class BillboardActor {
  constructor(id, heightMeters = 1.65) {
    this.id = id;
    this.rig = new CharacterRig2D(id);
    this.rig.draw({});

    this.texture = new THREE.CanvasTexture(this.rig.canvas);
    this.texture.colorSpace = THREE.SRGBColorSpace;
    const mat = new THREE.MeshBasicMaterial({
      map: this.texture,
      transparent: true,
      alphaTest: 0.1,
      side: THREE.DoubleSide,
    });
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(heightMeters, heightMeters), mat);
    this.mesh.name = `actor_${id}`;
    this.baseHeight = heightMeters;
  }

  update(state, camera, timeSec) {
    const [x, y, z] = state.pos || [0, 0, 0];
    this.mesh.position.set(x, y + this.baseHeight / 2, z);
    snapToGround(this.mesh, y);

    const phase = (timeSec + this.id.length * 0.7) % 3.6;
    const blink = phase > 3.45;

    const changed = this.rig.draw({
      expression: state.expression || "senyum",
      viseme: state.viseme || "X",
      blink,
      gesture: state.gesture || "idle",
      comic: state.comic || null,
    });
    if (changed) this.texture.needsUpdate = true;

    const bounce = state.speaking ? Math.abs(Math.sin(timeSec * 11)) * 0.032 : Math.sin(timeSec * 2.4) * 0.01;
    this.mesh.scale.set(state.facing === "left" ? -1 : 1, 1 + bounce, 1);

    // Cylindrical Y-axis billboard
    this.mesh.lookAt(camera.position.x, this.mesh.position.y, camera.position.z);
  }
}
