/**
 * Renders 1-3 word bold white captions with thick black outline inside TikTok/Reels safe area.
 */
export class CaptionLayer {
  constructor(el) {
    this.el = el;
  }

  update(words, timeMs) {
    if (!words || !words.length) {
      this.el.textContent = "";
      return;
    }
    const idx = words.findIndex((w) => timeMs >= w.start_ms && timeMs <= w.end_ms + 120);
    if (idx === -1) {
      this.el.textContent = "";
      return;
    }
    // Chunk in pairs within the same dialogue segment so a caption never
    // mixes the end of one line with the start of the next.
    const seg = words[idx].seg;
    let segStart = idx;
    if (seg !== undefined) while (segStart > 0 && words[segStart - 1].seg === seg) segStart--;
    const chunkStart = segStart + Math.floor((idx - segStart) / 2) * 2;
    const chunk = words.slice(chunkStart, chunkStart + 2)
      .filter((w) => seg === undefined || w.seg === seg)
      .map((w) => w.word).join(" ");
    this.el.textContent = chunk;
  }
}
