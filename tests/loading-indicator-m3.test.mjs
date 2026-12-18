import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const css = readFileSync(
  new URL("../src/components/loading-indicator.css", import.meta.url),
  "utf8",
);
const html = readFileSync(
  new URL("../preview/loading-indicator.html", import.meta.url),
  "utf8",
);

test("la caja se acota al rango M3 de 24–240 dp y conserva la proporción 38/48", () => {
  assert.match(
    css,
    /--_m3-loading-indicator-box:\s*clamp\(\s*24px,\s*var\(--m3-loading-indicator-size\),\s*240px\s*\)/s,
  );
  assert.match(
    css,
    /--m3-loading-indicator-active-size:\s*calc\(\s*var\(--_m3-loading-indicator-box\)\s*\*\s*38\s*\/\s*48\s*\)/s,
  );
  assert.match(
    css,
    /\.m3-loading-indicator\s*\{[^}]*inline-size:\s*var\(--_m3-loading-indicator-box\);[^}]*block-size:\s*var\(--_m3-loading-indicator-box\);/s,
  );
  assert.match(
    css,
    /\.m3-loading-indicator__shape\s*\{[^}]*inline-size:\s*var\(--_m3-loading-indicator-box\);[^}]*block-size:\s*var\(--_m3-loading-indicator-box\);/s,
  );
  assert.match(html, /se acota al rango M3 de 24 a 240 dp/);
});

