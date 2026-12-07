import assert from "node:assert/strict";
import { test } from "node:test";
import {
  AXE_RULES,
  AXE_TAGS,
  annexEntry,
  annexSlug,
  blockingViolations,
  nonBlockingViolations,
} from "./visual/_axe-annex.mjs";

const violation = (id, impact) => ({
  id,
  impact,
  help: `${id} help`,
  nodes: [{ target: [`#${id}`], html: `<div id="${id}">`, failureSummary: "x" }],
});

test("las etiquetas incluyen WCAG 2.2 y target-size queda habilitada", () => {
  assert.ok(AXE_TAGS.includes("wcag22a"));
  assert.ok(AXE_TAGS.includes("wcag22aa"));
  assert.equal(AXE_RULES["target-size"].enabled, true);
});

test("blockingViolations deja solo serious y critical", () => {
  const violations = [
    violation("serious", "serious"),
    violation("critical", "critical"),
    violation("moderate", "moderate"),
    violation("minor", "minor"),
  ];
  assert.deepEqual(
    blockingViolations(violations).map((item) => item.id),
    ["serious", "critical"],
  );
  assert.deepEqual(
    nonBlockingViolations(violations).map((item) => item.id),
    ["moderate", "minor"],
  );
});

test("annexEntry recoge incomplete y violaciones no bloqueantes", () => {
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
  assert.deepEqual(
    entry.nonBlocking.map((item) => item.id),
    ["landmark-one-main", "aria-allowed-role"],
  );
});

test("annexSlug normaliza títulos con acentos y signos", () => {
  assert.equal(
    annexSlug("sin violaciones graves · galería"),
    "sin-violaciones-graves-galeria",
  );
  assert.equal(annexSlug("  "), "pagina");
  assert.equal(annexSlug("menú: abre con foco, Escape cierra"), "menu-abre-con-foco-escape-cierra");
});
