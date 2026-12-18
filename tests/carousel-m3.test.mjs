import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const read = (path) =>
  readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

const carousel = read("src/components/carousel.css");
const preview = read("preview/carousel.html");
const behavior = read("src/behaviors/carousel.js");
const types = read("src/behaviors/carousel.d.ts");

function rule(source, selector) {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return (
    source.match(
      new RegExp(`(?:^|\\n)\\s*${escaped}\\s*\\{([^}]*)\\}`, "s"),
    )?.[1] ?? ""
  );
}

test("Carousel: «Ver todo» se alinea al borde final con 4 dp y admite inicio", () => {
  const footer = rule(carousel, ".m3-carousel__footer");
  assert.match(footer, /justify-content:\s*flex-end;/);
  assert.match(footer, /padding-block-start:\s*var\(--space-1\);/);
  assert.match(
    footer,
    /padding-inline:\s*var\(--m3-carousel-padding-inline,\s*var\(--space-4\)\)\s+var\(--space-1\);/,
  );
  const start = rule(carousel, ".m3-carousel__footer--start");
  assert.match(start, /justify-content:\s*flex-start;/);
  assert.match(
    start,
    /padding-inline:\s*var\(--m3-carousel-padding-inline,\s*var\(--space-4\)\);/,
  );
});

test("Carousel: movimiento reducido lleva el scroller a los bordes sin padding lateral", () => {
  const reduced = carousel.slice(
    carousel.indexOf("@media (prefers-reduced-motion: reduce)"),
  );
  const scroller = rule(reduced, ".m3-carousel__scroller");
  assert.match(scroller, /scroll-behavior:\s*auto;/);
  assert.match(scroller, /padding-inline:\s*0;/);
  assert.match(scroller, /scroll-padding-inline:\s*0;/);
  assert.match(reduced, /\.m3-carousel__link:active\s*\{[^}]*transform:\s*none/s);
});

test("Carousel: snap configurable; uncontained y multi-aspecto usan desplazamiento libre", () => {
  assert.match(carousel, /--m3-carousel-snap-type:\s*x mandatory;/);
  const scroller = rule(carousel, ".m3-carousel__scroller");
  assert.match(scroller, /scroll-snap-type:\s*var\(--m3-carousel-snap-type\);/);
  assert.match(
    rule(carousel, ".m3-carousel--uncontained"),
    /--m3-carousel-snap-type:\s*none;/,
  );
  assert.match(
    rule(carousel, ".m3-carousel--multi-aspect"),
    /--m3-carousel-snap-type:\s*none;/,
  );
  assert.doesNotMatch(
    rule(carousel, ".m3-carousel--uncontained .m3-carousel__scroller"),
    /scroll-snap-type:\s*x proximity/,
  );
});

test("Carousel: pantalla completa es vertical, con separación de 16 dp", () => {
  const full = rule(carousel, ".m3-carousel--full-screen");
  assert.match(full, /--m3-carousel-snap-type:\s*y mandatory;/);
  assert.match(full, /--m3-carousel-gap:\s*var\(--space-4\);/);
  const scroller = rule(
    carousel,
    ".m3-carousel--full-screen .m3-carousel__scroller",
  );
  assert.match(scroller, /flex-direction:\s*column;/);
  assert.match(scroller, /overflow-x:\s*hidden;/);
  assert.match(scroller, /overflow-y:\s*auto;/);
  assert.match(scroller, /padding:\s*0;/);
  assert.match(scroller, /scroll-padding-block:\s*0;/);
});

test("Carousel: el elemento pequeño tiene ancho dinámico entre 48 y 56", () => {
  assert.match(
    carousel,
    /--m3-carousel-small-size:\s*clamp\(48px,\s*14\.74%,\s*56px\);/,
  );
});

test("Carousel: los puntos tienen anillo de foco visible y alto contraste", () => {
  const focus = rule(carousel, ".m3-carousel__dot:focus-visible");
  assert.match(focus, /outline:\s*3px solid var\(--md-sys-color-primary\);/);
  assert.match(focus, /outline-offset:\s*-3px;/);
  const forced = carousel.slice(
    carousel.lastIndexOf("@media (forced-colors: active)"),
  );
  assert.match(
    forced,
    /\.m3-carousel__link:focus-visible,\s*\.m3-carousel__control:focus-visible,\s*\.m3-carousel__dot:focus-visible\s*\{[^}]*outline-color:\s*Highlight/s,
  );
});

test("Carousel: prefers-contrast refuerza borde y anillo", () => {
  const contrast = carousel.slice(
    carousel.indexOf("@media (prefers-contrast: more)"),
  );
  assert.match(contrast, /\.m3-carousel__item\s*\{[^}]*outline:/s);
  assert.match(
    contrast,
    /\.m3-carousel__link:focus-visible,\s*\.m3-carousel__control:focus-visible,\s*\.m3-carousel__dot:focus-visible,\s*\.m3-carousel__scroller:focus-visible\s*\{[^}]*outline-width:\s*4px/s,
  );
});

test("Carousel: estados deshabilitados no escalan al pulsar y cubren :disabled", () => {
  assert.match(
    carousel,
    /\.m3-carousel__link\[aria-disabled="true"\]:active,\s*\.m3-carousel__link:disabled:active,\s*\.m3-carousel__item\[aria-disabled="true"\]\s+\.m3-carousel__link:active\s*\{[^}]*transform:\s*none;/s,
  );
  assert.match(
    carousel,
    /\.m3-carousel__control\[aria-disabled="true"\],\s*\.m3-carousel__control:disabled\s*\{[^}]*opacity:\s*0\.38;/s,
  );
});

test("Carousel: full-screen usa parallax vertical por el eje block", () => {
  const parallax = carousel.slice(
    carousel.indexOf("@supports (animation-timeline: view())"),
  );
  assert.match(
    parallax,
    /\.m3-carousel--full-screen\s+\.m3-carousel__media\s*\{[^}]*animation-name:\s*m3-carousel-parallax-block;[^}]*animation-timeline:\s*view\(block\);/s,
  );
  assert.match(
    parallax,
    /\.m3-carousel--full-screen\s+\.m3-carousel__media:dir\(rtl\)\s*\{[^}]*animation-direction:\s*normal;/s,
  );
  assert.match(
    carousel,
    /@keyframes m3-carousel-parallax-block\s*\{\s*from\s*\{[^}]*translate:\s*0 -3%;[^}]*\}\s*to\s*\{[^}]*translate:\s*0 3%;/s,
  );
});

test("Carousel: el behavior anuncia la posición, navega con flechas e intercepta puntos", () => {
  assert.match(types, /flechas/);
  assert.match(types, /posición/);
  assert.match(behavior, /ArrowRight/);
  assert.match(behavior, /ArrowDown/);
  assert.match(behavior, /m3-carousel__position/);
  assert.match(behavior, /pushState/);
});

test("Carousel: la preview usa el botón Ver todo y refleja full-screen vertical", () => {
  assert.match(
    preview,
    /class="m3-carousel__footer"[\s\S]*?class="m3-button m3-button--text"/,
  );
  assert.match(
    preview,
    /<div\s+class="m3-carousel__footer m3-carousel__footer--start"/,
  );
  assert.match(preview, /vertical/i);
});
