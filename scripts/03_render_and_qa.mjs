#!/usr/bin/env node
/**
 * Deterministic Headless Chromium (SwiftShader) Renderer & QA Contact Sheet Generator.
 * Supports:
 *   --mode proof             -> staged proof stills (shot starts/mids/ends, wipe seams, shake/dust beats) + contact sheet
 *   --mode qa                -> mid-shot keyframes + safe-area grid
 *   --mode draft             -> every 3rd frame at 540x960 with VO, cheap motion check
 *   --mode render --chunk i/n -> final frames piped as JPEG into FFmpeg (zero disk bloat)
 */

import fs from "node:fs";
import path from "node:path";
import http from "node:http";
import { spawn } from "node:child_process";
import { chromium } from "playwright";

function parseArgs(argv) {
  const args = { mode: "qa", chunk: "1/1", project: "contoh-mang-dadang" };
  for (let i = 2; i < argv.length; i++) {
    if (argv[i] === "--project") args.project = argv[++i];
    else if (argv[i] === "--mode") args.mode = argv[++i];
    else if (argv[i] === "--chunk") args.chunk = argv[++i];
  }
  return args;
}

function startStaticServer(rootDir) {
  const mime = {
    ".html": "text/html",
    ".js": "application/javascript",
    ".mjs": "application/javascript",
    ".json": "application/json",
    ".css": "text/css",
    ".png": "image/png",
  };
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const reqPath = (req.url || "/").split("?")[0];
      const filePath = path.join(rootDir, reqPath === "/" ? "engine/index.html" : reqPath);
      if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
        res.writeHead(404);
        res.end("Not found");
        return;
      }
      const ext = path.extname(filePath);
      res.writeHead(200, { "Content-Type": mime[ext] || "application/octet-stream" });
      fs.createReadStream(filePath).pipe(res);
    });
    server.listen(0, "127.0.0.1", () => {
      const { port } = server.address();
      resolve({ server, url: `http://127.0.0.1:${port}/engine/index.html` });
    });
  });
}

function loadJsonFallback(primary, fallback, defaultVal) {
  if (fs.existsSync(primary)) return JSON.parse(fs.readFileSync(primary, "utf-8"));
  if (fs.existsSync(fallback)) return JSON.parse(fs.readFileSync(fallback, "utf-8"));
  return defaultVal;
}

function discoverChromium(rootDir) {
  const base = path.join(rootDir, ".playwright-browsers");
  if (!fs.existsSync(base)) return undefined;
  for (const d of fs.readdirSync(base).sort().reverse()) {
    for (const rel of ["chrome-linux/chrome", "chrome-linux/headless_shell"]) {
      const c = path.join(base, d, rel);
      if (fs.existsSync(c)) return c;
    }
  }
  return undefined;
}

function proofTimes(plan) {
  const times = new Set();
  for (const s of plan.shots) {
    times.add(s.start_ms + 500);
    times.add(Math.round((s.start_ms + s.end_ms) / 2));
    times.add(s.end_ms - 500);
    if (s.wipe) times.add(s.end_ms); // whip-wipe seam centre
    for (const sh of s.shakes || []) times.add(sh.at_ms + 100);
    for (const pa of s.particles || []) times.add(pa.at_ms + 350);
  }
  return [...times].filter((ms) => ms >= 0 && ms < plan.meta.duration_ms).sort((a, b) => a - b);
}

