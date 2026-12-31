import * as THREE from "three";
import { snapToGround } from "../grounding.js";

function makeRoadTexture() {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#cfc8bc";
  ctx.fillRect(0, 0, 512, 512);
  // Subtle concrete grain & expansion joints
  for (let i = 0; i < 650; i++) {
    const x = (i * 73) % 512;
    const y = (i * 139) % 512;
    ctx.fillStyle = i % 2 === 0 ? "rgba(95,86,75,0.14)" : "rgba(255,250,240,0.16)";
    ctx.fillRect(x, y, 4, 4);
  }
  ctx.strokeStyle = "rgba(90,82,70,0.35)";
  ctx.lineWidth = 3;
  for (let y = 128; y < 512; y += 128) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(512, y); ctx.stroke();
  }
  // Subtle cracks
  ctx.strokeStyle = "rgba(75,68,58,0.4)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(80, 180); ctx.lineTo(135, 205); ctx.lineTo(170, 198);
  ctx.moveTo(310, 360); ctx.lineTo(360, 395); ctx.lineTo(410, 385);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 3);
  return tex;
}

function makeRoofTexture() {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#d95b26";
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = "#a63d14";
  ctx.lineWidth = 4;
  for (let y = 0; y < 256; y += 24) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(256, y); ctx.stroke();
  }
  for (let x = 0; x < 256; x += 28) {
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 256); ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 2);
  return tex;
}

function makePriceSignTexture(text) {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 160;
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#f9ecc7";
  ctx.fillRect(0, 0, 256, 160);
  ctx.strokeStyle = "#3b2c1a";
  ctx.lineWidth = 8;
  ctx.strokeRect(4, 4, 248, 152);
  ctx.fillStyle = "#1b140d";
  ctx.font = "bold 36px sans-serif";
  ctx.textAlign = "center";
  String(text).split("\n").forEach((ln, i) => ctx.fillText(ln, 128, 66 + i * 48));
  return new THREE.CanvasTexture(c);
}

/**
 * Detailed Indonesian residential alley ("gang perumahan" v3):
 * - Textured concrete road + sidewalks + grass tufts
 * - Terraced houses with tiled roofs, barred windows, colorful metal fences, porch pots
 * - Utility poles with curved overhead electric cables
 * - Dappled tree shadow caster overhead
 * - Rich vegetable scooter cart filled with chilies, tomatoes, leafy greens & unobstructed price sign
 */
