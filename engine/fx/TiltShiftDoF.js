/**
 * CPU-Safe Tilt-Shift Depth of Field (Miniature Diorama Bokeh).
 * Uses layered backdrop-filter blur bands on top (sky/far background) and bottom (close foreground)
 * while keeping the midground focal band razor-sharp—fast on SwiftShader with zero WebGL slowdown.
 */
export class TiltShiftDoF {
  constructor(topEl, bottomEl) {
    this.topEl = topEl;
    this.bottomEl = bottomEl;
  }

  apply(dofCfg = { enabled: true, strength: 6 }) {
    const enabled = dofCfg?.enabled !== false;
    const blurPx = enabled ? Number(dofCfg?.strength ?? 6) : 0;
    const display = enabled && blurPx > 0 ? "block" : "none";

    if (this.topEl) {
      this.topEl.style.display = display;
      this.topEl.style.backdropFilter = `blur(${blurPx}px)`;
      this.topEl.style.webkitBackdropFilter = `blur(${blurPx}px)`;
    }
    if (this.bottomEl) {
      this.bottomEl.style.display = display;
      this.bottomEl.style.backdropFilter = `blur(${Math.round(blurPx * 1.25)}px)`;
      this.bottomEl.style.webkitBackdropFilter = `blur(${Math.round(blurPx * 1.25)}px)`;
    }
  }
}
