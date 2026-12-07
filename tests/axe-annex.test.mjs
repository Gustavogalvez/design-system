import assert from "node:assert/strict";
import { test } from "node:test";
import {
  AXE_RULES,
  AXE_TAGS,
  annexEntry,
  annexSlug,
} from "./visual/_axe-annex.mjs";

const violation = (id, impact) => ({
  id,
  impact,
  help: `${id} help`,
  nodes: [{ target: [`#${id}`], html: `<div id="${id}">`, failureSummary: "x" }],
});

test("las etiquetas cubren WCAG 2.2 y best-practice, con target-size activa", () => {
  assert.ok(AXE_TAGS.includes("wcag22a"));
  assert.ok(AXE_TAGS.includes("wcag22aa"));
  assert.ok(AXE_TAGS.includes("best-practice"));
  assert.equal(AXE_RULES["target-size"].enabled, true);
});

test("annexEntry recoge todas las violaciones y todos los incomplete", () => {
  const results = {
    incomplete: [
      {
        id: "color-contrast",
        impact: "serious",
        help: "contraste",
        nodes: [
          {
            target: ["main", "#texto"],
            html: "<p id='texto'>",
            failureSummary: "fondo con gradiente",
          },
        ],
      },
    ],
    violations: [
      violation("landmark-one-main", "moderate"),
      violation("aria-allowed-role", "minor"),
      violation("serious", "serious"),
    ],
  };

  const entry = annexEntry(results, {
    project: "webkit",
    page: "galeria",
    url: "http://localhost/gallery.html",
  });

  assert.equal(entry.project, "webkit");
  assert.equal(entry.page, "galeria");
  assert.equal(entry.url, "http://localhost/gallery.html");
  assert.deepEqual(
    entry.violations.map((item) => item.id),
    ["landmark-one-main", "aria-allowed-role", "serious"],
  );
  assert.deepEqual(entry.incomplete, [
    {
      id: "color-contrast",
      impact: "serious",
      help: "contraste",
      nodes: [
        {
          target: "main #texto",
          html: "<p id='texto'>",
          summary: "fondo con gradiente",
        },
      ],
    },
  ]);
});

test("annexEntry no inventa reglas cuando no hay resultados", () => {
  assert.deepEqual(annexEntry().violations, []);
  assert.deepEqual(annexEntry().incomplete, []);
});

test("annexSlug normaliza títulos con acentos y signos", () => {
  assert.equal(
    annexSlug("sin violaciones graves · galería"),
    "sin-violaciones-graves-galeria",
  );
  assert.equal(annexSlug("  "), "pagina");
  assert.equal(
    annexSlug("menú: abre con foco, Escape cierra"),
    "menu-abre-con-foco-escape-cierra",
  );
});