export function buildGangPerumahan(scene) {
  const root = new THREE.Group();
  root.name = "set_gang_perumahan";

  // Textured concrete road
  const road = new THREE.Mesh(
    new THREE.PlaneGeometry(38, 20),
    new THREE.MeshStandardMaterial({ map: makeRoadTexture(), roughness: 0.92 })
  );
  road.rotation.x = -Math.PI / 2;
  road.receiveShadow = true;
  root.add(road);

  // Sidewalk curb along house row
  const curb = new THREE.Mesh(
    new THREE.BoxGeometry(36, 0.14, 1.3),
    new THREE.MeshStandardMaterial({ color: "#e6dfd2", roughness: 0.88 })
  );
  curb.position.set(0, 0.07, -1.9);
  curb.receiveShadow = true;
  root.add(curb);

  // Overhead invisible leaf clusters to cast natural dappled shadows onto the road
  const shadowCasterMat = new THREE.MeshStandardMaterial({ color: "#3a5f27" });
  const leafCluster = new THREE.Group();
  for (let i = 0; i < 8; i++) {
    const blob = new THREE.Mesh(new THREE.DodecahedronGeometry(0.65, 0), shadowCasterMat);
    blob.position.set(-2.5 + i * 0.9, 6.2 + (i % 2) * 0.4, 3.6 + (i % 3) * 0.5);
    blob.castShadow = true;
    leafCluster.add(blob);
  }
  root.add(leafCluster);

  const roofTex = makeRoofTexture();
  const wallColors = ["#faeed7", "#f7dfc5", "#eef4de", "#f9e4cc"];
  const fenceColors = ["#2e86ab", "#d64933", "#3e8914", "#8a4b9e"];

  for (let i = -2; i <= 2; i++) {
    const house = new THREE.Group();
    const wall = new THREE.Mesh(
      new THREE.BoxGeometry(4.4, 3.3, 3.2),
      new THREE.MeshStandardMaterial({ color: wallColors[Math.abs(i) % wallColors.length], roughness: 0.85 })
    );
    wall.position.y = 1.65;
    wall.castShadow = true;
    wall.receiveShadow = true;
    house.add(wall);

    // Pitched tiled roof with overhang
    const roof = new THREE.Mesh(
      new THREE.BoxGeometry(4.7, 0.25, 4.1),
      new THREE.MeshStandardMaterial({ map: roofTex, roughness: 0.72 })
    );
    roof.position.set(0, 3.55, 0.2);
    roof.rotation.x = 0.28;
    roof.castShadow = true;
    house.add(roof);

    // Wooden door + frame
    const door = new THREE.Mesh(
      new THREE.BoxGeometry(0.92, 2.0, 0.12),
      new THREE.MeshStandardMaterial({ color: "#7a4424", roughness: 0.8 })
    );
    door.position.set(-1.1, 1.0, 1.62);
    house.add(door);

    // Barred window (jendela bertralis)
    const winFrame = new THREE.Mesh(
      new THREE.BoxGeometry(1.35, 1.15, 0.14),
      new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.6 })
    );
    winFrame.position.set(0.85, 1.65, 1.61);
    house.add(winFrame);

    const winGlass = new THREE.Mesh(
      new THREE.BoxGeometry(1.18, 0.98, 0.16),
      new THREE.MeshStandardMaterial({ color: "#2d4356", roughness: 0.3 })
    );
    winGlass.position.set(0.85, 1.65, 1.62);
    house.add(winGlass);

    for (let b = -2; b <= 2; b++) {
      const bar = new THREE.Mesh(
        new THREE.BoxGeometry(0.035, 0.98, 0.18),
        new THREE.MeshStandardMaterial({ color: "#e5e5e5" })
      );
      bar.position.set(0.85 + b * 0.22, 1.65, 1.63);
      house.add(bar);
    }

    // Colorful Indonesian metal fence in front of each house
    const fenceMat = new THREE.MeshStandardMaterial({ color: fenceColors[Math.abs(i) % fenceColors.length], roughness: 0.55 });
    for (let fx = -1.8; fx <= 1.8; fx += 0.32) {
      const picket = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.05, 0.05), fenceMat);
      picket.position.set(fx, 0.55, 2.35);
      picket.castShadow = true;
      house.add(picket);
    }
    const topRail = new THREE.Mesh(new THREE.BoxGeometry(3.7, 0.06, 0.06), fenceMat);
    topRail.position.set(0, 1.05, 2.35);
    house.add(topRail);

    // Concrete fence pillars
    [-2.0, 2.0].forEach((px) => {
      const pillar = new THREE.Mesh(
        new THREE.BoxGeometry(0.28, 1.25, 0.28),
        new THREE.MeshStandardMaterial({ color: "#efe6d5", roughness: 0.9 })
      );
      pillar.position.set(px, 0.62, 2.35);
      pillar.castShadow = true;
      house.add(pillar);
    });

    house.position.set(i * 4.5, 0, -4.3);
    snapToGround(house, 0);
    root.add(house);
  }

  // Utility poles & sagging overhead cables
  const poleMat = new THREE.MeshStandardMaterial({ color: "#3d2c20", roughness: 0.9 });
  const polePositions = [-6.5, 6.5];
  polePositions.forEach((px) => {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.12, 6.2, 8), poleMat);
    pole.position.set(px, 3.1, -1.65);
    pole.castShadow = true;
    root.add(pole);
  });
  const wireCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-6.5, 5.7, -1.65),
    new THREE.Vector3(0, 5.15, -1.65),
    new THREE.Vector3(6.5, 5.7, -1.65),
  ]);
  const wire = new THREE.Mesh(
    new THREE.TubeGeometry(wireCurve, 20, 0.02, 6, false),
    new THREE.MeshBasicMaterial({ color: "#1c1c1c" })
  );
  root.add(wire);

  // Rich vegetable scooter cart ("gerobak motor sayur")
  const cart = new THREE.Group();
  cart.name = "prop_gerobak_motor";

  const woodMat = new THREE.MeshStandardMaterial({ color: "#b66a2e", roughness: 0.8 });
  const box = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.85, 0.92), woodMat);
  box.position.y = 0.82;
  box.castShadow = true;
  box.receiveShadow = true;
  cart.add(box);

  // 4 corner canopy posts
  const postMat = new THREE.MeshStandardMaterial({ color: "#2d7dd2", roughness: 0.6 });
  [[-0.82, -0.4], [0.82, -0.4], [-0.82, 0.4], [0.82, 0.4]].forEach(([px, pz]) => {
    const p = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.95, 0.05), postMat);
    p.position.set(px, 1.55, pz);
    cart.add(p);
  });

  // Blue canopy roof (high enough so price sign is 100% unobstructed!)
  const canopy = new THREE.Mesh(new THREE.BoxGeometry(1.95, 0.08, 1.12), postMat);
  canopy.position.y = 2.02;
  canopy.castShadow = true;
  cart.add(canopy);

  // Blue scooter front + handlebars attached to right side
  const scooterBody = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.85, 0.52), postMat);
  scooterBody.position.set(1.08, 0.72, 0);
  scooterBody.castShadow = true;
  cart.add(scooterBody);

  const handlebar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.03, 0.03, 0.62, 8),
    new THREE.MeshStandardMaterial({ color: "#2b2b2b" })
  );
  handlebar.rotation.x = Math.PI / 2;
  handlebar.position.set(1.12, 1.24, 0);
  cart.add(handlebar);

  // Tray of red & green chilies (cabai rawit)
  const basketMat = new THREE.MeshStandardMaterial({ color: "#d4a76a", roughness: 0.9 });
  const chiliBasket = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.28, 0.1, 16), basketMat);
  chiliBasket.position.set(-0.42, 1.29, 0.05);
  cart.add(chiliBasket);

  const redChiliMat = new THREE.MeshStandardMaterial({ color: "#e62e22", roughness: 0.5 });
  const greenChiliMat = new THREE.MeshStandardMaterial({ color: "#3ab54a", roughness: 0.55 });
  for (let c = 0; c < 18; c++) {
    const ang = c * 1.1;
    const rad = 0.05 + (c % 5) * 0.052;
    const chili = new THREE.Mesh(new THREE.CapsuleGeometry(0.022, 0.07, 4, 6), c % 3 === 0 ? greenChiliMat : redChiliMat);
    chili.position.set(-0.42 + Math.cos(ang) * rad, 1.36 + (c % 2) * 0.02, 0.05 + Math.sin(ang) * rad);
    chili.rotation.set(0.4, ang, 1.2);
    cart.add(chili);
  }

  // Basket of fresh red tomatoes (hero prop for closeup!)
  const tomatoBasket = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.26, 0.1, 16), basketMat);
  tomatoBasket.name = "prop_tomat_basket";
  tomatoBasket.position.set(0.34, 1.29, 0.08);
  cart.add(tomatoBasket);

  const tomatoMat = new THREE.MeshStandardMaterial({ color: "#ff3b2f", roughness: 0.35 });
  for (let t = 0; t < 10; t++) {
    const ang = t * 1.25;
    const rad = t < 3 ? 0.07 : 0.18;
    const tom = new THREE.Mesh(new THREE.SphereGeometry(0.068, 10, 10), tomatoMat);
    tom.position.set(0.34 + Math.cos(ang) * rad, t < 3 ? 1.44 : 1.36, 0.08 + Math.sin(ang) * rad);
    tom.castShadow = true;
    cart.add(tom);
  }

  // Unobstructed price sign cleanly between tray & canopy
  const signMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(0.56, 0.34),
    new THREE.MeshBasicMaterial({ map: makePriceSignTexture("RAWIT 1/4\n20.000"), side: THREE.DoubleSide })
  );
  signMesh.name = "price_sign";
  signMesh.position.set(-0.42, 1.66, 0.06);
  cart.add(signMesh);

  // Wheels with silver rims
  const tireMat = new THREE.MeshStandardMaterial({ color: "#222222", roughness: 0.9 });
  const rimMat = new THREE.MeshStandardMaterial({ color: "#cfd4da", roughness: 0.4 });
  [-0.55, 0.55, 1.15].forEach((wx) => {
    const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.27, 0.14, 18), tireMat);
    tire.rotation.x = Math.PI / 2;
    tire.position.set(wx, 0.27, 0.46);
    tire.castShadow = true;
    cart.add(tire);
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.15, 12), rimMat);
    rim.rotation.x = Math.PI / 2;
    rim.position.set(wx, 0.27, 0.46);
    cart.add(rim);
  });

  cart.position.set(0.0, 0, -0.55);
  snapToGround(cart, 0);
  root.add(cart);

  scene.add(root);
  return { root, cart, tomatoBasket, signMesh };
}
