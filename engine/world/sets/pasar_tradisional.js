import * as THREE from "three";
import { snapToGround } from "../grounding.js";

function makeStallSign(numText) {
  const c = document.createElement("canvas");
  c.width = 160; c.height = 160;
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#fff8e7";
  ctx.fillRect(0, 0, 160, 160);
  ctx.strokeStyle = "#d95b26";
  ctx.lineWidth = 10;
  ctx.strokeRect(6, 6, 148, 148);
  ctx.fillStyle = "#c9401a";
  ctx.font = "bold 76px sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(numText, 80, 84);
  return new THREE.CanvasTexture(c);
}

/**
 * Second 3D location: Traditional Indonesian Market aisle ("Pasar Tradisional")
 * with striped tarpaulin canopies, hanging warm bulbs, wooden stalls, sacks of chili, & stall sign "07".
 */
export function buildPasarTradisional(scene) {
  const root = new THREE.Group();
  root.name = "set_pasar_tradisional";
  root.visible = false;

  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(16, 36),
    new THREE.MeshStandardMaterial({ color: "#b7afa2", roughness: 0.95 })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = false;
  root.add(floor);

  const runner = new THREE.Mesh(
    new THREE.PlaneGeometry(3.4, 36),
    new THREE.MeshStandardMaterial({ color: "#9a8f7d", roughness: 0.95 })
  );
  runner.rotation.x = -Math.PI / 2;
  runner.position.y = 0.01;
  root.add(runner);

  const woodMat = new THREE.MeshStandardMaterial({ color: "#9c6334", roughness: 0.85 });
  const tarpColors = ["#d64933", "#2d7dd2", "#2f9e44", "#f08c00"];

  // Stalls receding along both sides of the Z aisle for deep 3D vanishing-point perspective
  for (let side of [-1, 1]) {
    for (let i = 0; i < 5; i++) {
      const stall = new THREE.Group();
      const table = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.9, 2.8), woodMat);
      table.position.y = 0.45;
      table.castShadow = false; // shadow map off (SwiftShader CPU guardrail)
      table.receiveShadow = false;
      stall.add(table);

      // Slanted colorful tarpaulin canopy
      const tarp = new THREE.Mesh(
        new THREE.BoxGeometry(2.2, 0.08, 3.0),
        new THREE.MeshStandardMaterial({ color: tarpColors[i % tarpColors.length], roughness: 0.7 })
      );
      tarp.position.set(-side * 0.25, 2.62, 0);
      tarp.rotation.z = side * 0.18;

      // Awning valance facing the aisle so the tarp reads from the camera
      const valance = new THREE.Mesh(
        new THREE.BoxGeometry(0.07, 0.42, 3.0),
        tarp.material
      );
      valance.position.set(-side * 1.28, 2.32, 0);
      stall.add(valance);

      // Stall posts
      for (const px of [-0.72, 0.72]) {
        for (const pz of [-1.32, 1.32]) {
          const post = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.6, 8), woodMat);
          post.position.set(px, 1.3, pz);
          stall.add(post);
        }
      }

      // Vegetable crates on the table (tomato / greens / chili colour pops)
      const crateColors = ["#e62e22", "#2f9e44", "#f08c00"];
      for (let c = 0; c < 3; c++) {
        const crate = new THREE.Mesh(
          new THREE.BoxGeometry(0.62, 0.22, 0.72),
          new THREE.MeshStandardMaterial({ color: "#b07a45", roughness: 0.9 })
        );
        crate.position.set(-side * 0.35, 1.0, -0.95 + c * 0.95);
        stall.add(crate);
        const veg = new THREE.Mesh(
          new THREE.SphereGeometry(0.3, 10, 8),
          new THREE.MeshStandardMaterial({ color: crateColors[(i + c) % 3], roughness: 0.6 })
        );
        veg.scale.set(1, 0.45, 1.15);
        veg.position.set(-side * 0.35, 1.16, -0.95 + c * 0.95);
        stall.add(veg);
      }
      tarp.castShadow = false; // shadow map off (SwiftShader CPU guardrail)
      stall.add(tarp);

      // Chili sack prop
      const sack = new THREE.Mesh(
        new THREE.CylinderGeometry(0.32, 0.36, 0.65, 12),
        new THREE.MeshStandardMaterial({ color: "#c2a170", roughness: 0.95 })
      );
      sack.position.set(-side * 0.3, 1.2, 0.4);
      stall.add(sack);

      const chiliTop = new THREE.Mesh(
        new THREE.SphereGeometry(0.31, 10, 8),
        new THREE.MeshStandardMaterial({ color: "#e62e22", roughness: 0.6 })
      );
      chiliTop.scale.y = 0.4;
      chiliTop.position.set(-side * 0.3, 1.52, 0.4);
      stall.add(chiliTop);

      stall.position.set(side * 2.7, 0, -i * 3.4 + 2.0);
      snapToGround(stall, 0);
      root.add(stall);
    }
  }

  // Hero Stall Sign "07" hanging in midground
  const sign = new THREE.Mesh(
    new THREE.PlaneGeometry(0.75, 0.75),
    new THREE.MeshBasicMaterial({ map: makeStallSign("07"), side: THREE.DoubleSide })
  );
  sign.position.set(1.2, 2.3, -1.8);
  root.add(sign);

  // String of glowing hanging market bulbs down the aisle
  for (let z = 3; z >= -14; z -= 3.2) {
    const bulb = new THREE.Mesh(
      new THREE.SphereGeometry(0.11, 10, 10),
      new THREE.MeshBasicMaterial({ color: "#fff3bf" })
    );
    bulb.position.set(0, 3.25, z);
    root.add(bulb);
  }

  scene.add(root);
  return { root };
}
