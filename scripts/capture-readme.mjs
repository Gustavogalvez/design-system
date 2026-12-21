/**
 * Captura los visuales del README desde las previews locales.
 *
 * Requisitos: `ffmpeg`, `gifski` y `cwebp` en el PATH. Playwright ya es
 * devDependency y sus navegadores se instalan con
 * `npx playwright install chromium`.
 *
 * Uso:
 *   node scripts/capture-readme.mjs            # todos los clips y estáticos
 *   node scripts/capture-readme.mjs hero menu  # solo esos nombres
 *
 * Salida: assets/readme/*.gif|webp. Los assets no se publican en npm.
 */
import { spawnSync } from "node:child_process";
import {
  createReadStream,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  rmSync,
  statSync,
} from "node:fs";
import { createServer } from "node:http";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const outDir = path.join(root, "assets/readme");
/* Salida de buena calidad: GIF nativo del viewport de captura (900 px de
 * ancho, 20 fps) y WebP a 2× (2400 × 1600) para pantallas de alta densidad. */
const GIF_FPS = 20;
const GIF_WIDTH = 900;
const GIF_QUALITY = 80;
const STILL_SCALE = 2;
const STILL_WIDTH = 2400;
const STILL_QUALITY = 88;
let tmp;
mkdirSync(outDir, { recursive: true });

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".json": "application/json",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".webp": "image/webp",
  ".woff2": "font/woff2",
  ".ico": "image/x-icon",
};

function startServer() {
  const server = createServer((req, res) => {
    let urlPath;
    try {
      urlPath = decodeURIComponent(new URL(req.url, "http://localhost").pathname);
    } catch {
      res.writeHead(400).end("bad request");
      return;
    }
    const file = path.resolve(root, `.${urlPath}`);
    const insideRoot = file === root || file.startsWith(`${root}${path.sep}`);
    if (!insideRoot || !existsSync(file) || statSync(file).isDirectory()) {
      res.writeHead(404).end("not found");
      return;
    }
    res.writeHead(200, {
      "content-type": MIME[path.extname(file)] ?? "application/octet-stream",
    });
    createReadStream(file).pipe(res);
  });
  return new Promise((resolve) => {
    server.listen(0, "127.0.0.1", () => {
      resolve({ server, base: `http://127.0.0.1:${server.address().port}` });
    });
  });
}

function run(command, args, options = {}) {
  const result = spawnSync(command, args, { stdio: "inherit", ...options });
  if (result.status !== 0) {
    throw new Error(`${command} falló (${result.status})`);
  }
}

async function ready(page) {
  await page.waitForLoadState("networkidle");
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(250);
}

