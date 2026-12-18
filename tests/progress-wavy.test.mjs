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

  assert.match(css, /--m3-progress-wave-mask-stack:\s*var\(--m3-progress-wave-mask\),\s*var\(--m3-progress-wave-mask\),\s*var\(--m3-progress-wave-mask\),\s*var\(--m3-progress-wave-mask\),\s*var\(--m3-progress-wave-mask\),\s*var\(--m3-progress-wave-mask\),\s*var\(--m3-progress-wave-mask\)/);
  assert.match(css, /(?<!-)mask-image:\s*var\(--m3-progress-wave-mask-stack\)/);
  assert.match(css, /-webkit-mask-image:\s*var\(--m3-progress-wave-mask-stack\)/);
  assert.match(css, /--m3-progress-wave-tile:\s*40px/);
  assert.match(css, /(?<!-)mask-size:\s*var\(--m3-progress-wave-tile\) 10px/);
  assert.match(css, /-webkit-mask-size:\s*var\(--m3-progress-wave-tile\) 10px/);
  assert.match(css, /(?<!-)mask-repeat:\s*repeat-x/);
  assert.match(css, /-webkit-mask-repeat:\s*repeat-x/);
  assert.match(
    css,
    /\.m3-progress--wavy \.m3-progress__track:has\(> progress:indeterminate\)\s*\{[^}]*--m3-progress-wave-tile:\s*20px/s,
  );
  assert.doesNotMatch(
    css,
    /--m3-progress-wave-amplitude:/,
    "la amplitud es fija de 3 px, como en M3",
  );
  assert.match(
    css,
    /--m3-progress-height:\s*calc\(var\(--m3-progress-thickness\) \+ 6px\)/,
  );
  assert.match(css, /--m3-progress-ring-factor:\s*0\.916667/);
  assert.match(
    css,
    /\.m3-progress:dir\(rtl\)\s*\{[^}]*--m3-progress-gradient-direction:\s*to left;[^}]*--m3-progress-linear-direction:\s*to left/s,
  );
  assert.doesNotMatch(css, /--m3-progress-wave-shift\s*:/);
  assert.match(
    css,
    /@keyframes m3-progress-wave\s*\{[\s\S]*?to\s*\{\s*--m3-progress-wave-phase:\s*-40px;/,
  );
  assert.match(
    css,
    /@keyframes m3-progress-wave-indeterminate\s*\{[\s\S]*?to\s*\{\s*--m3-progress-wave-phase:\s*-20px;/,
  );
  assert.match(
    css,
    /@property --m3-progress-linear-ratio\s*\{[^}]*syntax:\s*"<number>"/s,
  );
  assert.match(
    css,
    /\.m3-progress__track:has\(> progress:indeterminate\)\s*\{[^}]*--m3-progress-seg-start:\s*30%;[^}]*--m3-progress-seg-width:\s*40%/s,
  );
  assert.match(css, /--m3-progress-seg-hole-start:\s*clamp\(/);
  assert.match(css, /--m3-progress-seg-hole-end:\s*clamp\(/);
  assert.match(
    css,
    /stroke-dasharray:\s*calc\(var\(--m3-progress-p\) \* 1px\) 100px/,
  );
  assert.match(
    css,
    /max\(0px, calc\(\(100 - var\(--m3-progress-p\) - 2 \* var\(--m3-progress-gap-2\)\) \* 1px\)\)/,
  );
  assert.match(
    css,
    /@keyframes m3-progress-circular-arc\s*\{[\s\S]*?stroke-dasharray:\s*2px 100px;[\s\S]*?stroke-dasharray:\s*60px 100px;[\s\S]*?stroke-dashoffset:\s*-102px;/,
  );
  assert.match(
    css,
    /@supports selector\(::-webkit-progress-value\)\s*\{[^}]*transition:\s*--m3-progress-linear-ratio var\(--md-sys-motion-spatial-default\)/s,
  );
  assert.doesNotMatch(
    css,
    /\.m3-progress--wavy \.m3-progress__stop\s*\{[^}]*display:\s*none/s,
  );
  assert.match(
    css,
    /\.m3-progress__bar::-webkit-progress-value\s*\{[^}]*transition:\s*width var\(--md-sys-motion-spatial-default\)/s,
  );
});

test("el stop mide 4 px, el lineal tiene inset 4 px y las variables de color están expuestas", () => {
  assert.match(css, /--m3-progress-active-color:\s*var\(--md-sys-color-primary\)/);
  assert.match(
    css,
    /--m3-progress-track-color:\s*var\(--md-sys-color-secondary-container\)/,
  );
  assert.match(
    css,
    /--m3-progress-stop-color:\s*var\(--m3-progress-active-color\)/,
  );
  assert.match(css, /--m3-progress-inset:\s*var\(--space-1\)/);
  assert.match(
    css,
    /\.m3-progress--linear\s*\{[^}]*padding-inline:\s*var\(--m3-progress-inset\)/s,
  );
  assert.match(
    css,
    /\.m3-progress__stop\s*\{[^}]*inline-size:\s*4px;[^}]*block-size:\s*4px;/s,
  );
  assert.match(css, /background:\s*var\(--m3-progress-stop-color\)/);
  assert.match(
    css,
    /@supports \(width:\s*calc\(attr\(value type\(<number>\)\) \* 1%\)\)/,
  );
  assert.match(
    css,
    /--m3-progress-linear-max:\s*attr\(max type\(<number>\), 1\)/,
  );
  assert.match(
    css,
    /--m3-progress-linear-denom:\s*calc\(\s*max\(var\(--m3-progress-linear-max\), 0\) \+ 1 -\s*sign\(max\(var\(--m3-progress-linear-max\), 0\)\)\s*\)/s,
  );
  assert.match(
    css,
    /--m3-progress-linear-ratio:\s*clamp\(\s*0,\s*calc\(\s*attr\(value type\(<number>\), 0\)\s*\/\s*var\(--m3-progress-linear-denom\)\s*\),\s*1\s*\)/s,
  );
  assert.match(
    css,
    /@property --m3-progress-track-anim\s*\{[^}]*syntax:\s*"<custom-ident>";[^}]*initial-value:\s*m3-progress-linear-indeterminate/s,
  );
  assert.match(
    css,
    /@property --m3-progress-active-anim\s*\{[^}]*syntax:\s*"<custom-ident>";[^}]*initial-value:\s*none/s,
  );
  assert.match(
    css,
    /@property --m3-progress-wave-det-anim\s*\{[^}]*initial-value:\s*m3-progress-wave;/,
  );
  assert.match(
    css,
    /@property --m3-progress-wave-indet-anim\s*\{[^}]*initial-value:\s*m3-progress-wave-indeterminate;/,
  );
  assert.match(
    css,
    /animation:\s*var\(--m3-progress-wave-det-anim, none\) 1s linear infinite/,
  );
  assert.doesNotMatch(css, /animation:\s*m3-progress-wave 1s linear infinite/);
  assert.match(
    css,
    /\.m3-progress__ring \.m3-progress__ring-active\s*\{[^}]*transition:\s*stroke-dasharray var\(--md-sys-motion-spatial-default\),\s*opacity var\(--md-sys-motion-spatial-default\)/s,
  );
  assert.match(
    css,
    /animation-name:\s*var\(--m3-progress-active-anim, m3-progress-pulse\)/,
  );
  assert.match(
    css,
    /\.m3-progress__ring \.m3-progress__ring-track\s*\{[^}]*stroke:\s*var\(--m3-progress-track-color\)/s,
  );
  assert.match(
    css,
    /stroke-linecap:\s*round;\s*stroke-linejoin:\s*round;/s,
  );
  assert.match(
    css,
    /\.m3-progress--circular:has\(> progress:indeterminate\) \.m3-progress__ring-track\s*\{[^}]*animation:\s*m3-progress-circular-spin/s,
  );
  assert.match(
    css,
    /@keyframes m3-progress-circular-track-arc\s*\{[\s\S]*?calc\(\(-102 - var\(--m3-progress-gap\)\) \* 1px\)/,
  );
  assert.match(
    css,
    /@media \(forced-colors: active\)[\s\S]*?\.m3-progress__stop\s*\{\s*background:\s*Highlight;/,
  );
  assert.match(
    css,
    /@media \(forced-colors: active\)[\s\S]*?\.m3-progress__bar::-webkit-progress-value\s*\{\s*background:\s*Highlight;/,
  );
  assert.match(
    css,
    /@media \(forced-colors: active\)[\s\S]*?\.m3-progress__bar::-moz-progress-bar\s*\{\s*background:\s*Highlight;/,
  );
  assert.match(
    css,
    /@media \(forced-colors: active\)[\s\S]*?progress:indeterminate\)::before\s*\{\s*background:\s*GrayText;/,
  );
  assert.match(
    css,
    /@media \(forced-colors: active\)[\s\S]*?progress:indeterminate\)::after\s*\{\s*background:\s*Highlight;/,
  );
  assert.match(
    css,
    /@media \(prefers-reduced-motion: reduce\)[\s\S]*?\.m3-progress--circular:has\(> progress:indeterminate\) \.m3-progress__ring-track\s*\{[^}]*stroke-dasharray:[\s\S]*?-30 - var\(--m3-progress-gap\)/,
  );
  assert.equal(
    (css.match(/::-webkit-progress-bar\s*\{/g) ?? []).length,
    1,
    "la regla base de ::-webkit-progress-bar no debe duplicarse",
  );
  assert.match(
    css,
    /--m3-progress-linear-p:\s*calc\(\s*var\(--m3-progress-linear-ratio\) \* 100cqw\s*\)/s,
  );
  assert.match(
    css,
    /\.m3-progress__track\s*\{[^}]*container-type:\s*inline-size/s,
  );
  assert.match(
    css,
    /--m3-progress-linear-gap:\s*min\(\s*var\(--space-1\),\s*calc\(var\(--m3-progress-linear-ratio\) \* 1000px\)\s*\)/s,
  );
});

test("el lineal determinado dibuja la pista tras el hueco con remates redondeados usando attr()", () => {
  assert.match(
    css,
    /@supports \(width:\s*calc\(attr\(value type\(<number>\)\) \* 1%\)\)\s*\{\s*\.m3-progress--linear \.m3-progress__bar:not\(:indeterminate\)\s*\{[^}]*--m3-progress-linear-ratio:/s,
    "las variables de valor deben aplicarse a todo lineal determinado, no solo al wavy",
  );
  assert.match(
    css,
    /--m3-progress-linear-track-height:\s*var\(--m3-progress-height\)/,
  );
  assert.match(
    css,
    /--m3-progress-linear-track-radius:\s*calc\(\s*var\(--m3-progress-linear-track-height\) \/ 2\s*\)/s,
  );
  assert.match(
    css,
    /--m3-progress-linear-track-start:\s*calc\(\s*var\(--m3-progress-linear-p\)\s*\+\s*var\(--m3-progress-linear-gap\)\s*\)/s,
  );
  assert.match(
    css,
    /--m3-progress-linear-track-length:\s*max\(\s*0px,\s*calc\(\s*100cqw - var\(--m3-progress-linear-track-start\)\s*\)\s*\)/s,
  );
  assert.match(
    css,
    /--m3-progress-linear-cap-rx:\s*min\(\s*var\(--m3-progress-linear-track-radius\),\s*calc\(\s*var\(--m3-progress-linear-track-length\)\s*\/\s*2\s*\)\s*\)/s,
  );
  assert.match(
    css,
    /--m3-progress-linear-cap-start-x:\s*calc\(\s*var\(--m3-progress-linear-track-start\)\s*\+\s*var\(--m3-progress-linear-cap-rx\)\s*\)/s,
  );
  assert.match(
    css,
    /--m3-progress-linear-cap-end-x:\s*calc\(\s*100cqw - var\(--m3-progress-linear-cap-rx\)\s*\)/s,
  );
  const rules = css.match(
    /\.m3-progress--linear \.m3-progress__bar:not\(:indeterminate\)\s*\{[^}]*\}/gs,
  );
  assert.ok(rules && rules.length > 0, "falta la regla de pista lineal determinada");
  const body = rules.join("\n");
  assert.match(body, /background-image:/);
  assert.match(
    body,
    /radial-gradient\(\s*ellipse var\(--m3-progress-linear-cap-rx\)\s*var\(--m3-progress-linear-track-radius\)\s*at var\(--m3-progress-linear-cap-start-x\) 50%,/s,
  );
  assert.match(
    body,
    /radial-gradient\(\s*ellipse var\(--m3-progress-linear-cap-rx\)\s*var\(--m3-progress-linear-track-radius\)\s*at var\(--m3-progress-linear-cap-end-x\) 50%,/s,
  );
  assert.match(
    body,
    /linear-gradient\(\s*var\(--m3-progress-linear-direction\),\s*transparent 0\s*calc\(\s*var\(--m3-progress-linear-track-start\)\s*\+\s*var\(--m3-progress-linear-cap-rx\)\s*\),\s*var\(--m3-progress-track-color\)\s*calc\(\s*var\(--m3-progress-linear-track-start\)\s*\+\s*var\(--m3-progress-linear-cap-rx\)\s*\)\s*calc\(100cqw - var\(--m3-progress-linear-cap-rx\)\),\s*transparent calc\(100cqw - var\(--m3-progress-linear-cap-rx\)\) 100%\s*\)/s,
  );
  assert.match(
    body,
    /background-size:\s*100% 100%,\s*100% 100%,\s*100%\s*var\(--m3-progress-linear-track-height\)/s,
  );
  assert.match(
    css,
    /\.m3-progress--linear\.m3-progress--wavy\s+\.m3-progress__bar:not\(:indeterminate\)\s*\{\s*--m3-progress-linear-track-height:\s*var\(--m3-progress-thickness\);/s,
  );
  assert.match(
    css,
    /\.m3-progress--linear:dir\(rtl\) \.m3-progress__bar:not\(:indeterminate\)\s*\{[^}]*--m3-progress-linear-cap-start-x:\s*calc\(\s*100cqw - var\(--m3-progress-linear-track-start\)\s*-\s*var\(--m3-progress-linear-cap-rx\)\s*\)[^}]*--m3-progress-linear-cap-end-x:\s*var\(--m3-progress-linear-cap-rx\)/s,
  );
  assert.match(
    css,
    /@supports selector\(::-webkit-progress-value\)\s*\{[^}]*\.m3-progress--linear \.m3-progress__bar:not\(:indeterminate\)\s*\{[^}]*transition:\s*--m3-progress-linear-ratio var\(--md-sys-motion-spatial-default\)/s,
  );
  assert.match(
    css,
    /@media \(prefers-reduced-motion: reduce\)[\s\S]*?\.m3-progress--linear \.m3-progress__bar\s*\{\s*transition:\s*none !important;/,
  );
  assert.match(
    css,
    /@media \(forced-colors: active\)[\s\S]*?\.m3-progress--linear \.m3-progress__bar:not\(:indeterminate\)\s*\{\s*background:\s*Canvas;/,
  );
  assert.doesNotMatch(
    css,
    /\.m3-progress--linear\.m3-progress--wavy \.m3-progress__bar:not\(:indeterminate\)\s*\{[^}]*--m3-progress-linear-p:/s,
    "la geometría de pista determina no puede quedar limitada al wavy",
  );
});

test("el wavy circular tiene pista lisa y activo de 240 puntos, 9 ondas y 1,6 px de amplitud", () => {
  const activePaths = [
    ...html.matchAll(
      /<path class="m3-progress__ring-active" d="([^"]+)" pathLength="100"><\/path>/g,
    ),
  ];
  assert.equal(activePaths.length, 3, "faltan los activos wavy de las tres demos");
  assert.equal(new Set(activePaths.map((path) => path[1])).size, 1);

  const trackCircles = [
    ...html.matchAll(
      /<circle class="m3-progress__ring-track" cx="24" cy="24" r="22" pathLength="100"><\/circle>/g,
    ),
  ];
  assert.equal(trackCircles.length, 3, "la pista wavy debe ser un círculo liso de r=22");
  assert.equal(
    [...html.matchAll(/<path class="m3-progress__ring-track"/g)].length,
    0,
    "la pista wavy no debe ser un path ondulado",
  );

  const vertices = points(activePaths[0][1]);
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
    3,
    "los tres SVG wavy deben ser decorativos",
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

test("la preview muestra wavy lineal de 8 dp y un botón con progreso embebido sin pista", () => {
  assert.match(html, /id="pv-wavy-thick-60"/);
  assert.match(
    html,
    /class="m3-progress m3-progress--linear m3-progress--wavy" style="--m3-progress-thickness: 8px"/,
  );
  assert.match(html, /id="pv-embedded"/);
  assert.match(
    html,
    /--m3-progress-active-color:\s*currentColor;\s*--m3-progress-track-color:\s*transparent/,
  );
  assert.match(
    html,
    /<progress class="visually-hidden" max="100" aria-hidden="true">Guardando<\/progress>/,
  );
});
