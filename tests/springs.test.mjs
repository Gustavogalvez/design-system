import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import {
  SPRINGS,
  springCssLines,
  springDurationMs,
  springValueAt,
  settleTimeMs,
} from "../scripts/springs.mjs";

const tokens = readFileSync(new URL("../src/tokens.css", import.meta.url), "utf8");

test("las curvas spring se generan desde damping/stiffness de Compose", () => {
  const official = {
    expressive: {
      "spatial-fast": [0.6, 800],
      "spatial-default": [0.8, 380],
      "spatial-slow": [0.8, 200],
      "effects-fast": [1, 3800],
      "effects-default": [1, 1600],
      "effects-slow": [1, 800],
    },
    standard: {
      "spatial-fast": [0.9, 1400],
      "spatial-default": [0.9, 700],
      "spatial-slow": [0.9, 300],
      "effects-fast": [1, 3800],
      "effects-default": [1, 1600],
      "effects-slow": [1, 800],
    },
  };
  assert.equal(SPRINGS.length, 12);
  for (const spring of SPRINGS) {
    assert.deepEqual(
      [spring.damping, spring.stiffness],
      official[spring.scheme][spring.name],
      `${spring.scheme}/${spring.name}`,
    );
    assert.ok(settleTimeMs(spring) > 0);
    assert.equal(springValueAt(0, spring), 0);
    assert.ok(Math.abs(springValueAt(settleTimeMs(spring) / 1000, spring) - 1) < 0.002);
  }
});

test("las duraciones spring son los tiempos de asentamiento acordados", () => {
  const expected = {
    "expressive/spatial-fast": 360,
    "expressive/spatial-default": 440,
    "expressive/spatial-slow": 600,
    "expressive/effects-fast": 150,
    "expressive/effects-default": 230,
    "expressive/effects-slow": 330,
    "standard/spatial-fast": 230,
    "standard/spatial-default": 320,
    "standard/spatial-slow": 490,
    "standard/effects-fast": 150,
    "standard/effects-default": 230,
    "standard/effects-slow": 330,
  };
  for (const spring of SPRINGS) {
    assert.equal(
      springDurationMs(spring),
      expected[`${spring.scheme}/${spring.name}`],
      `${spring.scheme}/${spring.name}`,
    );
  }
});

test("tokens.css publica las curvas spring y conserva el fallback cubic-bezier", () => {
  const lines = springCssLines();
  assert.ok(lines.length >= 12);
  for (const line of lines) {
    assert.ok(tokens.includes(line), `falta ${line.slice(0, 60)}…`);
  }
  assert.match(tokens, /--md-sys-motion-spatial-fast: 350ms cubic-bezier/);
  assert.match(tokens, /--md-sys-motion-standard-spatial-fast: 350ms cubic-bezier/);
  assert.match(tokens, /@supports \(transition-timing-function: linear\(0, 1\)\)/);
  assert.ok(
    tokens.indexOf("@supports (transition-timing-function: linear(0, 1))") <
      tokens.indexOf('[data-motion-scheme="standard"]'),
    "el remapeo standard debe ir después del bloque @supports",
  );
});

test("el spring espacial sobresale y el de efectos no", () => {
  const spatial = SPRINGS.find((spring) => spring.name === "spatial-fast");
  const effects = SPRINGS.find((spring) => spring.name === "effects-fast");
  assert.ok(springValueAt(settleTimeMs(spatial) / 1000, spatial) <= 1.002);
  assert.ok(springValueAt(0.12, spatial) > 1, "el spring espacial debe rebasar 1");
  assert.ok(springValueAt(0.5, effects) <= 1);
});

test("la preview de movimiento demuestra spring y fallback", () => {
  const html = readFileSync(new URL("../preview/motion.html", import.meta.url), "utf8");
  assert.match(html, /data-motion-demo/);
  assert.match(html, /data-motion-replay/);
  assert.match(html, /--md-sys-motion-spring-spatial-fast/);
  assert.match(html, /--md-sys-motion-spatial-fast/);
});
