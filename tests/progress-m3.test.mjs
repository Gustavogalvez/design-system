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

test("el lineal se encoge en contenedores estrechos sin desbordar", () => {
  assert.match(
    css,
    /\.m3-progress--linear\s*\{[^}]*display:\s*grid;[^}]*inline-size:\s*100%;[^}]*padding-inline:\s*var\(--m3-progress-inset\);[^}]*box-sizing:\s*border-box;[^}]*min-inline-size:\s*0;/s,
  );
});

test("la preview demuestra RTL en lineal y circular y conserva el papel de cada variante", () => {
  const rtlStart = html.indexOf('class="pv-demo" dir="rtl"');
  assert.ok(rtlStart > -1, "falta una demo RTL en el preview de progress");
  const rtlSection = html.slice(
    html.lastIndexOf("<section", rtlStart),
    html.indexOf("</section>", rtlStart),
  );
  assert.match(rtlSection, /id="pv-rtl-linear-25"/);
  assert.match(rtlSection, /id="pv-rtl-wavy-60"/);
  assert.match(rtlSection, /id="pv-rtl-linear-ind"/);
  assert.match(rtlSection, /id="pv-rtl-circular-60"/);
  assert.match(rtlSection, /lang="ar"/);
  assert.match(rtlSection, /m3-progress--linear m3-progress--wavy/);
  // El circular no se espeja: no lleva propiedades direccionales.
  assert.match(rtlSection, /class="m3-progress m3-progress--circular"/);
  assert.match(html, /El lineal se refleja con propiedades lógicas/);
});

test("la preview muestra el wavy circular de 8 dp con caja de 48 dp y 9 ondas", () => {
  assert.match(
    html,
    /id="pv-wavy-thick-circular"[\s\S]*?class="m3-progress m3-progress--circular m3-progress--wavy"/,
  );
  assert.match(
    html,
    /class="m3-progress m3-progress--circular m3-progress--wavy"\s+id="pv-wavy-thick-circular"\s+style="--m3-progress-thickness: 8px; --m3-progress-value: 60"/,
  );
  assert.match(html, /id="pv-wavy-thick-circular-progress"/);
  assert.match(html, /Ondulado de 8 dp/);
});

test("variables, estados y geometría siguen la guía sin romper el contrato", () => {
  assert.match(css, /--m3-progress-size:\s*40px/);
  assert.match(css, /--m3-progress-thickness:\s*4px/);
  assert.match(css, /--m3-progress-value:\s*0/);
  assert.match(css, /--m3-progress-inset:\s*var\(--space-1\)/);
  assert.match(
    css,
    /--m3-progress-active-color:\s*var\(--md-sys-color-primary\)/,
  );
  assert.match(
    css,
    /--m3-progress-track-color:\s*var\(--md-sys-color-secondary-container\)/,
  );
  assert.match(
    css,
    /--m3-progress-stop-color:\s*var\(--m3-progress-active-color\)/,
  );
  assert.match(css, /--m3-progress-cycle:\s*calc\(var\(--md-sys-motion-duration-long\) \* 4\)/);
  assert.match(
    css,
    /\.m3-progress--disabled,\s*\.m3-progress\[aria-disabled="true"\],\s*\.m3-progress:has\(\.m3-progress__bar\[aria-disabled="true"\]\)\s*\{\s*opacity:\s*0\.38;/s,
  );
  assert.match(css, /\.m3-progress\[hidden\]\s*\{\s*display:\s*none;/);
  // El rango 24–240 del circular es responsabilidad del consumidor (documentado).
  assert.match(css, /--m3-progress-size: 48px;/);
});
