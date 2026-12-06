#!/usr/bin/env node
/**
 * Genera los vectores exactos de MaterialShapes a partir del port de AndroidX
 * (`material-shapes-ts`, Apache-2.0) y actualiza las siluetas del loading
 * indicator.
 *
 *   node scripts/generate-shapes.mjs          # escribe los dos ficheros
 *   node scripts/generate-shapes.mjs --check  # falla si están desactualizados
 *
 * El loading anima con `clip-path: polygon()` (el morph de `path()` no
 * interpola en los motores soportados). Cada silueta se muestrea de los cubics
 * exactos con 128 vértices, se ancla arriba y se ajusta a la caja publicada
 * por el kit, así que el contorno es el original dentro del error de muestreo
 * (< 0.2 dp a 48 px).
 */
import fs from "node:fs";
import { pathToFileURL } from "node:url";
import { MaterialShapes, roundedPolygonToPath } from "material-shapes-ts";

const ROOT = new URL("..", import.meta.url).pathname;
const SHAPES_CSS = `${ROOT}src/shapes-exact.css`;
const SHAPES_PREVIEW = `${ROOT}preview/shapes.html`;
const LOADING_CSS = `${ROOT}src/components/loading-indicator.css`;
const COUNT = 128;

export const LOADING_SHAPES = [
  "SoftBurst",
  "Cookie9Sided",
  "Pentagon",
  "Pill",
  "Sunny",
  "Cookie4Sided",
  "Oval",
];

/** Cajas estáticas del kit sobre la caja de 38 dp (porcentajes). */
export const TARGETS = [
  [6.4, 5.26, 93.6, 94.74], // 33,1 × 34
  [5.26, 5.77, 94.74, 94.23], // 34 × 33,6
  [5.26, 7.96, 94.74, 92.04], // 34 × 32
  [10.54, 10.53, 89.46, 89.47], // 30 × 30
  [5.26, 5.26, 94.74, 94.74], // 34 × 34
  [13.16, 13.16, 86.84, 86.84], // 28 × 28
  [10.53, 10.53, 89.47, 89.47], // 30 × 30
];

const SHAPE_NAMES = MaterialShapes.names;

/** PascalCase de MaterialShapes → clase kebab-case. */
function kebab(name) {
  return name
    .replace(/([a-z])([A-Z])/g, "$1-$2")
    .replace(/([A-Z]+)([A-Z][a-z])/g, "$1-$2")
    .replace(/([a-zA-Z])(\d)/g, "$1-$2")
    .replace(/(\d)([a-zA-Z])/g, "$1-$2")
    .toLowerCase();
}

function cubicPoint(points, t) {
  const u = 1 - t;
  const [x0, y0, c1x, c1y, c2x, c2y, x1, y1] = points;
  return [
    u * u * u * x0 + 3 * u * u * t * c1x + 3 * u * t * t * c2x + t * t * t * x1,
    u * u * u * y0 + 3 * u * u * t * c1y + 3 * u * t * t * c2y + t * t * t * y1,
  ];
}

function densePoints(shape, steps = 2000) {
  const points = [];
  for (const cubic of shape.cubics) {
    for (let i = 0; i < steps; i += 1) {
      points.push(cubicPoint(cubic.points, i / steps));
    }
  }
  return points;
}

function resample(points, count) {
  const cumulative = [0];
  for (let i = 1; i < points.length; i += 1) {
    cumulative.push(
      cumulative[i - 1] +
        Math.hypot(
          points[i][0] - points[i - 1][0],
          points[i][1] - points[i - 1][1],
        ),
    );
  }
  const total = cumulative[cumulative.length - 1];
  const out = [];
  let j = 0;
  for (let k = 0; k < count; k += 1) {
    const distance = (k / count) * total;
    while (j < cumulative.length - 2 && cumulative[j + 1] < distance) j += 1;
    const span = cumulative[j + 1] - cumulative[j] || 1;
    const t = (distance - cumulative[j]) / span;
    out.push([
      points[j][0] + (points[j + 1][0] - points[j][0]) * t,
      points[j][1] + (points[j + 1][1] - points[j][1]) * t,
    ]);
  }
  return out;
}

