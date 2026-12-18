import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import { chromium } from "@playwright/test";
import { decodePng } from "./visual/png.mjs";
import {
  bigStep,
  clampRange,
  displayValue,
  initAllSliders,
  initSlider,
  percentOf,
  spokenValue,
  stepSpec,
  valueFromTrackPoint,
} from "../src/behaviors/slider.js";

const read = (path) =>
  readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const rawCss = read("src/components/slider.css");
const css = rawCss.replace(/\/\*[\s\S]*?\*\//g, "");
const preview = read("preview/slider.html");
const behavior = read("src/behaviors/slider.js");
const dts = read("src/behaviors/slider.d.ts");

function blockOf(source, selector) {
  const start = source.indexOf(selector);
  assert.notEqual(start, -1, `falta ${selector}`);
  const open = source.indexOf("{", start);
  let depth = 0;
  for (let i = open; i < source.length; i += 1) {
    if (source[i] === "{") depth += 1;
    if (source[i] === "}") depth -= 1;
    if (depth === 0) return source.slice(open + 1, i);
  }
  throw new Error(`bloque sin cierre: ${selector}`);
}

function hasChromium() {
  try {
    const path = chromium.executablePath();
    return Boolean(path && existsSync(path));
  } catch {
    return false;
  }
}

/* --- Geometría M3 Expressive --------------------------------------------- */

test("sliders M3: tallas con radios de pista y padding de icono por talla", () => {
  const base = blockOf(css, ".m3-slider {");
  assert.match(base, /--_track:\s*16px/);
  assert.match(base, /--_track-radius:\s*var\(--md-sys-shape-corner-small\)/);
  assert.match(base, /--_icon-padding:\s*0px/);
  assert.match(base, /--_gap:\s*var\(--space-1-5\)/);
  assert.doesNotMatch(
    base,
    /--m3-slider-stops\s*:/,
    "no debe pisar la herencia de --m3-slider-stops",
  );

  const small = blockOf(css, ".m3-slider--small {");
  assert.match(small, /--_track:\s*24px/);
  assert.doesNotMatch(small, /--_track-radius/);

  const medium = blockOf(css, ".m3-slider--medium {");
  assert.match(medium, /--_track:\s*40px/);
  assert.match(medium, /--_track-radius:\s*var\(--md-sys-shape-corner-medium\)/);
  assert.match(medium, /--_handle-h:\s*52px/);
  assert.match(medium, /--_icon-size:\s*24px/);
  assert.match(medium, /--_icon-padding:\s*var\(--space-1-5\)/);

  const large = blockOf(css, ".m3-slider--large {");
  assert.match(large, /--_track:\s*56px/);
  assert.match(large, /--_track-radius:\s*var\(--md-sys-shape-corner-large\)/);
  assert.match(large, /--_handle-h:\s*68px/);
  assert.match(large, /--_icon-size:\s*24px/);
  assert.match(large, /--_icon-padding:\s*var\(--space-1-5\)/);

  const xlarge = blockOf(css, ".m3-slider--xlarge {");
  assert.match(xlarge, /--_track:\s*96px/);
  assert.match(
    xlarge,
    /--_track-radius:\s*var\(--md-sys-shape-corner-extra-large\)/,
  );
  assert.match(xlarge, /--_handle-h:\s*108px/);
  assert.match(xlarge, /--_icon-size:\s*32px/);
  assert.match(xlarge, /--_icon-padding:\s*var\(--space-2\)/);
});

test("sliders M3: la pista usa el radio por talla en WebKit, Firefox y rango", () => {
  const webkit = blockOf(
    css,
    ".m3-slider__input::-webkit-slider-runnable-track {",
  );
  assert.match(webkit, /border-radius:\s*var\(--_track-radius\)/);
  assert.doesNotMatch(webkit, /shape-corner-full/);

  const moz = blockOf(css, ".m3-slider__input::-moz-range-track {");
  assert.match(moz, /border-radius:\s*var\(--_track-radius\)/);
  assert.doesNotMatch(moz, /shape-corner-full/);
  assert.match(
    moz,
    /linear-gradient\(\s*to right,\s*transparent 0 var\(--_rest-b-start\),\s*var\(--_track-inactive\) var\(--_rest-b-start\)\s*\)/s,
  );

  const mozProgress = blockOf(css, ".m3-slider__input::-moz-range-progress {");
  assert.match(
    mozProgress,
    /linear-gradient\(\s*to right,\s*var\(--_track-active\) 0 calc\(100% - var\(--_gap-current\)\),\s*transparent calc\(100% - var\(--_gap-current\)\)\s*\)/s,
  );
  assert.match(
    blockOf(css, ".m3-slider__input:dir(rtl)::-moz-range-progress {"),
    /linear-gradient\(\s*to left,\s*var\(--_track-active\) 0 calc\(100% - var\(--_gap-current\)\)/s,
  );

  const rangeTrack = blockOf(css, ".m3-slider__track {");
  assert.match(rangeTrack, /border-radius:\s*var\(--_track-radius\)/);
  assert.doesNotMatch(rangeTrack, /shape-corner-full/);

  const thumb = blockOf(css, ".m3-slider__input::-webkit-slider-thumb {");
  assert.match(thumb, /border-radius:\s*var\(--md-sys-shape-corner-full\)/);
});

/* --- Asa, pulsado y movimiento ------------------------------------------- */

test("sliders M3: el asa se estrecha al pulsar con transform y hueco derivado", () => {
  const input = blockOf(css, ".m3-slider__input {");
  assert.match(
    input,
    /--_handle-visual-w:\s*calc\(var\(--_handle-w\)\s*\*\s*var\(--_handle-scale, 1\)\)/,
  );
  assert.match(
    input,
    /--_gap-current:\s*calc\(var\(--_gap\)\s*\+\s*var\(--_handle-visual-w\)\s*\/\s*2\)/,
  );

  const active = blockOf(css, ".m3-slider__input:not(:disabled):active {");
  assert.match(active, /--_handle-scale:\s*0\.5/);
  assert.doesNotMatch(active, /(?<![-\w])--_handle-w\s*:/);

  const dragging = blockOf(
    css,
    ".m3-slider__input.m3-slider__input--dragging:not(:disabled) {",
  );
  assert.match(dragging, /--_handle-scale:\s*0\.5/);

  const webkitThumb = blockOf(
    css,
    ".m3-slider__input::-webkit-slider-thumb {",
  );
  assert.match(
    webkitThumb,
    /transform:\s*scaleX\(var\(--_handle-scale, 1\)\)/,
  );
  assert.match(
    webkitThumb,
    /transition:\s*transform var\(--md-sys-motion-spatial-fast\),\s*background-color var\(--md-sys-motion-effects-fast\)/,
  );
  assert.doesNotMatch(webkitThumb, /width var\(/);

  const mozThumb = blockOf(css, ".m3-slider__input::-moz-range-thumb {");
  assert.match(mozThumb, /transform:\s*scaleX\(var\(--_handle-scale, 1\)\)/);
  assert.match(
    mozThumb,
    /transition:\s*transform var\(--md-sys-motion-spatial-fast\),\s*background-color var\(--md-sys-motion-effects-fast\)/,
  );
  assert.doesNotMatch(mozThumb, /width var\(/);
});

test("sliders M3: ripple de pulsado con reduced-motion desactivado", () => {
  const activeState = blockOf(
    css,
    ".m3-slider__input:not(:disabled):active ~ .m3-slider__state {",
  );
  assert.match(
    activeState,
    /animation:\s*m3-slider-ripple var\(--md-sys-motion-spatial-fast\)/,
  );
  const draggingState = blockOf(
    css,
    ".m3-slider__input.m3-slider__input--dragging:not(:disabled) ~ .m3-slider__state {",
  );
  assert.match(draggingState, /opacity:\s*var\(--state-dragged\)/);
  assert.match(
    draggingState,
    /animation:\s*m3-slider-ripple var\(--md-sys-motion-spatial-fast\)/,
  );
  const draggingBubble = blockOf(
    css,
    ".m3-slider__input.m3-slider__input--dragging:not(:disabled) ~ .m3-slider__bubble {",
  );
  assert.match(draggingBubble, /opacity:\s*1/);
  assert.match(draggingBubble, /scale:\s*1/);
  assert.match(
    css,
    /\.m3-slider__rail:has\(\.m3-slider__input:not\(:disabled\):focus-visible:not\(\.m3-slider__input--dragging\)\)::after/,
  );
  assert.match(
    css,
    /@keyframes m3-slider-ripple\s*\{\s*from\s*\{\s*scale:\s*0\.5;?\s*\}\s*to\s*\{\s*scale:\s*1;?\s*\}\s*\}/,
  );

  const reduced = blockOf(css, "@media (prefers-reduced-motion: reduce) {");
  assert.match(
    reduced,
    /\.m3-slider__input::-webkit-slider-thumb\s*\{[^}]*transition:\s*none/s,
  );
  assert.match(
    reduced,
    /\.m3-slider__input::-moz-range-thumb\s*\{[^}]*transition:\s*none/s,
  );
  assert.match(
    reduced,
    /\.m3-slider__input:not\(:disabled\):active ~ \.m3-slider__state\s*\{[^}]*animation:\s*none/s,
  );
  assert.match(
    reduced,
    /\.m3-slider__input\.m3-slider__input--dragging:not\(:disabled\) ~ \.m3-slider__state\s*\{[^}]*animation:\s*none/s,
  );
});

/* --- Icono insertado ----------------------------------------------------- */

test("sliders M3: icono insertado con padding 6/8, umbral geométrico y solo estándar", () => {
  const rail = blockOf(css, ".m3-slider__rail {");
  assert.match(rail, /container-type:\s*inline-size/);

  const icon = blockOf(css, ".m3-slider__icon--inset {");
  assert.match(
    icon,
    /inset-inline-start:\s*calc\(var\(--_padding\) \+ var\(--_icon-padding\)\)/,
  );
  assert.match(icon, /--_icon-active-start:\s*4/);
  assert.match(icon, /--_icon-active-band:\s*10/);
  assert.match(icon, /--_icon-fill:/);
  assert.match(
    icon,
    /color:\s*color-mix\(\s*in oklab,\s*var\(--md-sys-color-on-primary\) var\(--_icon-fill\),\s*var\(--_stop\)\s*\)/s,
  );

  const supports = blockOf(css, "@supports (width: 1cqw) {");
  assert.match(supports, /\.m3-slider__icon--inset\s*\{/);
  assert.match(
    supports,
    /--_icon-fill-end:\s*calc\([\s\S]*?100cqw[\s\S]*?--_padding[\s\S]*?--_handle-w[\s\S]*?\)/,
  );
  assert.match(supports, /color:\s*transparent/);
  assert.match(
    supports,
    /background-image:\s*linear-gradient\(\s*to right,\s*var\(--md-sys-color-on-primary\) var\(--_icon-fill-end\),\s*var\(--_stop\) var\(--_icon-fill-end\)\s*\)/s,
  );
  assert.match(supports, /background-clip:\s*text/);
  assert.match(
    supports,
    /\.m3-slider__icon--inset:dir\(rtl\)\s*\{[^}]*background-image:\s*linear-gradient\(\s*to left/s,
  );

  assert.match(
    css,
    /\.m3-slider--centered \.m3-slider__icon--inset,\s*\.m3-slider--range \.m3-slider__icon--inset\s*\{[^}]*display:\s*none/,
  );
});

test("sliders M3: la cabecera etiqueta/valor envuelve en anchos estrechos", () => {
  const head = blockOf(css, ".m3-slider__head {");
  assert.match(head, /flex-wrap:\s*wrap/);
  assert.match(head, /row-gap:\s*var\(--space-1\)/);
  assert.match(
    css,
    /\.m3-slider__value\s*\{[^}]*margin-inline-start:\s*auto[^}]*text-align:\s*end/s,
  );
});

test("sliders M3: forced-colors devuelve el control nativo y apaga capas e icono", () => {
  const forced = blockOf(css, "@media (forced-colors: active) {");
  assert.match(forced, /\.m3-slider \.m3-slider__state,/);
  assert.match(forced, /\.m3-slider \.m3-slider__icon,/);
  assert.match(forced, /display:\s*none/);
  assert.match(forced, /appearance:\s*auto/);
});

/* --- Marcas y rango ------------------------------------------------------ */

test("sliders M3: marcas configurables con --m3-slider-stops y hueco exacto del asa", () => {
  assert.match(
    css,
    /@property --m3-slider-stops\s*\{[^}]*syntax:\s*"<integer>"[^}]*inherits:\s*true[^}]*initial-value:\s*11/,
  );
  assert.doesNotMatch(blockOf(css, ".m3-slider {"), /--m3-slider-stops\s*:/);

  const ticks = blockOf(css, ".m3-slider__ticks {");
  assert.match(
    ticks,
    /--_stops-intervals:\s*max\(1,\s*var\(--m3-slider-stops,\s*11\)\s*-\s*1\)/,
  );
  assert.match(
    ticks,
    /--_hole-half:\s*calc\(var\(--_handle-w\)\s*\/\s*2\s*\+/,
  );
  assert.match(
    ticks,
    /--_hole-a-start:\s*calc\(var\(--_center, 100%\)\s*-\s*var\(--_hole-half\)\)/,
  );

  const ticksPseudo = blockOf(css, ".m3-slider__ticks::before");
  assert.match(
    ticksPseudo,
    /background-size:\s*calc\(\(100% - 48px\)\s*\/\s*var\(--_stops-intervals\)\)\s*4px/,
  );
  assert.doesNotMatch(ticksPseudo, /--_center, 100%\) - var\(--_gap\)/);

  const rangeTicks = blockOf(css, ".m3-slider--range .m3-slider__ticks {");
  assert.match(
    rangeTicks,
    /--_hole-a-start:\s*calc\(var\(--_start-center\)\s*-\s*var\(--_hole-half\)\)/,
  );
  assert.match(
    rangeTicks,
    /--_hole-a-end:\s*calc\(var\(--_start-center\)\s*\+\s*var\(--_hole-half\)\)/,
  );
  assert.match(
    rangeTicks,
    /--_hole-b-start:\s*calc\(var\(--_end-center\)\s*-\s*var\(--_hole-half\)\)/,
  );
  assert.match(
    rangeTicks,
    /--_hole-b-end:\s*calc\(var\(--_end-center\)\s*\+\s*var\(--_hole-half\)\)/,
  );
});

test("sliders M3: el rango reduce solo el hueco del asa pulsada", () => {
  const track = blockOf(css, ".m3-slider__track {");
  assert.match(
    track,
    /--_gap-start:\s*calc\(var\(--_gap\)\s*\+\s*var\(--_handle-w\)\s*\/\s*2\)/,
  );
  assert.match(
    track,
    /--_gap-end:\s*calc\(var\(--_gap\)\s*\+\s*var\(--_handle-w\)\s*\/\s*2\)/,
  );
  assert.match(
    track,
    /--_in-a-end:\s*clamp\(0px,\s*calc\(var\(--_start\)\s*-\s*var\(--_gap-start\)\),\s*100%\)/,
  );
  assert.match(
    track,
    /--_fill-b:\s*clamp\(0px,\s*calc\(var\(--_end\)\s*-\s*var\(--_gap-end\)\),\s*100%\)/,
  );

  const startPressed = blockOf(
    css,
    ".m3-slider--range:has(.m3-slider__input--start:not(:disabled):active) .m3-slider__track {",
  );
  assert.match(
    startPressed,
    /--_gap-start:\s*calc\(var\(--_gap\)\s*\+\s*var\(--_handle-w-pressed\)\s*\/\s*2\)/,
  );
  const endPressed = blockOf(
    css,
    ".m3-slider--range:has(.m3-slider__input--end:not(:disabled):active) .m3-slider__track {",
  );
  assert.match(
    endPressed,
    /--_gap-end:\s*calc\(var\(--_gap\)\s*\+\s*var\(--_handle-w-pressed\)\s*\/\s*2\)/,
  );
  const startDragging = blockOf(
    css,
    ".m3-slider--range:has(.m3-slider__input--start.m3-slider__input--dragging:not(:disabled)) .m3-slider__track {",
  );
  assert.match(
    startDragging,
    /--_gap-start:\s*calc\(var\(--_gap\)\s*\+\s*var\(--_handle-w-pressed\)\s*\/\s*2\)/,
  );
  const endDragging = blockOf(
    css,
    ".m3-slider--range:has(.m3-slider__input--end.m3-slider__input--dragging:not(:disabled)) .m3-slider__track {",
  );
  assert.match(
    endDragging,
    /--_gap-end:\s*calc\(var\(--_gap\)\s*\+\s*var\(--_handle-w-pressed\)\s*\/\s*2\)/,
  );
  const rangeRail = blockOf(css, ".m3-slider__range .m3-slider__rail {");
  assert.match(rangeRail, /pointer-events:\s*none/);
});

/* --- Behavior opt-in ----------------------------------------------------- */

test("sliders M3: helpers puros del behavior", () => {
  assert.equal(percentOf({ min: "0", max: "100", value: "35" }), 35);
  assert.equal(percentOf({ min: "-100", max: "100", value: "-60" }), 20);
  assert.equal(percentOf({ min: "0", max: "0", value: "0" }), 0);

  assert.equal(displayValue({ value: "60", dataset: { signed: "true" } }), "+60");
  assert.equal(displayValue({ value: "-60", dataset: { signed: "true" } }), "-60");
  assert.equal(displayValue({ value: "0", dataset: { signed: "true" } }), "0");
  assert.equal(
    spokenValue({ value: "60", dataset: { signed: "true", unit: "%" } }),
    "+60 %",
  );
  assert.equal(spokenValue({ value: "35", dataset: { unit: "%" } }), "35 %");
  assert.equal(spokenValue({ value: "35" }), "35");

  assert.deepEqual(
    clampRange({ start: 90, end: 70, min: 0, max: 100, step: 1, changed: "start" }),
    { start: 69, end: 70 },
  );
  assert.deepEqual(
    clampRange({ start: 30, end: 5, min: 0, max: 100, step: 1, changed: "end" }),
    { start: 30, end: 31 },
  );
  assert.deepEqual(
    clampRange({ start: 120, end: 80, min: 0, max: 100, step: 5, changed: "start" }),
    { start: 75, end: 80 },
  );
  assert.deepEqual(
    clampRange({ start: 10, end: 20, min: 0, max: 100, step: 1, changed: "start" }),
    { start: 10, end: 20 },
  );

  assert.equal(bigStep({ min: "0", max: "100", step: "1" }), 10);
  assert.equal(bigStep({ min: "0", max: "100", step: "10" }), 10);
  assert.equal(bigStep({ min: "0", max: "100", step: "5" }), 10);
  assert.equal(bigStep({ min: "-100", max: "100", step: "10" }), 20);

  const rect = { left: 100, width: 264 };
  assert.equal(
    valueFromTrackPoint(102, rect, { min: 0, max: 100, step: 1 }),
    0,
  );
  assert.equal(
    valueFromTrackPoint(362, rect, { min: 0, max: 100, step: 1 }),
    100,
  );
  assert.equal(
    valueFromTrackPoint(232, rect, { min: 0, max: 100, step: 1 }),
    50,
  );
  assert.equal(
    valueFromTrackPoint(232, rect, { min: 0, max: 100, step: 1, rtl: true }),
    50,
  );
  assert.equal(
    valueFromTrackPoint(102, rect, { min: 0, max: 100, step: 1, rtl: true }),
    100,
  );
  assert.equal(
    valueFromTrackPoint(360, rect, { min: 0, max: 100, step: 10 }),
    100,
  );

  assert.deepEqual(stepSpec({ step: "any" }), { continuous: true, step: 0 });
  assert.deepEqual(stepSpec({ step: "5" }), { continuous: false, step: 5 });
  assert.deepEqual(stepSpec({ step: "" }), { continuous: false, step: 1 });
  assert.deepEqual(stepSpec({}), { continuous: false, step: 1 });
});

test("sliders M3: step any conserva precisión continua en helpers", () => {
  assert.equal(bigStep({ min: "0", max: "1", step: "any" }), 0.1);
  assert.equal(bigStep({ min: "0", max: "100", step: "any" }), 10);

  // crossing permitido hasta tocarse, sin separación artificial de 1
  assert.deepEqual(
    clampRange({
      start: 0.8,
      end: 0.7,
      min: 0,
      max: 1,
      step: "any",
      changed: "start",
    }),
    { start: 0.7, end: 0.7 },
  );
  assert.deepEqual(
    clampRange({
      start: 0.7,
      end: 0.6,
      min: 0,
      max: 1,
      step: "any",
      changed: "end",
    }),
    { start: 0.7, end: 0.7 },
  );
  assert.deepEqual(
    clampRange({
      start: 0.5001,
      end: 0.5002,
      min: 0,
      max: 1,
      step: "any",
      changed: "start",
    }),
    { start: 0.5001, end: 0.5002 },
  );

  const rect = { left: 100, width: 264 };
  const fractional = valueFromTrackPoint(102 + 260 / 3, rect, {
    min: 0,
    max: 100,
    step: "any",
  });
  assert.ok(Math.abs(fractional - 100 / 3) < 1e-9, `valor=${fractional}`);
  assert.notEqual(fractional, Math.round(fractional));
  assert.equal(
    valueFromTrackPoint(-100, rect, { min: 0, max: 100, step: "any" }),
    0,
  );
  assert.equal(
    valueFromTrackPoint(9999, rect, { min: 0, max: 100, step: "any" }),
    100,
  );
});

test("sliders M3: behavior exporta API documentada y no exige DOM al importar", () => {
  assert.equal(typeof initSlider, "function");
  assert.equal(typeof initAllSliders, "function");
  assert.match(behavior, /^\/\*\*/);
  assert.match(dts, /export interface SliderController/);
  assert.match(dts, /export function initSlider\(/);
  assert.match(dts, /export function initAllSliders\(/);
  assert.match(dts, /export function valueFromTrackPoint\(/);
  assert.match(dts, /export function clampRange\(/);
  assert.match(dts, /export function bigStep\(/);
  assert.match(dts, /export function percentOf\(/);
  assert.match(dts, /export function displayValue\(/);
  assert.match(dts, /export function spokenValue\(/);
  assert.match(dts, /export function stepSpec\(/);
  assert.match(dts, /export interface SliderStepInput/);
  assert.match(dts, /stepSpec\(input: SliderStepInput\)/);
  assert.match(dts, /bigStep\(input: SliderStepInput\)/);
  assert.match(dts, /step\?:\s*number \| "any"/);
  assert.match(dts, /m3-slider__input--dragging/);
});

test("sliders M3: la preview carga el behavior opt-in y demuestra las mejoras", () => {
  assert.match(preview, /behaviors\/slider\.js/);
  assert.match(preview, /initAllSliders/);
  assert.doesNotMatch(preview, /const syncRange\s*=/);
  assert.match(preview, /pista 40 · radio 12/);
  assert.match(preview, /pista 96 · radio 28/);
  assert.match(preview, /--m3-slider-stops:\s*5/);
  assert.match(preview, /step="25"/);
  assert.match(preview, /Space \+ flechas/);
});

/* --- Navegador real (opt-in si Chromium está instalado) ------------------ */

test(
  "sliders M3: behavior sincroniza, evita cruce, responde a puntero y teclado",
  { skip: !hasChromium() },
  async () => {
    const browser = await chromium.launch();
    try {
      const page = await browser.newPage();
      const rootDir = fileURLToPath(new URL("../", import.meta.url));
      const types = {
        ".html": "text/html",
        ".js": "text/javascript",
        ".mjs": "text/javascript",
        ".css": "text/css",
        ".woff2": "font/woff2",
        ".svg": "image/svg+xml",
      };
      await page.route("http://slider.test/**", async (route) => {
        const url = new URL(route.request().url());
        const pathname =
          url.pathname === "/" ? "/preview/slider.html" : url.pathname;
        const file = fileURLToPath(new URL(`.${pathname}`, `file://${rootDir}`));
        try {
          const extension = pathname.slice(pathname.lastIndexOf("."));
          await route.fulfill({
            body: readFileSync(file),
            contentType: types[extension] || "application/octet-stream",
          });
        } catch {
          await route.fulfill({ status: 404, body: "" });
        }
      });

      await page.goto("http://slider.test/preview/slider.html", {
        waitUntil: "load",
      });
      await page.waitForFunction(
        () =>
          document
            .querySelector("#pv-volumen")
            ?.closest(".m3-slider")
            ?.style.getPropertyValue("--m3-slider-value") === "35",
      );

      const simple = await page.evaluate(() => {
        const input = document.querySelector("#pv-volumen");
        const slider = input.closest(".m3-slider");
        const snapshot = () => ({
          value: input.value,
          percent: slider.style.getPropertyValue("--m3-slider-value"),
          output: slider.querySelector(".m3-slider__value").textContent,
          bubble: slider.querySelector(".m3-slider__bubble").textContent,
          valuetext: input.getAttribute("aria-valuetext"),
        });
        const before = snapshot();
        input.value = "80";
        input.dispatchEvent(new Event("input", { bubbles: true }));
        return { before, after: snapshot() };
      });
      assert.deepEqual(simple.before, {
        value: "35",
        percent: "35",
        output: "35 %",
        bubble: "35",
        valuetext: "35 %",
      });
      assert.deepEqual(simple.after, {
        value: "80",
        percent: "80",
        output: "80 %",
        bubble: "80",
        valuetext: "80 %",
      });

      const range = await page.evaluate(() => {
        const root = document.querySelector(
          '.m3-slider--range:not([aria-disabled="true"])',
        );
        const start = root.querySelector(".m3-slider__input--start");
        const end = root.querySelector(".m3-slider__input--end");
        const output = root.querySelector("[data-range-output]");
        const snapshot = () => ({
          start: start.value,
          end: end.value,
          startVar: root.style.getPropertyValue("--m3-slider-start"),
          endVar: root.style.getPropertyValue("--m3-slider-end"),
          output: output.textContent,
        });
        const before = snapshot();
        start.value = "90";
        start.dispatchEvent(new Event("input", { bubbles: true }));
        const startCrossed = snapshot();
        start.value = "30";
        start.dispatchEvent(new Event("input", { bubbles: true }));
        end.value = "10";
        end.dispatchEvent(new Event("input", { bubbles: true }));
        const endCrossed = snapshot();
        end.value = "80";
        end.dispatchEvent(new Event("input", { bubbles: true }));
        return { before, startCrossed, endCrossed, after: snapshot() };
      });
      assert.deepEqual(range.before, {
        start: "30",
        end: "70",
        startVar: "30",
        endVar: "70",
        output: "30 % – 70 %",
      });
      assert.equal(range.startCrossed.start, "69");
      assert.equal(range.startCrossed.end, "70");
      assert.equal(range.startCrossed.startVar, "69");
      assert.equal(range.endCrossed.end, "31");
      assert.equal(range.endCrossed.output, "30 % – 31 %");
      assert.equal(range.after.end, "80");
      assert.equal(range.after.output, "30 % – 80 %");

      const afterKey = await page.evaluate(() => {
        const input = document.querySelector("#pv-volumen");
        input.value = "35";
        input.dispatchEvent(new Event("input", { bubbles: true }));
        window.__sliderEvents = { input: 0, change: 0 };
        input.addEventListener("input", () => {
          window.__sliderEvents.input += 1;
        });
        input.addEventListener("change", () => {
          window.__sliderEvents.change += 1;
        });
        input.focus();
        return input.value;
      });
      assert.equal(afterKey, "35");
      await page.keyboard.down("Space");
      await page.keyboard.press("ArrowRight");
      await page.keyboard.up("Space");
      const keyState = await page.evaluate(() => {
        const input = document.querySelector("#pv-volumen");
        const slider = input.closest(".m3-slider");
        return {
          value: input.value,
          percent: slider.style.getPropertyValue("--m3-slider-value"),
          events: window.__sliderEvents,
        };
      });
      assert.equal(keyState.value, "45");
      assert.equal(keyState.percent, "45");
      assert.deepEqual(keyState.events, { input: 1, change: 1 });

      // En el tope del rango, Space + flecha no emite input/change si el valor
      // acotado no puede moverse.
      const boundaryState = await page.evaluate(() => {
        const root = document.querySelector(
          '.m3-slider--range:not([aria-disabled="true"])',
        );
        const start = root.querySelector(".m3-slider__input--start");
        const end = root.querySelector(".m3-slider__input--end");
        start.value = "69";
        end.value = "70";
        start.dispatchEvent(new Event("input", { bubbles: true }));
        window.__boundaryEvents = { input: 0, change: 0 };
        start.addEventListener("input", () => (window.__boundaryEvents.input += 1));
        start.addEventListener("change", () => (window.__boundaryEvents.change += 1));
        start.focus();
        return { value: start.value };
      });
      await page.keyboard.down("Space");
      await page.keyboard.press("ArrowRight");
      await page.keyboard.up("Space");
      const boundaryAfter = await page.evaluate(() => ({
        start: document.querySelector(
          '.m3-slider--range:not([aria-disabled="true"]) .m3-slider__input--start',
        ).value,
        events: { ...window.__boundaryEvents },
      }));
      assert.equal(boundaryState.value, "69");
      assert.equal(boundaryAfter.start, "69");
      assert.deepEqual(boundaryAfter.events, { input: 0, change: 0 });

      // Pulsar/arrastrar la pista del rango: el asa se marca en arrastre, se
      // estrecha, muestra capa/indicador y oculta el anillo de foco.
      await page.evaluate(() => {
        window.__rangeChanges = { start: 0, end: 0 };
        const root = document.querySelector(
          '.m3-slider--range:not([aria-disabled="true"])',
        );
        const start = root.querySelector(".m3-slider__input--start");
        const end = root.querySelector(".m3-slider__input--end");
        start.value = "30";
        end.value = "80";
        start.dispatchEvent(new Event("input", { bubbles: true }));
        start.addEventListener("change", () => (window.__rangeChanges.start += 1));
        end.addEventListener("change", () => (window.__rangeChanges.end += 1));
      });
      const track = page
        .locator(
          '.m3-slider--range:not([aria-disabled="true"]) .m3-slider__track',
        )
        .first();
      const box = await (async () => {
        await track.scrollIntoViewIfNeeded();
        return track.boundingBox();
      })();
      assert.ok(box && box.width > 0);
      await page.mouse.move(box.x + box.width * 0.05, box.y + box.height / 2);
      await page.mouse.down();
      const dragged = await page.evaluate(() => {
        const root = document.querySelector(
          '.m3-slider--range:not([aria-disabled="true"])',
        );
        const input = root.querySelector(".m3-slider__input--start");
        const rail = input.closest(".m3-slider__rail");
        const state = rail.querySelector(".m3-slider__state");
        const bubble = rail.querySelector(".m3-slider__bubble");
        const trackStyle = getComputedStyle(
          root.querySelector(".m3-slider__track"),
        );
        return {
          dragging: input.classList.contains("m3-slider__input--dragging"),
          scale: getComputedStyle(input).getPropertyValue("--_handle-scale").trim(),
          gapStart: trackStyle.getPropertyValue("--_gap-start").trim(),
          gapEnd: trackStyle.getPropertyValue("--_gap-end").trim(),
          stateOpacity: getComputedStyle(state).opacity,
          bubbleOpacity: getComputedStyle(bubble).opacity,
          ringOpacity: getComputedStyle(rail, "::after").opacity,
          focused: document.activeElement === input,
        };
      });
      await page.waitForTimeout(220);
      const draggedSettled = await page.evaluate(() => {
        const root = document.querySelector(
          '.m3-slider--range:not([aria-disabled="true"])',
        );
        const input = root.querySelector(".m3-slider__input--start");
        const rail = input.closest(".m3-slider__rail");
        return {
          stateOpacity: getComputedStyle(
            rail.querySelector(".m3-slider__state"),
          ).opacity,
          bubbleOpacity: getComputedStyle(
            rail.querySelector(".m3-slider__bubble"),
          ).opacity,
          ringOpacity: getComputedStyle(rail, "::after").opacity,
          stateAnimation: getComputedStyle(
            rail.querySelector(".m3-slider__state"),
          ).animationName,
        };
      });
      await page.mouse.up();
      const afterDrag = await page.evaluate(() => {
        const root = document.querySelector(
          '.m3-slider--range:not([aria-disabled="true"])',
        );
        const input = root.querySelector(".m3-slider__input--start");
        return {
          dragging: input.classList.contains("m3-slider__input--dragging"),
          scale: getComputedStyle(input).getPropertyValue("--_handle-scale").trim(),
          start: Number(input.value),
          end: Number(root.querySelector(".m3-slider__input--end").value),
          changes: { ...window.__rangeChanges },
        };
      });
      assert.equal(dragged.dragging, true);
      assert.equal(dragged.scale, "0.5");
      assert.match(dragged.gapStart, /2px\s*\/\s*2/);
      assert.match(dragged.gapEnd, /4px\s*\/\s*2/);
      assert.equal(dragged.focused, true);
      assert.equal(draggedSettled.stateOpacity, "0.16");
      assert.equal(draggedSettled.bubbleOpacity, "1");
      assert.equal(draggedSettled.ringOpacity, "0");
      assert.equal(draggedSettled.stateAnimation, "m3-slider-ripple");
      assert.equal(afterDrag.dragging, false);
      assert.equal(afterDrag.scale, "1");
      assert.ok(afterDrag.start <= 10, `start=${afterDrag.start}`);
      assert.equal(afterDrag.end, 80);
      assert.deepEqual(afterDrag.changes, { start: 1, end: 0 });

      // Un clic en la pista también emite un único `change` al soltar.
      await page.mouse.click(
        box.x + box.width * 0.25,
        box.y + box.height / 2,
      );
      const afterTrackClick = await page.evaluate(() => {
        const root = document.querySelector(
          '.m3-slider--range:not([aria-disabled="true"])',
        );
        return {
          start: Number(
            root.querySelector(".m3-slider__input--start").value,
          ),
          changes: { ...window.__rangeChanges },
        };
      });
      assert.ok(
        afterTrackClick.start > afterDrag.start,
        `clic en pista no movió el asa: ${afterDrag.start} → ${afterTrackClick.start}`,
      );
      assert.deepEqual(afterTrackClick.changes, { start: 2, end: 0 });
      // Vuelve a la sección del icono para las comprobaciones siguientes.
      await page.evaluate(() => window.scrollTo(0, 0));

      // Icono insertado: el relleno tiñe el glifo sobre pista activa/inactiva.
      const roleColors = await page.evaluate(() => {
        const rgb = (name) => {
          const canvas = document.createElement("canvas");
          canvas.width = 1;
          canvas.height = 1;
          const context = canvas.getContext("2d");
          const span = document.createElement("span");
          span.style.color = `var(${name})`;
          document.body.append(span);
          context.fillStyle = getComputedStyle(span).color;
          span.remove();
          context.fillRect(0, 0, 1, 1);
          return [...context.getImageData(0, 0, 1, 1).data].slice(0, 3);
        };
        return {
          stop: rgb("--md-sys-color-on-secondary-container"),
          active: rgb("--md-sys-color-on-primary"),
        };
      });
      const countColor = (png, rgb, tolerance = 3) => {
        let count = 0;
        for (let y = 0; y < png.height; y += 1) {
          for (let x = 0; x < png.width; x += 1) {
            const [r, g, b] = png.at(x, y);
            if (
              Math.abs(r - rgb[0]) <= tolerance &&
              Math.abs(g - rgb[1]) <= tolerance &&
              Math.abs(b - rgb[2]) <= tolerance
            ) {
              count += 1;
            }
          }
        }
        return count;
      };
      const icons = page.locator(".m3-slider__icon--inset");
      const zeroPixels = countColor(
        decodePng(await icons.first().screenshot()),
        roleColors.stop,
      );
      assert.ok(zeroPixels > 20, `icono inactivo: ${zeroPixels} px`);
      const activePixels = countColor(
        decodePng(await icons.last().screenshot()),
        roleColors.active,
      );
      assert.ok(activePixels > 20, `icono activo: ${activePixels} px`);

      // Idempotencia de initSlider/initAllSliders y destroy sin sync posterior.
      const lifecycle = await page.evaluate(async () => {
        const host = document.createElement("div");
        host.style.cssText =
          "position:fixed;left:0;top:0;background:var(--md-sys-color-surface);z-index:99999;padding:16px;";
        host.innerHTML = `<div class="m3-slider" style="width:320px;--m3-slider-value:20">
          <div class="m3-slider__head">
            <label class="m3-slider__label" for="life-id">Vida</label>
            <output class="m3-slider__value" for="life-id" aria-hidden="true">20</output>
          </div>
          <div class="m3-slider__rail">
            <input class="m3-slider__input" id="life-id" type="range" min="0" max="100" value="20" aria-label="Vida">
            <span class="m3-slider__state" aria-hidden="true"></span>
            <span class="m3-slider__ticks" aria-hidden="true"></span>
            <span class="m3-slider__bubble" aria-hidden="true">20</span>
          </div>
        </div>`;
        document.body.append(host);
        const { initSlider, initAllSliders } = await import(
          "/src/behaviors/slider.js"
        );
        const root = host.querySelector(".m3-slider");
        const first = initSlider(root);
        const second = initSlider(root);
        const all = initAllSliders(host);
        const input = root.querySelector(".m3-slider__input");
        input.value = "40";
        input.dispatchEvent(new Event("input", { bubbles: true }));
        const snapshot = () => ({
          percent: root.style.getPropertyValue("--m3-slider-value"),
          output: root.querySelector(".m3-slider__value").textContent,
          bubble: root.querySelector(".m3-slider__bubble").textContent,
        });
        const synced = snapshot();
        first.destroy();
        input.value = "70";
        input.dispatchEvent(new Event("input", { bubbles: true }));
        const afterDestroy = snapshot();
        host.remove();
        return {
          same: first === second,
          allSame: all.length === 1 && all[0] === first,
          synced,
          afterDestroy,
        };
      });
      assert.deepEqual(lifecycle, {
        same: true,
        allSame: true,
        synced: { percent: "40", output: "40", bubble: "40" },
        afterDestroy: { percent: "40", output: "40", bubble: "40" },
      });

      // --m3-slider-stops heredado de un ancestro (sin declaración local).
      const inheritedStops = await page.evaluate(() => {
        const host = document.createElement("div");
        host.style.cssText =
          "position:fixed;left:0;top:0;background:var(--md-sys-color-surface);z-index:99999;padding:16px;";
        host.style.setProperty("--m3-slider-stops", "5");
        host.innerHTML = `<div class="m3-slider" style="width:400px;--m3-slider-value:50">
          <div class="m3-slider__rail">
            <input class="m3-slider__input" type="range" min="0" max="100" value="50" aria-label="Heredado">
            <span class="m3-slider__state" aria-hidden="true"></span>
            <span class="m3-slider__ticks" aria-hidden="true"></span>
            <span class="m3-slider__bubble" aria-hidden="true">50</span>
          </div>
        </div>`;
        document.body.append(host);
        const ticks = host.querySelector(".m3-slider__ticks");
        const inheritedValue = getComputedStyle(ticks)
          .getPropertyValue("--m3-slider-stops")
          .trim();
        const backgroundSize = getComputedStyle(ticks, "::before").backgroundSize;

        const plain = document.createElement("div");
        plain.innerHTML = `<div class="m3-slider" style="width:400px">
          <div class="m3-slider__rail">
            <input class="m3-slider__input" type="range" min="0" max="100" value="50" aria-label="Normal">
            <span class="m3-slider__state" aria-hidden="true"></span>
            <span class="m3-slider__ticks" aria-hidden="true"></span>
          </div>
        </div>`;
        document.body.append(plain);
        const defaultValue = getComputedStyle(
          plain.querySelector(".m3-slider__ticks"),
        )
          .getPropertyValue("--m3-slider-stops")
          .trim();
        host.remove();
        plain.remove();
        return { inheritedValue, defaultValue, backgroundSize };
      });
      assert.equal(inheritedStops.inheritedValue, "5");
      assert.equal(inheritedStops.defaultValue, "11");
      assert.equal(inheritedStops.backgroundSize, "calc(25% - 12px) 4px");

      // step="any" en rango: clic en pista sin redondear a entero y cruce
      // permitido hasta tocarse.
      await page.evaluate(async () => {
        const host = document.createElement("div");
        host.style.cssText =
          "position:fixed;left:0;top:0;background:var(--md-sys-color-surface);z-index:99999;padding:20px;";
        host.innerHTML = `<div class="m3-slider m3-slider--range" id="any-range" style="width:400px;--m3-slider-start:25;--m3-slider-end:50">
          <div class="m3-slider__range">
            <div class="m3-slider__track" aria-hidden="true"></div>
            <div class="m3-slider__rail m3-slider__rail--start">
              <input class="m3-slider__input m3-slider__input--start" type="range" min="0" max="1" step="any" value="0.25" aria-label="Mínimo continuo">
              <span class="m3-slider__state" aria-hidden="true"></span>
              <span class="m3-slider__bubble" aria-hidden="true">0.25</span>
            </div>
            <div class="m3-slider__rail m3-slider__rail--end">
              <input class="m3-slider__input m3-slider__input--end" type="range" min="0" max="1" step="any" value="0.5" aria-label="Máximo continuo">
              <span class="m3-slider__state" aria-hidden="true"></span>
              <span class="m3-slider__bubble" aria-hidden="true">0.5</span>
            </div>
          </div>
        </div>`;
        document.body.append(host);
        const { initSlider } = await import("/src/behaviors/slider.js");
        const root = host.querySelector("#any-range");
        window.__anyController = initSlider(root);
      });
      const anyTrack = page.locator("#any-range .m3-slider__track");
      await anyTrack.scrollIntoViewIfNeeded();
      const anyBox = await anyTrack.boundingBox();
      assert.ok(anyBox && anyBox.width > 0);
      await page.mouse.click(
        anyBox.x + anyBox.width * 0.37,
        anyBox.y + anyBox.height / 2,
      );
      const anyResult = await page.evaluate(() => {
        const root = document.querySelector("#any-range");
        const start = root.querySelector(".m3-slider__input--start");
        const end = root.querySelector(".m3-slider__input--end");
        const afterClick = Number(start.value);
        start.value = "0.95";
        start.dispatchEvent(new Event("input", { bubbles: true }));
        const clamped = { start: Number(start.value), end: Number(end.value) };
        window.__anyController.destroy();
        root.parentElement.remove();
        return { afterClick, clamped };
      });
      assert.ok(
        anyResult.afterClick > 0.3 &&
          anyResult.afterClick < 0.45 &&
          !Number.isInteger(anyResult.afterClick),
        `start=${anyResult.afterClick}`,
      );
      assert.deepEqual(anyResult.clamped, { start: 0.5, end: 0.5 });

      // La etiqueta no mueve el rango y un fieldset disabled bloquea la pista.
      const pointerChecks = await page.evaluate(async () => {
        const { initSlider } = await import(
          "/src/behaviors/slider.js?m3dom=label"
        );
        const host = document.createElement("div");
        host.style.cssText =
          "position:fixed;inset-block-start:0;inset-inline-start:0;z-index:9999;background:var(--md-sys-color-surface);padding:16px";
        const makeRange = () => {
          const root = document.createElement("div");
          root.className = "m3-slider m3-slider--range";
          root.style.inlineSize = "320px";
          root.style.margin = "16px";
          root.innerHTML = `<div class="m3-slider__head"><span class="m3-slider__label">Rango</span></div>
            <div class="m3-slider__range">
              <div class="m3-slider__track"></div>
              <span class="m3-slider__ticks" aria-hidden="true"></span>
              <div class="m3-slider__rail m3-slider__rail--start">
                <input class="m3-slider__input m3-slider__input--start" type="range" min="0" max="100" step="1" value="30" aria-label="Mínimo">
                <span class="m3-slider__state" aria-hidden="true"></span>
                <span class="m3-slider__bubble" aria-hidden="true">30</span>
              </div>
              <div class="m3-slider__rail m3-slider__rail--end">
                <input class="m3-slider__input m3-slider__input--end" type="range" min="0" max="100" step="1" value="70" aria-label="Máximo">
                <span class="m3-slider__state" aria-hidden="true"></span>
                <span class="m3-slider__bubble" aria-hidden="true">70</span>
              </div>
            </div>`;
          return root;
        };
        const fire = (root, target, pointerId) => {
          const track = root.querySelector(".m3-slider__track");
          const rect = track.getBoundingClientRect();
          const init = {
            bubbles: true,
            cancelable: true,
            pointerType: "mouse",
            button: 0,
            pointerId,
            clientX: rect.left + rect.width * 0.1,
            clientY: rect.top + rect.height / 2,
          };
          target.dispatchEvent(new PointerEvent("pointerdown", init));
          target.dispatchEvent(new PointerEvent("pointerup", init));
        };

        document.body.append(host);
        const root = makeRange();
        host.append(root);
        const controller = initSlider(root);
        const start = root.querySelector(".m3-slider__input--start");
        const end = root.querySelector(".m3-slider__input--end");
        let labelChanges = 0;
        start.addEventListener("change", () => (labelChanges += 1));
        fire(root, root.querySelector(".m3-slider__label"), 11);
        const label = {
          start: start.value,
          end: end.value,
          changes: labelChanges,
        };
        controller.destroy();

        const fs = document.createElement("fieldset");
        fs.disabled = true;
        const root2 = makeRange();
        fs.append(root2);
        host.append(fs);
        const controller2 = initSlider(root2);
        const start2 = root2.querySelector(".m3-slider__input--start");
        const end2 = root2.querySelector(".m3-slider__input--end");
        let fsChanges = 0;
        start2.addEventListener("change", () => (fsChanges += 1));
        start2.addEventListener("input", () => (fsChanges += 1));
        fire(root2, root2.querySelector(".m3-slider__track"), 12);
        const fieldset = {
          start: start2.value,
          end: end2.value,
          changes: fsChanges,
        };
        controller2.destroy();
        host.remove();
        return { label, fieldset };
      });
      assert.deepEqual(pointerChecks, {
        label: { start: "30", end: "70", changes: 0 },
        fieldset: { start: "30", end: "70", changes: 0 },
      });

      // La burbuja crece con el texto al 200 % (sin desbordar la píldora).
      const bubble200 = await page.evaluate(() => {
        document.documentElement.style.fontSize = "32px";
        const input = document.querySelector("#pv-volumen");
        const slider = input.closest(".m3-slider");
        input.value = "100";
        input.dispatchEvent(new Event("input", { bubbles: true }));
        const bubble = slider.querySelector(".m3-slider__bubble");
        const style = getComputedStyle(bubble);
        const rect = bubble.getBoundingClientRect();
        const result = {
          text: bubble.textContent,
          fontSize: parseFloat(style.fontSize),
          clientWidth: bubble.clientWidth,
          clientHeight: bubble.clientHeight,
          scrollWidth: bubble.scrollWidth,
          width: rect.width,
          height: rect.height,
        };
        document.documentElement.style.fontSize = "";
        return result;
      });
      assert.equal(bubble200.text, "100");
      assert.ok(bubble200.fontSize >= 28, `font-size=${bubble200.fontSize}`);
      assert.ok(bubble200.clientWidth >= 48, `ancho=${bubble200.clientWidth}`);
      assert.ok(bubble200.clientHeight >= 44, `alto=${bubble200.clientHeight}`);
      assert.ok(
        bubble200.scrollWidth <= bubble200.clientWidth + 1,
        `texto desborda la píldora: ${bubble200.scrollWidth} > ${bubble200.clientWidth}`,
      );
    } finally {
      await browser.close();
    }
  },
);
