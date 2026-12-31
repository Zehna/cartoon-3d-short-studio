/**
 * Upgraded v3 512x512 2D Cartoon Character Rig:
 * - Supports 6 distinct characters (mang_dadang, bu_yati, mang_odin, bu_siti, bu_rini, bu_tuti)
 * - Fixed blink vs kaget/ketawa eye bug (never winks one eye!)
 * - Richer hijab drape, farmer hat rim, neck towel, waist pouch, comic '!' pop, and hand props
 */

const PALETTES = {
  mang_dadang: { skin: "#f4b982", body: "#ffffff", stripe: "#2c7be5", hat: "#e9d5a1", towel: "#f26419", pouch: "#5c4d3c", hijab: null },
  bu_yati:     { skin: "#f5c294", body: "#b97a2d", stripe: null, hat: null, hijab: "#8a4b9e", hijabInner: "#5b2c6f" },
  bu_siti:     { skin: "#f2bc8d", body: "#2f7d9a", stripe: null, hat: null, hijab: "#e09f3e", hijabInner: "#9e6616" },
  bu_rini:     { skin: "#f7c79c", body: "#d96c87", stripe: null, hat: null, hijab: "#3d9970", hijabInner: "#215c42" },
  bu_tuti:     { skin: "#ecc092", body: "#5b8c5a", stripe: null, hat: null, hijab: "#c85a32", hijabInner: "#7d3116" },
  mang_odin:   { skin: "#e9a96f", body: "#f4c430", stripe: null, hat: "#d94e28", hijab: null },
};

export class CharacterRig2D {
  constructor(id) {
    this.id = id;
    this.palette = PALETTES[id] || PALETTES.mang_dadang;
    this.canvas = document.createElement("canvas");
    this.canvas.width = 512;
    this.canvas.height = 512;
    this.ctx = this.canvas.getContext("2d");
    this.lastKey = "";
  }