function signedArea(points) {
  let area = 0;
  for (let i = 0; i < points.length; i += 1) {
    const [x1, y1] = points[i];
    const [x2, y2] = points[(i + 1) % points.length];
    area += x1 * y2 - x2 * y1;
  }
  return area / 2;
}

function bbox(points) {
  const xs = points.map((p) => p[0]);
  const ys = points.map((p) => p[1]);
  return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
}

/**
 * Silueta normalizada a `[0,1]` con 128 vértices: ancla el punto más alto
 * arriba del centro, impone el sentido horario y ajusta a la caja destino
 * (en porcentajes).
 */
export function silhouette(shape, targetBox) {
  const dense = densePoints(shape);
  let points = resample(dense, COUNT);
  if (signedArea(points) < 0) points = [...points].reverse();

  // Orientación nativa de MaterialShapes (su caja normalizada ya llena el
  // cuadrado). Anclar arriba rotaba el óvalo y lo encogía al 74 % del ancho.
  const rotated = points;
  const rotatedDense = dense;

  const [x0, y0, x1, y1] = bbox(rotated);
  const [tx0, ty0, tx1, ty1] = targetBox;
  // Escala uniforme: conserva el ratio de ejes de la forma exacta y la
  // centra en la caja del kit (un ajuste x/y independiente deformaba el oval).
  const scale = Math.min(
    (tx1 - tx0) / (x1 - x0),
    (ty1 - ty0) / (y1 - y0),
  );
  const targetCenter = [(tx0 + tx1) / 2, (ty0 + ty1) / 2];
  const shapeCenter = [(x0 + x1) / 2, (y0 + y1) / 2];
  const fit = ([x, y]) => [
    targetCenter[0] + (x - shapeCenter[0]) * scale,
    targetCenter[1] + (y - shapeCenter[1]) * scale,
  ];
  return {
    points: rotated.map(fit),
    dense: rotatedDense.map(fit),
    scaleX: scale,
    scaleY: scale,
  };
}

function polygon(points) {
  return points
    .map(([x, y]) => `${x.toFixed(2)}% ${y.toFixed(2)}%`)
    .join(", ");
}

function generateLoading(css) {
  const start = css.indexOf("/* BEGIN GENERATED LOADING SHAPES */");
  const end = css.indexOf("/* END GENERATED LOADING SHAPES */");
  if (start === -1 || end === -1) {
    throw new Error("Faltan los marcadores del loading en loading-indicator.css");
  }
  const blocks = [];
  for (let i = 0; i < 8; i += 1) {
    const index = i === 7 ? 0 : i;
    const { points } = silhouette(
      MaterialShapes.byName(LOADING_SHAPES[index]),
      TARGETS[index],
    );
    const percent = `${Number(((i * 100) / 7).toFixed(4))}%`;
    blocks.push(
      `  /* paso ${index + 1} · ${kebab(LOADING_SHAPES[index])} */\n  ${percent} {\n    clip-path: polygon(${polygon(points)});\n    rotate: ${Number(((i * 1080) / 7).toFixed(2))}deg;\n  }`,
    );
  }
  const body = `/* BEGIN GENERATED LOADING SHAPES */\n@keyframes m3-loading-indicator-morph {\n${blocks.join("\n")}\n}\n/* END GENERATED LOADING SHAPES */`;
  let next = css.slice(0, start) + body + css.slice(end + "/* END GENERATED LOADING SHAPES */".length);

  const staticStart = next.indexOf("/* BEGIN GENERATED LOADING STATIC */");
  const staticEnd = next.indexOf("/* END GENERATED LOADING STATIC */");
  if (staticStart === -1 || staticEnd === -1) {
    throw new Error("Faltan los marcadores de la forma estática del loading");
  }
  const first = silhouette(MaterialShapes.byName(LOADING_SHAPES[0]), TARGETS[0]);
  const staticBlock = `/* BEGIN GENERATED LOADING STATIC */\n  clip-path: polygon(${polygon(first.points)});\n  /* END GENERATED LOADING STATIC */`;
  return next.slice(0, staticStart) + staticBlock + next.slice(staticEnd + "/* END GENERATED LOADING STATIC */".length);
}

