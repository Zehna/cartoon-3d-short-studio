import * as THREE from "three";

/**
 * 3 cinematic storytelling lighting moods inspired by 2.5D miniature dioramas:
 * - midday_blue      : Bright optimistic daytime (blue sky, warm sun)
 * - dusk_purple      : Dramatic sunset / rising tension (purple-orange sky, low sun)
 * - lantern_interior : Warm indoor punchline lighting (dark amber backdrop + glowing lantern)
 */
export const LIGHTING_PRESETS = {
  midday_blue: {
    sky: "#8ecaff",
    fogColor: "#cbe6ff",
    fogNear: 16,
    fogFar: 48,
    hemiSky: "#fff8eb",
    hemiGround: "#c79a6b",
    hemiIntensity: 0.95,
    sunColor: "#ffe4b5",
    sunIntensity: 1.55,
    sunPos: [10, 14, 8],
    lantern: false,
    gradeFilter: "contrast(1.03) saturate(1.08)",
  },
  dusk_purple: {
    sky: "#8f4b78",
    fogColor: "#c86d63",
    fogNear: 12,
    fogFar: 38,
    hemiSky: "#ff9e7d",
    hemiGround: "#4b2848",
    hemiIntensity: 0.78,
    sunColor: "#ff7b47",
    sunIntensity: 1.75,
    sunPos: [-12, 5.5, 6],
    lantern: false,
    gradeFilter: "contrast(1.08) saturate(1.18) sepia(0.08)",
  },
  lantern_interior: {
    sky: "#24160e",
    fogColor: "#331e12",
    fogNear: 6,
    fogFar: 22,
    hemiSky: "#ffd28a",
    hemiGround: "#2e1a10",
    hemiIntensity: 0.45,
    sunColor: "#ffb85c",
    sunIntensity: 0.55,
    sunPos: [3, 6, 4],
    lantern: true,
    gradeFilter: "contrast(1.1) saturate(1.12)",
  },
};

export class LightingController {
  constructor(scene) {
    this.scene = scene;
    this.currentPreset = null;

    this.hemi = new THREE.HemisphereLight("#ffffff", "#888888", 1.0);
    scene.add(this.hemi);

    this.sun = new THREE.DirectionalLight("#ffe4b5", 1.5);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(1024, 1024); // SwiftShader-safe shadow map cap
    this.sun.shadow.camera.left = -12;
    this.sun.shadow.camera.right = 12;
    this.sun.shadow.camera.top = 12;
    this.sun.shadow.camera.bottom = -12;
    this.sun.shadow.bias = -0.001;
    scene.add(this.sun);

    // Warm lantern point light + subtle visual glow orb for lantern_interior
    this.lanternLight = new THREE.PointLight("#ffae42", 2.8, 12, 1.5);
    this.lanternLight.position.set(1.2, 2.0, 0.8);
    this.lanternLight.visible = false;
    scene.add(this.lanternLight);

    const orbGeo = new THREE.SphereGeometry(0.14, 12, 12);
    const orbMat = new THREE.MeshBasicMaterial({ color: "#ffe599" });
    this.lanternOrb = new THREE.Mesh(orbGeo, orbMat);
    this.lanternOrb.position.copy(this.lanternLight.position);
    this.lanternOrb.visible = false;
    scene.add(this.lanternOrb);
  }

  apply(presetName = "midday_blue", timeSec = 0, canvasEl = null) {
    const cfg = LIGHTING_PRESETS[presetName] || LIGHTING_PRESETS.midday_blue;
    if (this.currentPreset !== presetName) {
      this.currentPreset = presetName;
      this.scene.background = new THREE.Color(cfg.sky);
      this.scene.fog = new THREE.Fog(cfg.fogColor, cfg.fogNear, cfg.fogFar);
      this.hemi.color.set(cfg.hemiSky);
      this.hemi.groundColor.set(cfg.hemiGround);
      this.hemi.intensity = cfg.hemiIntensity;
      this.sun.color.set(cfg.sunColor);
      this.sun.intensity = cfg.sunIntensity;
      this.sun.position.set(...cfg.sunPos);
      this.lanternLight.visible = Boolean(cfg.lantern);
      this.lanternOrb.visible = Boolean(cfg.lantern);
      // gradeFilter intentionally NOT applied as CSS filter: a full-frame
      // canvas filter forces CPU compositing every screenshot on SwiftShader.
      // The grade is baked into sky/fog/light colours above.
    }

    // Subtle deterministic lantern flicker
    if (cfg.lantern) {
      this.lanternLight.intensity = 2.6 + Math.sin(timeSec * 13.0) * 0.18 + Math.cos(timeSec * 7.3) * 0.1;
    }
  }
}