  draw({ expression = "senyum", viseme = "X", blink = false, gesture = "idle", comic = null }) {
    // Fix: Never allow blink to override extreme expressions (prevents one-eye glitch)
    const effectiveBlink = blink && (expression === "senyum" || expression === "curiga");
    const key = `${expression}|${viseme}|${effectiveBlink}|${gesture}|${comic || ""}`;
    if (key === this.lastKey) return false;
    this.lastKey = key;

    const ctx = this.ctx;
    const p = this.palette;
    ctx.clearRect(0, 0, 512, 512);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    // Grounded legs + shoes
    ctx.strokeStyle = "#3a2a1e";
    ctx.lineWidth = 11;
    ctx.beginPath();
    ctx.moveTo(224, 396); ctx.lineTo(224, 492);
    ctx.moveTo(288, 396); ctx.lineTo(288, 492);
    ctx.stroke();
    ctx.fillStyle = "#3a2a1e";
    ctx.beginPath();
    ctx.ellipse(228, 496, 18, 8, 0, 0, Math.PI * 2);
    ctx.ellipse(292, 496, 18, 8, 0, 0, Math.PI * 2);
    ctx.fill();

    // Body
    ctx.fillStyle = p.body;
    ctx.strokeStyle = "#2b1d12";
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.roundRect(184, 212, 144, 194, 68);
    ctx.fill();
    if (p.stripe) {
      ctx.save();
      ctx.clip();
      ctx.fillStyle = p.stripe;
      for (let y = 236; y < 396; y += 28) ctx.fillRect(180, y, 152, 12);
      ctx.restore();
    }
    ctx.stroke();

    // Mang Dadang neck towel & waist pouch
    if (p.towel) {
      ctx.fillStyle = p.towel;
      ctx.beginPath();
      ctx.roundRect(198, 216, 26, 78, 10);
      ctx.fill();
      ctx.stroke();
    }
    if (p.pouch) {
      ctx.fillStyle = p.pouch;
      ctx.beginPath();
      ctx.roundRect(226, 356, 62, 28, 8);
      ctx.fill();
      ctx.stroke();
    }

    // Draped hijab shoulders (for hijab characters)
    if (p.hijab) {
      ctx.fillStyle = p.hijab;
      ctx.strokeStyle = "#2b1d12";
      ctx.lineWidth = 9;
      ctx.beginPath();
      ctx.moveTo(168, 165);
      ctx.quadraticCurveTo(164, 255, 256, 265);
      ctx.quadraticCurveTo(348, 255, 344, 165);
      ctx.arc(256, 158, 90, 0, Math.PI, true);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    // Arms & hand props
    ctx.strokeStyle = "#3a2a1e";
    ctx.lineWidth = 10;
    ctx.beginPath();
    if (gesture === "tunjuk") {
      ctx.moveTo(186, 272); ctx.lineTo(138, 316);
      ctx.moveTo(326, 272); ctx.lineTo(405, 240);
    } else if (gesture === "lipat_tangan") {
      ctx.moveTo(186, 276); ctx.lineTo(256, 296);
      ctx.moveTo(326, 276); ctx.lineTo(256, 296);
    } else if (gesture === "angkat_tangan") {
      ctx.moveTo(186, 266); ctx.lineTo(132, 200);
      ctx.moveTo(326, 266); ctx.lineTo(380, 200);
    } else {
      ctx.moveTo(186, 272); ctx.quadraticCurveTo(148, 310, 182, 348);
      ctx.moveTo(326, 272); ctx.quadraticCurveTo(364, 310, 330, 348);
    }
    ctx.stroke();

    // Shopping bag prop when gesture === "bawa_tas"
    if (gesture === "bawa_tas") {
      ctx.fillStyle = "#e65f45";
      ctx.strokeStyle = "#2b1d12";
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.roundRect(326, 332, 46, 54, 8);
      ctx.fill();
      ctx.stroke();
    }

    // Head
    ctx.fillStyle = p.skin;
    ctx.strokeStyle = "#2b1d12";
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.arc(256, 158, 64, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Hat with band
    if (p.hat) {
      ctx.fillStyle = p.hat;
      ctx.beginPath();
      ctx.ellipse(256, 114, 96, 16, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(256, 112, 60, Math.PI, 0);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = "#6e4e2e";
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.moveTo(198, 108); ctx.lineTo(314, 108);
      ctx.stroke();
    }

    // Eyes & Eyebrows (Strictly symmetric!)
    ctx.fillStyle = "#1f140d";
    ctx.strokeStyle = "#1f140d";
    ctx.lineWidth = 7;
    if (effectiveBlink) {
      ctx.beginPath();
      ctx.moveTo(218, 154); ctx.lineTo(240, 154);
      ctx.moveTo(272, 154); ctx.lineTo(294, 154);
      ctx.stroke();
    } else if (expression === "kaget") {
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(230, 150, 16, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
      ctx.beginPath();
      ctx.arc(282, 150, 16, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#1f140d";
      ctx.beginPath();
      ctx.arc(230, 150, 5, 0, Math.PI * 2);
      ctx.arc(282, 150, 5, 0, Math.PI * 2);
      ctx.fill();
    } else if (expression === "ketawa") {
      ctx.beginPath();
      ctx.arc(230, 158, 13, Math.PI, 0);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(282, 158, 13, Math.PI, 0);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.arc(230, 152, 7, 0, Math.PI * 2);
      ctx.arc(282, 152, 7, 0, Math.PI * 2);
      ctx.fill();
      if (expression === "curiga" || expression === "marah") {
        ctx.beginPath();
        ctx.moveTo(214, 136); ctx.lineTo(246, 142);
        ctx.moveTo(298, 136); ctx.lineTo(266, 142);
        ctx.stroke();
      }
    }

    // Mouth (Rhubarb visemes A-H, X)
    ctx.strokeStyle = "#2b1d12";
    ctx.fillStyle = "#9e2a2b";
    ctx.lineWidth = 6;
    if (viseme === "X" || viseme === "A") {
      ctx.beginPath();
      if (expression === "curiga" || expression === "marah") {
        ctx.moveTo(238, 186); ctx.lineTo(274, 186);
      } else {
        ctx.arc(256, 178, 16, 0.15 * Math.PI, 0.85 * Math.PI);
      }
      ctx.stroke();
    } else if (viseme === "D" || viseme === "C" || expression === "kaget") {
      ctx.beginPath();
      ctx.ellipse(256, 186, 17, 13, 0, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.ellipse(256, 184, 15, 7, 0, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
    }

    // Comic exclamation mark '!' pop above head
    if (comic === "!") {
      ctx.fillStyle = "#e63926";
      ctx.strokeStyle = "#1f140d";
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.roundRect(247, 14, 18, 44, 7);
      ctx.fill(); ctx.stroke();
      ctx.beginPath();
      ctx.arc(256, 72, 9, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
    }

    return true;
  }
}
