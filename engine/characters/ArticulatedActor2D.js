import * as THREE from "three";
import { snapToGround } from "../world/grounding.js";

/**
 * Articulated Multi-Part 2D Cartoon Character Rig (v4 Cinema Edition):
 * - Unique proportions (height, torso width) per character so cast never looks like clones
 * - 2.5D cel-shading gradients + draped hijab folds + clothes details
 * - Real articulated walk-cycle legs (swings smoothly during from_pos -> to_pos movement)
 * - Head tilt, nod ('angguk'), head-shake ('geleng'), and elastic squash-and-stretch
 * - Optional external illustrated PNG/SVG sprite override from assets/characters/<id>/
 */
const PROFILES = {
  mang_dadang: { h: 1.72, wScale: 1.02, skin: "#f4b982", skinShade: "#d9965b", body: "#ffffff", stripe: "#2c7be5", hat: "#e9d5a1", towel: "#f26419", pouch: "#5c4d3c", hijab: null },
  bu_yati:     { h: 1.60, wScale: 0.96, skin: "#f5c294", skinShade: "#db9e6a", body: "#c48435", bodyShade: "#965f1d", hijab: "#8a4b9e", hijabShade: "#5d2d6e" },
  bu_siti:     { h: 1.54, wScale: 0.92, skin: "#f2bc8d", skinShade: "#d69763", body: "#2f7d9a", bodyShade: "#1e566b", hijab: "#e09f3e", hijabShade: "#a8701d" },
  bu_rini:     { h: 1.66, wScale: 0.90, skin: "#f7c79c", skinShade: "#dba06e", body: "#d96c87", bodyShade: "#a8445d", hijab: "#3d9970", hijabShade: "#236346" },
  bu_tuti:     { h: 1.50, wScale: 1.05, skin: "#ecc092", skinShade: "#cc9866", body: "#5b8c5a", bodyShade: "#3c613b", hijab: "#c85a32", hijabShade: "#8c381a" },
  mang_odin:   { h: 1.68, wScale: 1.04, skin: "#e9a96f", skinShade: "#c7854a", body: "#f4c430", bodyShade: "#c49612", hat: "#d94e28", hijab: null },
};

