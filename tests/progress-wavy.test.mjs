import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const css = readFileSync(
  new URL("../src/components/progress.css", import.meta.url),
  "utf8",
);
const html = readFileSync(
  new URL("../preview/progress.html", import.meta.url),
  "utf8",
);

function numbers(value) {
  return value.match(/-?\d+(?:\.\d+)?/g).map(Number);
}

function points(d) {
  const values = numbers(d);
  const result = [];
  for (let index = 0; index < values.length; index += 2) {
    result.push([values[index], values[index + 1]]);
  }
  return result;
}

function maskTile() {
  const match = css.match(
    /--m3-progress-wave-mask:\s*url\("data:image\/svg\+xml,([^"]+)"\)/,
  );
  assert.ok(match, "falta la máscara SVG del wavy lineal");
  return decodeURIComponent(match[1]);
}

test("la máscara wavy es una onda de 40 px con 3 px de amplitud y 4 px de grosor", () => {
  const tile = maskTile();
  assert.match(tile, /viewBox="0 0 40 10"/);

  const d = tile.match(/ d="([^"]+)"/)[1];
  const vertices = points(d);
  const columns = new Map();
  for (const [x, y] of vertices) {
    const key = x.toFixed(2);
    const column = columns.get(key) ?? { top: Infinity, bottom: -Infinity };
    column.top = Math.min(column.top, y);
    column.bottom = Math.max(column.bottom, y);
    columns.set(key, column);
  }

  assert.equal(columns.size, 81, "la onda debe muestrear 0,5 px");
  for (const [key, column] of columns) {
    const x = Number(key);
    assert.ok(x >= 0 && x <= 40, `x fuera de la onda: ${x}`);
    assert.ok(
      Math.abs(column.bottom - column.top - 4) < 0.01,
      `grosor distinto de 4 px en x=${x}`,
    );
    const center = (column.top + column.bottom) / 2;
    const expected = 5 - 3 * Math.sin((2 * Math.PI * x) / 40);
    assert.ok(
      Math.abs(center - expected) < 0.01,
      `amplitud o periodo incorrectos en x=${x}: ${center} vs ${expected}`,
    );
  }

  assert.match(css, /(?<!-)mask-image:\s*var\(--m3-progress-wave-mask\)/);
  assert.match(css, /-webkit-mask-image:\s*var\(--m3-progress-wave-mask\)/);
  assert.match(css, /(?<!-)mask-size:\s*40px 10px/);
  assert.match(css, /-webkit-mask-size:\s*40px 10px/);
  assert.match(css, /(?<!-)mask-repeat:\s*repeat-x/);
  assert.match(css, /-webkit-mask-repeat:\s*repeat-x/);
  assert.match(
    css,
    /\.m3-progress--wavy \.m3-progress__track:has\(> progress:indeterminate\)\s*\{[^}]*mask-size:\s*20px 10px/s,
  );
  assert.match(
    css,
    /\.m3-progress--wavy \.m3-progress__stop\s*\{[^}]*display:\s*none/s,
  );
});

test("el wavy circular tiene 240 puntos, 9 ondas y 1,6 px de amplitud", () => {
  const paths = [
    ...html.matchAll(
      /<path class="m3-progress__ring-(track|active)" d="([^"]+)" pathLength="100"><\/path>/g,
    ),
  ];
  assert.equal(paths.length, 4, "faltan los paths de las dos demos wavy");
  assert.equal(new Set(paths.map((path) => path[2])).size, 1);
  assert.deepEqual(
    paths.map((path) => path[1]),
    ["track", "active", "track", "active"],
  );

  const vertices = points(paths[0][2]);
  assert.equal(vertices.length, 240);

  const radii = vertices.map(([x, y]) => Math.hypot(x - 24, y - 24));
  assert.ok(Math.abs(Math.min(...radii) - 18.8) < 0.01);
  assert.ok(Math.abs(Math.max(...radii) - 22) < 0.01);

  const peaks = radii.filter(
    (radius, index) =>
      radius > radii[(index - 1 + radii.length) % radii.length] &&
      radius > radii[(index + 1) % radii.length],
  );
  assert.equal(peaks.length, 9);

  const first = vertices[0];
  const last = vertices[vertices.length - 1];
  assert.ok(
    Math.hypot(first[0] - last[0], first[1] - last[1]) < 1,
    "el trazado no cierra",
  );

  const xs = vertices.map(([x]) => x);
  const ys = vertices.map(([, y]) => y);
  assert.ok(Math.min(...xs) >= 2 && Math.max(...xs) <= 46);
  assert.ok(Math.min(...ys) >= 2 && Math.max(...ys) <= 46);

  assert.equal(
    (
      html.match(
        /<svg class="m3-progress__ring" viewBox="0 0 48 48" aria-hidden="true" focusable="false">/g,
      ) ?? []
    ).length,
    2,
    "los dos SVG wavy deben ser decorativos",
  );
  assert.match(
    html,
    /<progress class="visually-hidden" id="pv-wavy-circular-35" max="100" value="35">/,
  );
  assert.match(html, /<label class="m3-progress__label" for="pv-wavy-circular-35">/);
  assert.match(
    css,
    /\.m3-progress--circular\.m3-progress--wavy\s*\{[^}]*--m3-progress-size:\s*48px/s,
  );
});

test("la preview demuestra wavy determinado e indeterminado", () => {
  assert.match(html, /m3-progress--linear m3-progress--wavy/);
  assert.match(html, /pv-wavy-60/);
  assert.match(html, /pv-wavy-ind/);
});
