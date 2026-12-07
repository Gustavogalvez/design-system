/**
 * Piezas puras del bloqueo de axe: etiquetas, separación por impacto y el
 * anexo que se escribe para revisar los `incomplete`. Se mantienen sin
 * navegador para poder probarlas con `node --test`.
 */

/* WCAG 2.1, 2.2 y best-practice. En axe 4.14 el tag 2.2 solo aporta
   `target-size`, que viene deshabilitada por defecto; hay que activarla a
   mano. Las reglas best-practice (roles y landmarks) también se ejecutan y
   bloquean: las previews son documentación publicada. */
export const AXE_TAGS = [
  "wcag2a",
  "wcag2aa",
  "wcag21a",
  "wcag21aa",
  "wcag22a",
  "wcag22aa",
  "best-practice",
];

export const AXE_RULES = { "target-size": { enabled: true } };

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
 * Anexo de una página: todas las violaciones (se bloquea con cualquiera) y
 * todos los `incomplete`.
 *
 * @param {{violations?: Array<object>, incomplete?: Array<object>}} results
 * @param {{project?: string, page?: string, url?: string}} [meta]
 */
export function annexEntry(
  results = {},
  { project = "sin-proyecto", page = "sin-pagina", url = "" } = {},
) {
  return {
    project,
    page,
    url,
    violations: (results.violations ?? []).map(ruleEntry),
    incomplete: (results.incomplete ?? []).map(ruleEntry),
  };
}