const clips = {
  hero: {
    viewport: { width: 900, height: 560 },
    path: "/preview.html",
    async action(page) {
      await page.locator("[data-landing-theme]").click();
      await page.waitForTimeout(850);
      await page.evaluate(() => window.scrollBy({ top: 430, behavior: "smooth" }));
      await page.waitForTimeout(1100);
    },
  },
  "bottom-sheet": {
    viewport: { width: 900, height: 560 },
    path: "/preview/bottom-sheet.html",
    target: 'button[data-bottom-sheet-toggle="hoja-viva"]:not([disabled])',
    async action(page) {
      await page.locator('button[data-bottom-sheet-toggle="hoja-viva"]:not([disabled])').click();
      await page.waitForTimeout(900);
      const handle = page.locator("#hoja-viva [data-bottom-sheet-handle]");
      const box = await handle.boundingBox();
      const x = box.x + box.width / 2;
      const y = box.y + box.height / 2;
      await page.mouse.move(x, y);
      await page.mouse.down();
      await page.mouse.move(x, y - 150, { steps: 12 });
      await page.mouse.up();
      await page.waitForTimeout(700);
    },
  },
  menu: {
    viewport: { width: 900, height: 560 },
    path: "/preview/menu.html",
    target: '[aria-controls="menu-sub-demo"]',
    async action(page) {
      await page.locator('[aria-controls="menu-sub-demo"]').click();
      await page.waitForTimeout(400);
      await page.locator('[aria-controls="menu-sub-nivel2"]').click();
      await page.waitForTimeout(550);
      await page.keyboard.press("Escape");
      await page.waitForTimeout(300);
      await page.keyboard.press("Escape");
      await page.waitForTimeout(350);
    },
  },
  "time-picker": {
    viewport: { width: 900, height: 560 },
    path: "/preview/time-picker.html#estatico",
    target: "#tp-scroll",
    async action(page) {
      await page.evaluate(() => {
        document
          .querySelector('[data-m3-time-scroll-field="hour"] [data-m3-time-scroll-list]')
          ?.scrollBy({ top: 180, behavior: "smooth" });
      });
      await page.waitForTimeout(1000);
      await page.evaluate(() => {
        document
          .querySelector('[data-m3-time-scroll-field="minute"] [data-m3-time-scroll-list]')
          ?.scrollBy({ top: 260, behavior: "smooth" });
      });
      await page.waitForTimeout(1100);
    },
  },
  density: {
    viewport: { width: 900, height: 620 },
    path: "/preview/density.html",
    target: ".control",
    async action(page) {
      await page.selectOption("#densidad", "-3");
      await page.waitForTimeout(700);
      await page.selectOption("#densidad", "-1");
      await page.waitForTimeout(500);
      await page.selectOption("#densidad", "0");
      await page.waitForTimeout(500);
    },
  },
  "split-button": {
    viewport: { width: 900, height: 560 },
    path: "/preview/split-button.html",
    target: ".m3-split-button--filled",
    async action(page) {
      const toggle = page.locator(
        '.m3-split-button--filled [aria-controls="menu-variante-filled"]',
      );
      await toggle.click();
      await page.waitForTimeout(800);
      await toggle.click();
      await page.waitForTimeout(350);
    },
  },
  carousel: {
    viewport: { width: 900, height: 560 },
    path: "/preview/carousel.html",
    target: ".m3-carousel--hero",
    async action(page) {
      await page.evaluate(() => {
        document
          .querySelector(".m3-carousel--hero .m3-carousel__scroller")
          ?.scrollBy({ left: 520, behavior: "smooth" });
      });
      await page.waitForTimeout(1100);
      await page.evaluate(() => {
        document
          .querySelector(".m3-carousel--hero .m3-carousel__scroller")
          ?.scrollBy({ left: 520, behavior: "smooth" });
      });
      await page.waitForTimeout(1100);
    },
  },
  "fab-menu": {
    viewport: { width: 900, height: 560 },
    path: "/preview/fab-menu.html",
    target: "[data-demo-menu]",
    async action(page) {
      await page
        .locator("[data-demo-menu]")
        .evaluate((el) => el.closest("section")?.scrollIntoView({ block: "center" }));
      await page.waitForTimeout(350);
      await page.locator("[data-demo-menu] .m3-fab-menu__trigger").click();
      await page.waitForTimeout(900);
      await page.keyboard.press("Escape");
      await page.waitForTimeout(350);
    },
  },
};

const stills = {
  landing: {
    viewport: { width: 1200, height: 800 },
    path: "/preview.html",
    async prepare(page) {
      await page.locator("[data-landing-theme]").click();
      await page.waitForTimeout(500);
    },
  },
  gallery: {
    viewport: { width: 1200, height: 800 },
    path: "/gallery.html",
    async prepare(page) {
      await page.locator('[data-gallery-item][data-id="menu"]').click();
      await page.waitForTimeout(900);
    },
  },
  typography: {
    viewport: { width: 1200, height: 800 },
    path: "/preview/typography.html",
  },
  density: {
    viewport: { width: 1200, height: 800 },
    path: "/preview/density.html",
    async prepare(page) {
      await page.selectOption("#densidad", "-2");
      await page.waitForTimeout(400);
    },
  },
};

function videoDuration(file) {
  const result = spawnSync(
    "ffprobe",
    ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", file],
    { encoding: "utf8" },
  );
  return parseFloat(result.stdout.trim());
}