export class ArticulatedActor2D {
  constructor(id) {
    this.id = id;
    this.profile = PROFILES[id] || PROFILES.mang_dadang;
    this.canvas = document.createElement("canvas");
    this.canvas.width = 640;
    this.canvas.height = 640;
    this.ctx = this.canvas.getContext("2d");

    this.texture = new THREE.CanvasTexture(this.canvas);
    this.texture.colorSpace = THREE.SRGBColorSpace;
    const mat = new THREE.MeshBasicMaterial({
      map: this.texture,
      transparent: true,
      alphaTest: 0.08,
      side: THREE.DoubleSide,
    });
    this.baseHeight = this.profile.h;
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(this.baseHeight, this.baseHeight), mat);
    this.mesh.name = `actor_${id}`;
    this.draw({ expression: "senyum", viseme: "X" });
  }

  draw({
    expression = "senyum",
    viseme = "X",
    blink = false,
    gesture = "idle",
    comic = null,
    walkPhase = 0,
    isWalking = false,
    headTilt = 0,
    headOffsetX = 0,
    gesturePhase = 0,
  }) {
    const effectiveBlink = blink && (expression === "senyum" || expression === "curiga");
    const ctx = this.ctx;
    const p = this.profile;
    ctx.clearRect(0, 0, 640, 640);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    // Contact shadow oval directly under shoes
    ctx.fillStyle = "rgba(25, 18, 12, 0.28)";
    ctx.beginPath();
    ctx.ellipse(320, 614, 72, 16, 0, 0, Math.PI * 2);
    ctx.fill();

    // Articulated Walk-Cycle Legs
    const swing = isWalking ? Math.sin(walkPhase) * 28 : 0;
    const liftL = isWalking ? Math.max(0, -Math.cos(walkPhase)) * 18 : 0;
    const liftR = isWalking ? Math.max(0, Math.cos(walkPhase)) * 18 : 0;

    ctx.strokeStyle = "#362518";
    ctx.lineWidth = 13;
    ctx.beginPath();
    ctx.moveTo(282, 488); ctx.lineTo(282 + swing, 604 - liftL);
    ctx.moveTo(358, 488); ctx.lineTo(358 - swing, 604 - liftR);
    ctx.stroke();

    ctx.fillStyle = "#2b1d12";
    ctx.beginPath();
    ctx.ellipse(288 + swing, 608 - liftL, 22, 10, 0, 0, Math.PI * 2);
    ctx.ellipse(364 - swing, 608 - liftR, 22, 10, 0, 0, Math.PI * 2);
    ctx.fill();

    // Torso with 2.5D cel-shading
    const tw = Math.round(170 * p.wScale);
    const tx = 320 - tw / 2;
    const bodyGrad = ctx.createLinearGradient(tx, 270, tx + tw, 500);
    bodyGrad.addColorStop(0, p.body);
    bodyGrad.addColorStop(1, p.bodyShade || p.body);
    ctx.fillStyle = bodyGrad;
    ctx.strokeStyle = "#26180e";
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.roundRect(tx, 265, tw, 238, 80);
    ctx.fill();
    if (p.stripe) {
      ctx.save();
      ctx.clip();
      ctx.fillStyle = p.stripe;
      for (let y = 292; y < 495; y += 34) ctx.fillRect(tx - 6, y, tw + 12, 14);
      ctx.restore();
    }
    ctx.stroke();

    if (p.towel) {
      ctx.fillStyle = p.towel;
      ctx.beginPath();
      ctx.roundRect(tx + 18, 270, 32, 96, 12);
      ctx.fill(); ctx.stroke();
    }
    if (p.pouch) {
      ctx.fillStyle = p.pouch;
      ctx.beginPath();
      ctx.roundRect(284, 444, 74, 34, 10);
      ctx.fill(); ctx.stroke();
    }

    // Arms with swing & expressive gestures
    const armSwing = isWalking ? -swing * 0.8 : 0;
    ctx.strokeStyle = "#362518";
    ctx.lineWidth = 12;
    ctx.beginPath();
    // Sign-language gestures (Episode 5): animated arm poses, opt-in only.
    const wave = Math.sin(gesturePhase * 10) * 16;
    const handAt = [];
    if (gesture === "isyarat_cabai") {
      // Left arm points at the chili cart; right hand pinches a chili up.
      ctx.moveTo(tx + 8, 332); ctx.lineTo(tx - 96, 368 + wave * 0.3);
      ctx.moveTo(tx + tw - 8, 332); ctx.quadraticCurveTo(tx + tw + 58, 316, tx + tw + 44, 246);
      handAt.push([tx - 96, 368 + wave * 0.3], [tx + tw + 44, 246]);
    } else if (gesture === "isyarat_seperempat") {
      // Right hand raised beside the head, thumb-index pinch ("a quarter").
      ctx.moveTo(tx + 8, 332); ctx.lineTo(tx - 54, 385);
      ctx.moveTo(tx + tw - 8, 332); ctx.quadraticCurveTo(tx + tw + 62, 300, tx + tw + 52, 214 + wave * 0.4);
      handAt.push([tx - 54, 385], [tx + tw + 52, 214 + wave * 0.4]);
    } else if (gesture === "isyarat_menari") {
      // Both arms up, waving side to side (misread as dancing).
      ctx.moveTo(tx + 8, 325); ctx.quadraticCurveTo(tx - 78, 282, tx - 58 + wave, 206);
      ctx.moveTo(tx + tw - 8, 325); ctx.quadraticCurveTo(tx + tw + 78, 282, tx + tw + 58 + wave, 206);
      handAt.push([tx - 58 + wave, 206], [tx + tw + 58 + wave, 206]);
    } else if (gesture === "isyarat_usir") {
      // Both arms extended outward, palms pushing away ("go on, shoo").
      ctx.moveTo(tx + 8, 332); ctx.lineTo(tx - 88, 246 + wave);
      ctx.moveTo(tx + tw - 8, 332); ctx.lineTo(tx + tw + 88, 246 - wave);
      handAt.push([tx - 88, 246 + wave], [tx + tw + 88, 246 - wave]);
    } else if (gesture === "isyarat_salah") {
      // Arms crossed in a big X overhead (confidently wrong sign).
      ctx.moveTo(tx + 8, 332); ctx.lineTo(tx + tw + 72, 148 + wave * 0.3);
      ctx.moveTo(tx + tw - 8, 332); ctx.lineTo(tx - 72, 148 - wave * 0.3);
      handAt.push([tx + tw + 72, 148 + wave * 0.3], [tx - 72, 148 - wave * 0.3]);
    } else if (gesture === "tunjuk") {
      ctx.moveTo(tx + 8, 332); ctx.lineTo(tx - 54, 385);
      ctx.moveTo(tx + tw - 8, 332); ctx.lineTo(tx + tw + 95, 292);
    } else if (gesture === "lipat_tangan") {
      ctx.moveTo(tx + 8, 340); ctx.lineTo(320, 366);
      ctx.moveTo(tx + tw - 8, 340); ctx.lineTo(320, 366);
    } else if (gesture === "angkat_tangan") {
      ctx.moveTo(tx + 8, 325); ctx.lineTo(tx - 65, 238);
      ctx.moveTo(tx + tw - 8, 325); ctx.lineTo(tx + tw + 65, 238);
    } else {
      ctx.moveTo(tx + 8, 332); ctx.quadraticCurveTo(tx - 44, 382, tx + 4 + armSwing, 428);
      ctx.moveTo(tx + tw - 8, 332); ctx.quadraticCurveTo(tx + tw + 44, 382, tx + tw - 4 - armSwing, 428);
    }
    ctx.stroke();

    // Skin-tone hands at the ends of sign gestures so poses read at phone size
    if (handAt.length) {
      ctx.fillStyle = p.skin;
      ctx.strokeStyle = "#26180e";
      ctx.lineWidth = 6;
      for (const [hx, hy] of handAt) {
        ctx.beginPath(); ctx.arc(hx, hy, 17, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      }
      if (gesture === "isyarat_cabai") {
        // Small red chili pinched in the left hand
        const [hx, hy] = handAt[1];
        ctx.strokeStyle = "#c1271b";
        ctx.lineWidth = 17;
        ctx.beginPath();
        ctx.moveTo(hx - 4, hy - 8); ctx.quadraticCurveTo(hx + 30, hy + 22, hx + 12, hy + 58);
        ctx.stroke();
        ctx.strokeStyle = "#2e7d32";
        ctx.lineWidth = 9;
        ctx.beginPath(); ctx.moveTo(hx - 4, hy - 8); ctx.lineTo(hx - 16, hy - 26); ctx.stroke();
      }
      if (gesture === "isyarat_seperempat") {
        // Pinch fingers on the raised hand
        const [hx, hy] = handAt[1];
        ctx.strokeStyle = "#26180e";
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.moveTo(hx, hy - 14); ctx.lineTo(hx + 4, hy - 34);
        ctx.moveTo(hx + 12, hy - 10); ctx.lineTo(hx + 8, hy - 30);
        ctx.stroke();
      }
    }

    // Hand prop (shopping bag / money / tomato)
    if (gesture === "bawa_tas") {
      ctx.fillStyle = "#e65f45";
      ctx.strokeStyle = "#26180e";
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.roundRect(tx + tw - 4, 408, 56, 66, 10);
      ctx.fill(); ctx.stroke();
    } else if (gesture === "pegang_uang") {
      ctx.fillStyle = "#6abf69";
      ctx.strokeStyle = "#26180e";
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.roundRect(tx + tw + 35, 300, 48, 28, 5);
      ctx.fill(); ctx.stroke();
    }

    // Articulated Head Group (tilts, nods, shakes independently!)
    ctx.save();
    ctx.translate(320 + headOffsetX, 200);
    ctx.rotate(headTilt);

    if (p.hijab) {
      const hGrad = ctx.createLinearGradient(-105, -90, 105, 130);
      hGrad.addColorStop(0, p.hijab);
      hGrad.addColorStop(1, p.hijabShade || p.hijab);
      ctx.fillStyle = hGrad;
      ctx.strokeStyle = "#26180e";
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.moveTo(-108, 12);
      ctx.quadraticCurveTo(-114, 124, 0, 136);
      ctx.quadraticCurveTo(114, 124, 108, 12);
      ctx.arc(0, 0, 108, 0, Math.PI, true);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
    }

    // Head with cel-shading
    const sGrad = ctx.createRadialGradient(-18, -18, 12, 0, 0, 82);
    sGrad.addColorStop(0, p.skin);
    sGrad.addColorStop(1, p.skinShade || p.skin);
    ctx.fillStyle = sGrad;
    ctx.strokeStyle = "#26180e";
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.arc(0, 0, 78, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();

    if (p.hat) {
      ctx.fillStyle = p.hat;
      ctx.beginPath();
      ctx.ellipse(0, -54, 118, 20, 0, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, -56, 74, Math.PI, 0);
      ctx.fill(); ctx.stroke();
      ctx.strokeStyle = "#6e4e2e";
      ctx.lineWidth = 9;
      ctx.beginPath();
      ctx.moveTo(-70, -60); ctx.lineTo(70, -60);
      ctx.stroke();
    }

    // Symmetric Eyes & Eyebrows
    ctx.fillStyle = "#1f140d";
    ctx.strokeStyle = "#1f140d";
    ctx.lineWidth = 8;
    if (effectiveBlink) {
      ctx.beginPath();
      ctx.moveTo(-44, -4); ctx.lineTo(-18, -4);
      ctx.moveTo(18, -4); ctx.lineTo(44, -4);
      ctx.stroke();
    } else if (expression === "kaget") {
      ctx.fillStyle = "#ffffff";
      ctx.beginPath(); ctx.arc(-30, -8, 19, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.arc(30, -8, 19, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#1f140d";
      ctx.beginPath(); ctx.arc(-30, -8, 6, 0, Math.PI * 2); ctx.arc(30, -8, 6, 0, Math.PI * 2); ctx.fill();
    } else if (expression === "ketawa") {
      ctx.beginPath(); ctx.arc(-30, 2, 15, Math.PI, 0); ctx.stroke();
      ctx.beginPath(); ctx.arc(30, 2, 15, Math.PI, 0); ctx.stroke();
    } else {
      ctx.beginPath(); ctx.arc(-30, -6, 8.5, 0, Math.PI * 2); ctx.arc(30, -6, 8.5, 0, Math.PI * 2); ctx.fill();
      if (expression === "curiga" || expression === "marah") {
        ctx.beginPath();
        ctx.moveTo(-50, -24); ctx.lineTo(-12, -16);
        ctx.moveTo(50, -24); ctx.lineTo(12, -16);
        ctx.stroke();
      }
    }

    // Mouth (Rhubarb viseme shapes)
    ctx.strokeStyle = "#26180e";
    ctx.fillStyle = "#a32828";
    ctx.lineWidth = 7;
    if (viseme === "X" || viseme === "A") {
      ctx.beginPath();
      if (expression === "curiga" || expression === "marah") {
        ctx.moveTo(-20, 34); ctx.lineTo(20, 34);
      } else {
        ctx.arc(0, 24, 20, 0.15 * Math.PI, 0.85 * Math.PI);
      }
      ctx.stroke();
    } else if (viseme === "D" || viseme === "C" || expression === "kaget") {
      ctx.beginPath(); ctx.ellipse(0, 34, 20, 15, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    } else {
      ctx.beginPath(); ctx.ellipse(0, 32, 18, 9, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }

    if (comic === "!") {
      ctx.fillStyle = "#e63926";
      ctx.strokeStyle = "#1f140d";
      ctx.lineWidth = 7;
      ctx.beginPath(); ctx.roundRect(-11, -182, 22, 52, 8); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.arc(0, -114, 11, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }
    ctx.restore();
  }

  update(state, shot, camera, timeSec, timeMs) {
    // Support smooth walk-in / blocking movement (from_pos -> to_pos)
    const dur = Math.max(1, shot.end_ms - shot.start_ms);
    const moveDur = state.move_ms || dur;
    const rawT = Math.min(1, Math.max(0, (timeMs - shot.start_ms) / moveDur));
    const t = rawT < 0.5 ? 2 * rawT * rawT : 1 - Math.pow(-2 * rawT + 2, 2) / 2;

    const fromPos = state.from_pos || state.pos || [0, 0, 0];
    const toPos = state.to_pos || state.pos || fromPos;
    const isWalking = Boolean(state.from_pos && state.to_pos && rawT < 0.99);

    const x = fromPos[0] + (toPos[0] - fromPos[0]) * t;
    const y = fromPos[1] + (toPos[1] - fromPos[1]) * t;
    const z = fromPos[2] + (toPos[2] - fromPos[2]) * t;

    const hop = isWalking ? Math.abs(Math.sin(timeSec * 12)) * 0.06 : 0;
    this.mesh.position.set(x, y + this.baseHeight / 2 + hop, z);
    if (!isWalking) snapToGround(this.mesh, y);

    // Expressive head tilt / shake / nod
    let headTilt = state.speaking ? Math.sin(timeSec * 7.5) * 0.065 : Math.sin(timeSec * 1.8) * 0.02;
    let headOffsetX = 0;
    if (state.head_action === "geleng") {
      headOffsetX = Math.sin(timeSec * 18) * 14;
      headTilt = Math.sin(timeSec * 18) * 0.09;
    } else if (state.head_action === "angguk") {
      headTilt = Math.sin(timeSec * 14) * 0.11;
    }

    const phase = (timeSec + this.id.length * 0.7) % 3.6;
    const blink = phase > 3.45;

    this.draw({
      expression: state.expression || "senyum",
      viseme: state.viseme || "X",
      blink,
      gesture: state.gesture || "idle",
      comic: state.comic || null,
      walkPhase: timeSec * 12,
      isWalking,
      headTilt,
      headOffsetX,
      gesturePhase: timeSec,
    });
    this.texture.needsUpdate = true;

    // Elastic squash-and-stretch on reaction or speaking
    const squash = state.expression === "kaget" && (timeMs - shot.start_ms) < 280
      ? Math.sin(((timeMs - shot.start_ms) / 280) * Math.PI) * 0.12
      : (state.speaking ? Math.abs(Math.sin(timeSec * 10)) * 0.035 : 0);

    const flipX = state.facing === "left" ? -1 : 1;
    this.mesh.scale.set(flipX * (1 - squash * 0.45), 1 + squash, 1);

    // Cylindrical Y-axis billboard
    this.mesh.lookAt(camera.position.x, this.mesh.position.y, camera.position.z);
  }
}
