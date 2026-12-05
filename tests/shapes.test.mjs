import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const css = readFileSync(new URL("../src/shapes.css", import.meta.url), "utf8");
const html = readFileSync(
  new URL("../preview/shapes.html", import.meta.url),
  "utf8",
);

const names = ["circle", "square", "diamond", "triangle", "hexagon", "burst"];

// Área esperada en %² de cada silueta; una lista de vértices desordenada
// cambia el área y el morph, así que la prueba protege ambas cosas.
const areas = {
  circle: 7854,
  square: 8464,
  diamond: 4608,
  triangle: 4416,
  hexagon: 7200,
  burst: 5395.49,
};

function polygonFor(name) {
  const match = css.match(
    new RegExp(`\\.m3-shape--${name}\\s*\\{[^}]*--m3-shape-polygon:\\s*([^;]+);`, "s"),
  );
  assert.ok(match, `falta la forma ${name}`);
  return match[1];
}

function vertices(polygon) {
  return polygon
    .replace(/^polygon\(/, "")
    .replace(/\)$/, "")
    .split(",")
    .map((pair) =>
      pair
        .trim()
        .split(/\s+/)
        .map((value) => Number(value.replace("%", ""))),
    );
}

function area(points) {
  let sum = 0;
  for (let index = 0; index < points.length; index += 1) {
    const [x1, y1] = points[index];
    const [x2, y2] = points[(index + 1) % points.length];
    sum += x1 * y2 - x2 * y1;
  }
  return Math.abs(sum) / 2;
}

function angles(points) {
  return points.map(([x, y]) => Math.atan2(y - 50, x - 50));
}

test("publica las seis formas curadas con 48 vértices cada una", () => {
  for (const name of names) {
    assert.match(css, new RegExp(`\\.m3-shape--${name}\\s*\\{`));
    const points = vertices(polygonFor(name));
    assert.equal(points.length, 48, name);
    for (const [x, y] of points) {
      assert.ok(x >= 0 && x <= 100, `${name}: x=${x}`);
      assert.ok(y >= 0 && y <= 100, `${name}: y=${y}`);
    }
  }
});

test("cada forma conserva su área y el orden de los vértices", () => {
  for (const name of names) {
    const points = vertices(polygonFor(name));
    const measured = area(points);
    assert.ok(
      Math.abs(measured - areas[name]) / areas[name] < 0.02,
      `${name}: área ${measured.toFixed(2)} frente a ${areas[name]}`,
    );
    for (const [x, y] of points) {
      assert.ok(
        Math.hypot(x - 50, y - 50) > 10,
        `${name}: vértice en el centro (${x}, ${y})`,
      );
    }

    const unwrapped = [angles(points)[0]];
    for (const angle of angles(points).slice(1)) {
      let current = angle;
      while (current < unwrapped[unwrapped.length - 1] - Math.PI) current += 2 * Math.PI;
      while (current > unwrapped[unwrapped.length - 1] + Math.PI) current -= 2 * Math.PI;
      unwrapped.push(current);
    }
    for (let index = 1; index < unwrapped.length; index += 1) {
      assert.ok(
        unwrapped[index] > unwrapped[index - 1],
        `${name}: vértices fuera de orden en el índice ${index}`,
      );
    }
  }
});

test("el morph arranca en el vértice más cercano al eje derecho", () => {
  for (const name of names) {
    const values = angles(vertices(polygonFor(name)));
    const first = Math.abs(values[0]);
    const closest = Math.min(...values.map(Math.abs));
    assert.ok(
      first <= closest + 1e-9,
      `${name}: el primer vértice no está alineado (${first} vs ${closest})`,
    );
  }
});

test("la raíz es decorativa por defecto y respeta reduced motion", () => {
  assert.match(css, /\.m3-shape\s*\{/);
  assert.match(css, /clip-path:\s*var\(--m3-shape-polygon\)/);
  assert.match(css, /transition:\s*clip-path var\(--md-sys-motion-spatial-default\)/);
  assert.match(
    css,
    /@media \(prefers-reduced-motion: reduce\)\s*\{[^}]*\.m3-shape\s*\{[^}]*transition:\s*none/s,
  );
});

test("la preview permite cambiar de forma en el mismo elemento", () => {
  assert.match(html, /data-morph-target/);
  assert.match(html, /data-morph="burst"/);
  assert.match(html, /m3-shape--\$\{shape\}/);
  for (const name of names) {
    assert.match(html, new RegExp(`m3-shape--${name}`));
  }
});

test("index.css importa shapes.css", () => {
  const index = readFileSync(new URL("../src/index.css", import.meta.url), "utf8");
  assert.match(index, /@import "\.\/shapes\.css";/);
});
