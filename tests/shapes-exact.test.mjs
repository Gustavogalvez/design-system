import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import test from "node:test";
import { MaterialShapes } from "material-shapes-ts";
import { LOADING_SHAPES, TARGETS, silhouette } from "../scripts/generate-shapes.mjs";

const CSS = readFileSync("src/shapes-exact.css", "utf8");
const LOADING = readFileSync("src/components/loading-indicator.css", "utf8");
const PREVIEW = readFileSync("preview/shapes.html", "utf8");

test("la biblioteca exacta está sincronizada con el generador", () => {
  execFileSync("node", ["scripts/generate-shapes.mjs", "--check"], {
    stdio: "pipe",
  });
});

test("publica las 35 MaterialShapes con sus rutas", () => {
  const classes = [...CSS.matchAll(/\.m3-shape-exact--([a-z0-9-]+)/g)].map(
    (match) => match[1],
  );
  assert.equal(classes.length, 35);
  assert.equal(new Set(classes).size, 35);
  assert.ok(classes.includes("cookie-9-sided"));
  assert.ok(classes.includes("soft-burst"));
  assert.match(CSS, /Apache-2\.0/);
  assert.match(CSS, /data:image\/svg\+xml/);
  // La máscara es SVG: `path()` en CSS no escala con el elemento.
  assert.doesNotMatch(CSS.replace(/\/\*[\s\S]*?\*\//g, ""), /clip-path/);
});

test("conserva la atribución Apache-2.0", () => {
  const notice = readFileSync("NOTICE", "utf8");
  assert.match(notice, /Apache License/);
  assert.match(notice, /Android Open Source Project/);
  assert.match(notice, /Ruan Spies/);
  const apache = readFileSync("LICENSE-APACHE", "utf8");
  assert.match(apache, /Apache License/);
  assert.match(apache, /Version 2\.0/);
  assert.match(CSS, /Copyright 2024 The Android Open Source Project/);
  assert.match(CSS, /Ruan Spies/);
});

test("la galería muestra las 35 formas", () => {
  const cells = [...PREVIEW.matchAll(/m3-shape-exact--[a-z0-9-]+/g)];
  assert.equal(cells.length, 35);
  assert.match(PREVIEW, /src\/shapes-exact\.css/);
});

test("las siluetas del loading salen de los cubics exactos", () => {
  const block = LOADING.slice(
    LOADING.indexOf("/* BEGIN GENERATED LOADING SHAPES */"),
    LOADING.indexOf("/* END GENERATED LOADING SHAPES */"),
  );
  const steps = [...block.matchAll(/([\d.]+%)\s*\{[\s\S]*?polygon\(([^;]+)\)/g)];
  assert.equal(steps.length, 8);
  const names = LOADING_SHAPES;
  for (const step of steps) {
    assert.equal(step[2].split(",").length, 128);
  }
  const percents = steps.map((step) => parseFloat(step[1]));
  assert.deepEqual(percents, [0, 14.2857, 28.5714, 42.8571, 57.1429, 71.4286, 85.7143, 100]);
  const rotates = [...block.matchAll(/rotate:\s*([\d.]+)deg/g)].map((m) => parseFloat(m[1]));
  assert.deepEqual(rotates, [0, 154.29, 308.57, 462.86, 617.14, 771.43, 925.71, 1080]);
  assert.deepEqual(
    parsePolygon(steps[7][2]).map(([x, y]) => [x.toFixed(2), y.toFixed(2)]),
    parsePolygon(steps[0][2]).map(([x, y]) => [x.toFixed(2), y.toFixed(2)]),
  );
  for (let i = 0; i < 7; i += 1) {
    const points = parsePolygon(steps[i][2]);
    const generated = silhouette(MaterialShapes.byName(names[i]), TARGETS[i]);
    let vertex = 0;
    for (let k = 0; k < 128; k += 1) {
      vertex = Math.max(
        vertex,
        Math.hypot(
          generated.points[k][0] - points[k][0],
          generated.points[k][1] - points[k][1],
        ),
      );
    }
    assert.ok(vertex < 0.01, `${names[i]} no coincide con el generador`);
    // La silueta queda contenida en la caja del kit y, en el óvalo (que se
    // encogía al 74 % por una rotación), la llena.
    const polyBox = bbox(points);
    const fills = [
      (polyBox[2] - polyBox[0]) / (TARGETS[i][2] - TARGETS[i][0]),
      (polyBox[3] - polyBox[1]) / (TARGETS[i][3] - TARGETS[i][1]),
    ];
    for (const fill of fills) {
      assert.ok(
        fill <= 1.001,
        `${names[i]} desborda la caja (${(fill * 100).toFixed(1)} %)`,
      );
      assert.ok(
        fill > 0.8,
        `${names[i]} solo llena ${(fill * 100).toFixed(1)} % de la caja`,
      );
    }
    if (names[i] === "Oval") {
      for (const fill of fills) {
        assert.ok(
          fill > 0.99,
          `el óvalo solo llena ${(fill * 100).toFixed(1)} % de la caja`,
        );
      }
    }
    // Y sin deformación: el ratio de ejes (momentos de área) coincide con el
    // de la forma exacta. El bbox solo no basta: una escala x/y independiente
    // puede dejar el bbox cuadrado y deformar el óvalo.
    const exactOutline = dense(MaterialShapes.byName(names[i]));
    const ratio = axisRatio(points);
    const exactRatio = axisRatio(exactOutline);
    assert.ok(
      Math.abs(ratio / exactRatio - 1) < 0.02,
      `${names[i]} deforma el ratio ${ratio.toFixed(3)} vs ${exactRatio.toFixed(3)}`,
    );
    // Distancia de la curva exacta al polígono: la cuerda de 128 vértices.
    let chord = 0;
    for (const point of generated.dense) {
      chord = Math.max(chord, distanceToPolygon(point, generated.points));
    }
    // Coordenadas en porcentaje de la caja: 0,5 % ≈ 0,17 dp a 34 dp.
    assert.ok(
      chord < 0.5,
      `${names[i]}: la cuerda se separa ${chord.toFixed(3)} % de la caja`,
    );
  }
});

test("la forma estática coincide con el paso 1", () => {
  const staticBlock = LOADING.slice(
    LOADING.indexOf("/* BEGIN GENERATED LOADING STATIC */"),
    LOADING.indexOf("/* END GENERATED LOADING STATIC */"),
  );
  const staticPolygon = staticBlock.match(/polygon\(([^;]+)\)/)?.[1];
  assert.ok(staticPolygon);
  const block = LOADING.slice(
    LOADING.indexOf("/* BEGIN GENERATED LOADING SHAPES */"),
    LOADING.indexOf("/* END GENERATED LOADING SHAPES */"),
  );
  const first = block.match(/0%\s*\{[\s\S]*?polygon\(([^;]+)\)/)?.[1];
  assert.equal(staticPolygon, first);
});

function cubicPoint(points, t) {
  const u = 1 - t;
  const [x0, y0, c1x, c1y, c2x, c2y, x1, y1] = points;
  return [
    u * u * u * x0 + 3 * u * u * t * c1x + 3 * u * t * t * c2x + t * t * t * x1,
    u * u * u * y0 + 3 * u * u * t * c1y + 3 * u * t * t * c2y + t * t * t * y1,
  ];
}

function dense(shape, steps = 300) {
  return shape.cubics.flatMap((cubic) =>
    Array.from({ length: steps }, (_, i) => cubicPoint(cubic.points, i / steps)),
  );
}

/** Ratio de ejes de los momentos de área, por muestreo del interior. */
function axisRatio(points, grid = 120) {
  const xs = points.map(([x]) => x);
  const ys = points.map(([, y]) => y);
  const [x0, x1] = [Math.min(...xs), Math.max(...xs)];
  const [y0, y1] = [Math.min(...ys), Math.max(...ys)];
  let count = 0;
  let sx = 0;
  let sy = 0;
  let sxx = 0;
  let syy = 0;
  let sxy = 0;
  for (let j = 0; j < grid; j += 1) {
    const y = y0 + ((j + 0.5) / grid) * (y1 - y0);
    for (let i = 0; i < grid; i += 1) {
      const x = x0 + ((i + 0.5) / grid) * (x1 - x0);
      if (!inside(points, x, y)) continue;
      count += 1;
      sx += x;
      sy += y;
      sxx += x * x;
      syy += y * y;
      sxy += x * y;
    }
  }
  const mx = sx / count;
  const my = sy / count;
  const cxx = sxx / count - mx * mx;
  const cyy = syy / count - my * my;
  const cxy = sxy / count - mx * my;
  const trace = cxx + cyy;
  const det = cxx * cyy - cxy * cxy;
  const root = Math.sqrt(Math.max(0, trace * trace - 4 * det));
  return Math.sqrt((trace + root) / (trace - root));
}

function inside(points, x, y) {
  let result = false;
  for (let i = 0, j = points.length - 1; i < points.length; j = i, i += 1) {
    const [xi, yi] = points[i];
    const [xj, yj] = points[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) {
      result = !result;
    }
  }
  return result;
}

function parsePolygon(value) {
  return value
    .split(",")
    .map((pair) => pair.trim().split(/\s+/).map((v) => parseFloat(v)));
}

function bbox(points) {
  const xs = points.map(([x]) => x);
  const ys = points.map(([, y]) => y);
  return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
}

function distanceToSegment([px, py], [ax, ay], [bx, by]) {
  const dx = bx - ax;
  const dy = by - ay;
  const length = dx * dx + dy * dy;
  const t = length === 0 ? 0 : Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / length));
  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
}

function distanceToPolygon(point, polygon) {
  let nearest = Infinity;
  for (let i = 0; i < polygon.length; i += 1) {
    nearest = Math.min(
      nearest,
      distanceToSegment(point, polygon[i], polygon[(i + 1) % polygon.length]),
    );
  }
  return nearest;
}