async function main() {
  const args = parseArgs(process.argv);
  const rootDir = process.cwd();
  const projDir = path.join(rootDir, "projects", args.project);
  const plan = JSON.parse(fs.readFileSync(path.join(projDir, "story_plan.json"), "utf-8"));
  const words = loadJsonFallback(
    path.join(projDir, "audio/words.json"),
    path.join(projDir, "sample_words.json"),
    { words: [] }
  );
  const lipsync = loadJsonFallback(
    path.join(projDir, "audio/lipsync.json"),
    path.join(projDir, "sample_lipsync.json"),
    { tracks: {} }
  );

  const { width, height, fps, duration_ms } = plan.meta;
  const totalFrames = Math.ceil((duration_ms / 1000) * fps);
  const { server, url } = await startStaticServer(rootDir);

  const browser = await chromium.launch({
    headless: true,
    executablePath: process.env.CHROMIUM_PATH || discoverChromium(rootDir),
    args: [
      "--use-gl=angle",
      "--use-angle=swiftshader",
      "--enable-unsafe-swiftshader",
      "--disable-dev-shm-usage",
      "--no-sandbox",
    ],
  });

  try {
    const page = await browser.newPage({
      viewport: { width, height },
      // Draft is a 540x960 motion check: rasterise at half scale instead of
      // rendering 1080x1920 screenshots and downscaling in ffmpeg. CSS layout
      // stays 1080x1920, so caption/DoF proportions are unchanged.
      deviceScaleFactor: args.mode === "draft" ? 0.5 : 1,
    });
    await page.goto(url, { waitUntil: "networkidle" });
    await page.evaluate(
      ({ plan, words, lipsync, showSafeZone }) =>
        window.__initProject({ plan, words, lipsync, showSafeZone }),
      { plan, words, lipsync, showSafeZone: args.mode === "qa" }
    );

    if (args.mode === "qa" || args.mode === "proof") {
      const qaDir = path.join(projDir, "qa");
      fs.mkdirSync(qaDir, { recursive: true });
      const sampleMs = args.mode === "proof"
        ? proofTimes(plan)
        : plan.shots.map((s) => Math.round((s.start_ms + s.end_ms) / 2));
      const framePaths = [];
      for (let i = 0; i < sampleMs.length; i++) {
        await page.evaluate((t) => window.__renderAt(t), sampleMs[i] / 1000);
        const outPng = path.join(qaDir, `${args.mode}_${String(i + 1).padStart(2, "0")}_${sampleMs[i]}ms.png`);
        await page.screenshot({ path: outPng, type: "png" });
        framePaths.push(outPng);
      }
      console.log(`[OK] Rendered ${framePaths.length} ${args.mode} frames in ${qaDir}`);
      // Contact sheet via PIL helper (labels each frame with its timestamp)
      const sheet = path.join(qaDir, "contact_sheet.png");
      await new Promise((resolve) => {
        const py = spawn("python3", [path.join(rootDir, "scripts/make_contact_sheet.py"), sheet, ...framePaths],
          { stdio: "inherit" });
        py.on("close", () => resolve());
        py.on("error", () => resolve());
      });
      if (fs.existsSync(sheet)) console.log(`[OK] Contact sheet -> ${sheet}`);
    } else if (args.mode === "draft") {
      const outDir = path.join(projDir, "out");
      fs.mkdirSync(outDir, { recursive: true });
      const draftMp4 = path.join(outDir, "draft.mp4");
      const ffmpeg = spawn("ffmpeg", [
        "-hide_banner", "-loglevel", "error",
        "-y", "-f", "image2pipe", "-vcodec", "mjpeg", "-r", String(fps / 3),
        "-i", "pipe:0", "-vf", "scale=540:960",
        "-c:v", "libx264", "-preset", "veryfast", "-crf", "23", "-pix_fmt", "yuv420p",
        draftMp4,
      ], { stdio: ["pipe", "inherit", "inherit"] });
      let n = 0;
      const draftFrames = Math.ceil(totalFrames / 3);
      for (let f = 0; f < totalFrames; f += 3) {
        await page.evaluate((t) => window.__renderAt(t), f / fps);
        const buf = await page.screenshot({ type: "jpeg", quality: 85 });
        if (!ffmpeg.stdin.write(buf)) await new Promise((r) => ffmpeg.stdin.once("drain", r));
        n++;
        if (n % 30 === 0 || n === draftFrames) console.log(`[draft] frame ${n}/${draftFrames}`);
      }
      ffmpeg.stdin.end();
      await new Promise((resolve, reject) => {
        ffmpeg.on("close", (code) => (code === 0 ? resolve() : reject(new Error(`ffmpeg exited ${code}`))));
      });
      console.log(`[OK] Draft (${n} frames, every 3rd, 540x960) -> ${draftMp4}`);
      const vo = path.join(projDir, "audio/vo_master.wav");
      if (fs.existsSync(vo)) {
        const withAudio = path.join(outDir, "draft_with_audio.mp4");
        await new Promise((resolve, reject) => {
          const ff = spawn("ffmpeg", ["-y", "-i", draftMp4, "-i", vo, "-map", "0:v", "-map", "1:a",
            "-c:v", "copy", "-c:a", "aac", "-shortest", "-movflags", "+faststart", withAudio],
            { stdio: "inherit" });
          ff.on("close", (code) => (code === 0 ? resolve() : reject(new Error(`ffmpeg mux exited ${code}`))));
        });
        console.log(`[OK] Draft with VO -> ${withAudio}`);
      }
    } else {
      const [chunkIdx, chunkTotal] = args.chunk.split("/").map(Number);
      const framesPerChunk = Math.ceil(totalFrames / chunkTotal);
      const startFrame = (chunkIdx - 1) * framesPerChunk;
      const endFrame = Math.min(totalFrames, chunkIdx * framesPerChunk);

      const outDir = path.join(projDir, "out");
      fs.mkdirSync(outDir, { recursive: true });
      const outMp4 = path.join(outDir, `chunk_${String(chunkIdx).padStart(2, "0")}.mp4`);

      const ffmpeg = spawn("ffmpeg", [
        "-y",
        "-f", "image2pipe",
        "-vcodec", "mjpeg",
        "-r", String(fps),
        "-i", "pipe:0",
        "-c:v", "libx264",
        "-preset", "veryfast",
        "-crf", "19",
        "-pix_fmt", "yuv420p",
        outMp4,
      ], { stdio: ["pipe", "inherit", "inherit"] });

      for (let f = startFrame; f < endFrame; f++) {
        await page.evaluate((t) => window.__renderAt(t), f / fps);
        const buf = await page.screenshot({ type: "jpeg", quality: 92 });
        if (!ffmpeg.stdin.write(buf)) {
          await new Promise((r) => ffmpeg.stdin.once("drain", r));
        }
        if ((f - startFrame) % 30 === 0) {
          console.log(`[chunk ${chunkIdx}/${chunkTotal}] frame ${f + 1}/${endFrame}`);
        }
      }
      ffmpeg.stdin.end();
      await new Promise((resolve, reject) => {
        ffmpeg.on("close", (code) => (code === 0 ? resolve() : reject(new Error(`ffmpeg exited ${code}`))));
      });
      console.log(`[OK] Chunk rendered -> ${outMp4}`);
    }
  } finally {
    await browser.close();
    server.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