test("roles, colores, panel, reduced motion, forced-colors y hidden siguen la guía", () => {
  // Tamaño y colores base.
  assert.match(css, /--m3-loading-indicator-size:\s*48px/);
  assert.match(
    css,
    /--m3-loading-indicator-color:\s*var\(--md-sys-color-primary\)/,
  );
  assert.match(
    css,
    /--m3-loading-indicator-step:\s*calc\(\s*var\(--md-sys-motion-duration-long\)\s*\*\s*0\.8\s*\)/s,
  );
  assert.match(
    css,
    /--m3-loading-indicator-cycle:\s*calc\(\s*var\(--m3-loading-indicator-step\)\s*\*\s*7\s*\)/s,
  );
  assert.match(css, /--m3-loading-indicator-color:\s*var\(--md-sys-color-on-primary-container\)/);
  assert.match(css, /background:\s*var\(--md-sys-color-primary-container\)/);
  assert.match(css, /border-radius:\s*var\(--md-sys-shape-corner-full\)/);

  // Panel de carga.
  assert.match(css, /min-inline-size:\s*min\(240px,\s*100%\)/);
  assert.match(css, /max-inline-size:\s*100%/);
  assert.match(css, /padding:\s*var\(--space-6\)\s+var\(--space-5\)/);
  assert.match(css, /gap:\s*var\(--space-3\)/);
  assert.match(css, /border-radius:\s*var\(--md-sys-shape-corner-extra-large\)/);
  assert.match(css, /background:\s*var\(--md-sys-color-surface-container-high\)/);
  assert.match(css, /color:\s*var\(--md-sys-color-on-surface-variant\)/);
  assert.match(css, /max-inline-size:\s*32ch/);
  assert.match(css, /overflow-wrap:\s*anywhere/);
  assert.match(css, /text-wrap:\s*balance/);

  // Movimiento y movimiento reducido.
  assert.match(
    css,
    /animation:\s*m3-loading-indicator-morph\s+var\(--m3-loading-indicator-cycle\)\s+linear\s+infinite/,
  );
  assert.match(
    css,
    /@media \(prefers-reduced-motion: reduce\)\s*\{[\s\S]*?\.m3-loading-indicator__arc\s*\{[^}]*rotate:\s*0deg;[^}]*animation:\s*m3-loading-indicator-pulse\s+calc\(var\(--m3-loading-indicator-cycle\)\s*\*\s*1\.5\)\s+ease-in-out\s+infinite\s*!important/s,
  );
  assert.match(css, /@keyframes m3-loading-indicator-pulse\s*\{[\s\S]*?opacity:\s*0\.75;[\s\S]*?opacity:\s*1;/);

  // Alto contraste y ocultamiento.
  assert.match(
    css,
    /@media \(forced-colors: active\)\s*\{[\s\S]*?\.m3-loading-indicator__arc\s*\{\s*fill:\s*Highlight;/s,
  );
  assert.match(
    css,
    /@media \(forced-colors: active\)\s*\{[\s\S]*?\.m3-loading-indicator--contained\s*\{[^}]*border:\s*1px solid CanvasText;[^}]*background:\s*Canvas;/s,
  );
  assert.match(
    css,
    /@media \(forced-colors: active\)\s*\{[\s\S]*?\.m3-loading-indicator--panel\s*\{[^}]*border:\s*1px solid CanvasText;[^}]*background:\s*Canvas;/s,
  );
  assert.match(
    css,
    /@media \(forced-colors: active\)\s*\{[\s\S]*?\.m3-loading-indicator__label\s*\{\s*color:\s*CanvasText;/s,
  );
  assert.match(
    css,
    /\.m3-loading-indicator\[hidden\]\s*\{\s*display:\s*none;/,
  );
});

test("el preview demuestra usos embebidos, hidden y cifras de contraste correctas", () => {
  assert.match(html, /id="pv-loading-button"/);
  assert.match(
    html,
    /class="m3-loading-indicator"\s+aria-hidden="true"\s+style="--m3-loading-indicator-size:\s*24px;\s*--m3-loading-indicator-color:\s*currentColor"/,
  );
  assert.match(html, /aria-hidden="true"<\/code>\s+para no duplicar el nombre/);
  assert.match(html, /id="pv-loading-hidden"/);
  assert.match(html, /id="pv-loading-hidden"[\s\S]*?hidden/);
  assert.match(html, /13,1:1 en oscuro y 6,1:1 en claro/);
  assert.match(html, /7,2:1 en oscuro y 6,1:1 en claro/);
  assert.match(html, /Sobre contenido · 7,2:1/);
  assert.match(html, /CanvasText<\/code>\s+con el paquete\s+completo/);
});

test("todo el marcado del preview conserva el contrato accesible y decorativo", () => {
  const roots = [
    ...html.matchAll(/class="m3-loading-indicator(?:\s[^"]*)?"([^>]*)>/g),
  ];
  assert.ok(roots.length >= 10, "faltan casos de loading en el preview");
  for (const [tag, attributes] of roots) {
    if (tag.includes("--panel")) {
      assert.match(attributes, /role="status"/, `panel sin status: ${tag}`);
      assert.doesNotMatch(
        attributes,
        /role="progressbar"/,
        `panel con rol duplicado: ${tag}`,
      );
    } else if (/aria-hidden="true"/.test(attributes)) {
      assert.doesNotMatch(
        attributes,
        /role="progressbar"|aria-label=/,
        `indicador decorativo expuesto aparte: ${tag}`,
      );
    } else {
      assert.match(
        attributes,
        /aria-label="[^"]+"/,
        `indicador sin nombre accesible: ${tag}`,
      );
      assert.doesNotMatch(
        attributes,
        /aria-valuenow|aria-valuetext/,
        `indicador indeterminado con valor: ${tag}`,
      );
    }
  }
  const shapes = [...html.matchAll(/class="m3-loading-indicator__shape"([^>]*)>/g)];
  assert.ok(shapes.length >= 10);
  for (const [, attributes] of shapes) {
    assert.match(attributes, /aria-hidden="true"/);
  }
  const svgs = [...html.matchAll(/<svg class="m3-loading-indicator__ring"([^>]*)>/g)];
  assert.ok(svgs.length >= 10);
  for (const [, attributes] of svgs) {
    assert.match(attributes, /viewBox="0 0 38 38"/);
    assert.match(attributes, /focusable="false"/);
  }
});