async function captureClip(browser, base, name, config) {
  const dir = path.join(tmp, "clips", name);
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });

  const t0 = Date.now();
  const context = await browser.newContext({
    viewport: config.viewport,
    colorScheme: "dark",
    recordVideo: { dir: path.join(tmp, "video"), size: config.viewport },
  });
  const page = await context.newPage();
  await page.goto(`${base}${config.path}`, { waitUntil: "networkidle" });
  await ready(page);
  if (config.target) {
    await page.locator(config.target).first().scrollIntoViewIfNeeded();
    await page.waitForTimeout(350);
  }
  const actionStart = Date.now();
  await config.action(page);
  await page.waitForTimeout(500);
  const actionEnd = Date.now();
  const video = page.video();
  await context.close();
  const videoPath = await video.path();
  const duration = videoDuration(videoPath);
  const start = Math.max(0, (actionStart - t0) / 1000 - 0.25);
  const length = Math.min(duration - start, (actionEnd - t0) / 1000 - start + 0.35);
  if (length <= 0.2) throw new Error(`${name}: clip demasiado corto (${length}s)`);

  const framesDir = path.join(dir, "frames");
  mkdirSync(framesDir, { recursive: true });
  run("ffmpeg", [
    "-y", "-loglevel", "error",
    "-ss", start.toFixed(2), "-t", length.toFixed(2),
    "-i", videoPath,
    "-vf", `fps=${GIF_FPS},scale=${GIF_WIDTH}:-1:flags=lanczos`,
    path.join(framesDir, "frame%04d.png"),
  ]);
  const frames = readdirSync(framesDir)
    .filter((file) => file.endsWith(".png"))
    .sort()
    .map((file) => path.join(framesDir, file));
  if (frames.length < 4) throw new Error(`${name}: muy pocos frames (${frames.length})`);
  const output = path.join(outDir, `${name}.gif`);
  run("gifski", [
    "--fps",
    String(GIF_FPS),
    "--width",
    String(GIF_WIDTH),
    "--quality",
    String(GIF_QUALITY),
    "--output",
    output,
    ...frames,
  ]);
  const bytes = statSync(output).size;
  console.log(`${name}.gif  ${frames.length} frames  ${(bytes / 1024).toFixed(0)} KiB  ${length.toFixed(1)}s`);
}

async function captureStill(browser, base, name, config) {
  const context = await browser.newContext({
    viewport: config.viewport,
    colorScheme: "dark",
    deviceScaleFactor: STILL_SCALE,
  });
  const page = await context.newPage();
  await page.goto(`${base}${config.path}`, { waitUntil: "networkidle" });
  await ready(page);
  if (config.prepare) {
    await config.prepare(page);
    await page.waitForTimeout(300);
  }
  const png = path.join(tmp, `${name}.png`);
  await page.screenshot({ path: png });
  await context.close();
  const output = path.join(outDir, `${name}.webp`);
  run("cwebp", [
    "-quiet",
    "-q",
    String(STILL_QUALITY),
    "-m",
    "6",
    "-sharp_yuv",
    "-resize",
    String(STILL_WIDTH),
    "0",
    png,
    "-o",
    output,
  ]);
  const bytes = statSync(output).size;
  console.log(`${name}.webp  ${(bytes / 1024).toFixed(0)} KiB`);
}

const requested = process.argv.slice(2);
const available = [...new Set([...Object.keys(clips), ...Object.keys(stills)])];
const unknown = requested.filter((name) => !available.includes(name));
if (unknown.length > 0) {
  console.error(
    `Asset desconocido: ${unknown.join(", ")}. Válidos: ${available.join(", ")}.`,
  );
  process.exit(1);
}
const want = (name) => requested.length === 0 || requested.includes(name);

for (const tool of ["ffmpeg", "ffprobe", "gifski", "cwebp"]) {
  if (spawnSync(tool, ["--version"], { stdio: "ignore" }).status !== 0 && spawnSync("which", [tool]).status !== 0) {
    console.error(`Falta ${tool} en el PATH.`);
    process.exit(1);
  }
}

tmp = mkdtempSync(path.join(os.tmpdir(), "m3-readme-capture-"));
let server;
let base;
let browser;
try {
  mkdirSync(path.join(tmp, "video"), { recursive: true });
  ({ server, base } = await startServer());
  browser = await chromium.launch();
  for (const [name, config] of Object.entries(clips)) {
    if (want(name)) await captureClip(browser, base, name, config);
  }
  for (const [name, config] of Object.entries(stills)) {
    if (want(name)) await captureStill(browser, base, name, config);
  }
} finally {
  await browser?.close();
  server?.close();
  rmSync(tmp, { recursive: true, force: true });
}