function generateGallery() {
  return SHAPE_NAMES.map((name) => {
    const slug = kebab(name);
    return `          <div class="shape-cell">\n            <span class="m3-shape-exact m3-shape-exact--${slug}" aria-hidden="true"></span>\n            <code>--${slug}</code>\n          </div>`;
  }).join("\n");
}

function generateShapesCss() {
  const header = `/* MaterialShapes exactas — 35 trazados de androidx.graphics.shapes.\n *\n * Generado por scripts/generate-shapes.mjs desde \`material-shapes-ts\`\n * (port Apache-2.0 de AndroidX; copyright y licencia en NOTICE).\n * No editar a mano: \`node scripts/generate-shapes.mjs\`.\n *\n * Copyright 2024 The Android Open Source Project\n * Copyright 2026 Ruan Spies (material-shapes-ts)\n * Licencia Apache-2.0: https://www.apache.org/licenses/LICENSE-2.0\n *\n * Se dibujan como máscara SVG normalizada: escalan con el elemento, conservan\n * las curvas originales y no dependen de \`clip-path: path()\` (que no escala).\n * Para morphs animados usa las siluetas de \`shapes.css\` (polígonos).\n */\n\n.m3-shape-exact {\n  --m3-shape-exact-size: 48px;\n  --m3-shape-exact-color: var(--md-sys-color-primary);\n  display: inline-block;\n  flex: none;\n  inline-size: var(--m3-shape-exact-size);\n  block-size: var(--m3-shape-exact-size);\n  background-color: var(--m3-shape-exact-color);\n  -webkit-mask: var(--m3-shape-exact-mask) center / contain no-repeat;\n  mask: var(--m3-shape-exact-mask) center / contain no-repeat;\n}\n`;
  const rules = SHAPE_NAMES.map((name) => {
    const path = roundedPolygonToPath(MaterialShapes.byName(name)).toSvgPathData();
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1 1"><path d="${path}"/></svg>`;
    return `.m3-shape-exact--${kebab(name)} {\n  --m3-shape-exact-mask: url("data:image/svg+xml,${encodeURIComponent(svg)}");\n}`;
  }).join("\n\n");
  return `${header}\n${rules}\n`;
}

function updatePreview() {
  const source = fs.readFileSync(SHAPES_PREVIEW, "utf8");
  const start = source.indexOf("<!-- BEGIN GENERATED EXACT SHAPES -->");
  const end = source.indexOf("<!-- END GENERATED EXACT SHAPES -->");
  if (start === -1 || end === -1) {
    throw new Error("Faltan los marcadores de la galería en preview/shapes.html");
  }
  const head = "<!-- BEGIN GENERATED EXACT SHAPES -->";
  const tail = "<!-- END GENERATED EXACT SHAPES -->";
  return source.slice(0, start) + head + "\n" + generateGallery() + "\n" + tail + source.slice(end + tail.length);
}

const check = process.argv.includes("--check");
const main = () => {
const loading = fs.readFileSync(LOADING_CSS, "utf8");
const nextLoading = generateLoading(loading);
const nextShapes = generateShapesCss();
const nextPreview = updatePreview();

if (check) {
  const failures = [];
  if (nextLoading !== loading) failures.push(LOADING_CSS);
  const currentShapes = fs.existsSync(SHAPES_CSS)
    ? fs.readFileSync(SHAPES_CSS, "utf8")
    : "";
  if (nextShapes !== currentShapes) failures.push(SHAPES_CSS);
  if (nextPreview !== fs.readFileSync(SHAPES_PREVIEW, "utf8")) failures.push(SHAPES_PREVIEW);
  if (failures.length > 0) {
    console.error(`Desactualizado: ${failures.join(", ")}`);
    process.exit(1);
  }
  console.log("Vectores exactos al día.");
} else {
  fs.writeFileSync(LOADING_CSS, nextLoading);
  fs.writeFileSync(SHAPES_CSS, nextShapes);
  fs.writeFileSync(SHAPES_PREVIEW, nextPreview);
  console.log(`Actualizados ${LOADING_CSS}, ${SHAPES_CSS} y ${SHAPES_PREVIEW}`);
}
};

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main();
}
