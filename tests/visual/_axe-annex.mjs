/**
 * Piezas puras del bloqueo de axe: etiquetas WCAG, separación de violaciones
 * y el anexo que se escribe para revisar los `incomplete`. Se mantienen sin
 * navegador para poder probarlas con `node --test`.
 */

/* WCAG 2.1 y 2.2. En axe 4.14 el tag 2.2 solo aporta `target-size`, que viene
   deshabilitada por defecto; hay que activarla a mano. */
export const AXE_TAGS = [
  "wcag2a",
  "wcag2aa",
  "wcag21a",
  "wcag21aa",
  "wcag22a",
  "wcag22aa",
];

export const AXE_RULES = { "target-size": { enabled: true } };

const BLOCKING_IMPACTS = new Set(["serious", "critical"]);

/** @param {Array<{impact?: string}>} violations */
export function blockingViolations(violations = []) {
  return violations.filter((violation) =>
    BLOCKING_IMPACTS.has(violation.impact),
  );
}

/** @param {Array<{impact?: string}>} violations */
export function nonBlockingViolations(violations = []) {
  return violations.filter(
    (violation) => !BLOCKING_IMPACTS.has(violation.impact),
  );
}

/** Nombre de fichero estable para el anexo. @param {string} text */
export function annexSlug(text = "pagina") {
  return (
    text
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 80) || "pagina"
  );
}

function ruleEntry(rule) {
  return {
    id: rule.id,
    impact: rule.impact,
    help: rule.help,
    nodes: rule.nodes.map((node) => ({
      target: node.target.join(" "),
      html: String(node.html ?? "").slice(0, 300),
      summary: String(node.failureSummary ?? "").slice(0, 300),
    })),
  };
}

/**
 * Anexo de una página: todos los `incomplete` y las violaciones que no
 * bloquean (minor/moderate). Las blocking ya las cubre la aserción.
 */
export function annexEntry(
  results = {},
  { project = "sin-proyecto", page = "sin-pagina", url = "" } = {},
) {
  return {
    project,
    page,
    url,
    incomplete: (results.incomplete ?? []).map(ruleEntry),
    nonBlocking: nonBlockingViolations(results.violations).map(ruleEntry),
  };
}
