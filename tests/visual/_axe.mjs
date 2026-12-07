import AxeBuilder from "@axe-core/playwright";
import { expect } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";
import {
  AXE_RULES,
  AXE_TAGS,
  annexEntry,
  annexSlug,
  blockingViolations,
} from "./_axe-annex.mjs";

/* Anexo de revisión manual: gitignored (`ds-reports/`). Una página por
   fichero para que Chromium y WebKit no se pisen. */
export const ANNEX_DIR = "ds-reports/axe-annex";

/** @param {ReturnType<typeof annexEntry>} entry */
export function writeAnnex(entry, dir = ANNEX_DIR) {
  const target = path.join(dir, entry.project, `${entry.page}.json`);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, `${JSON.stringify(entry, null, 2)}\n`);
}

/**
 * Falla con violaciones WCAG 2.1/2.2 A/AA serious o critical, y con cualquier
 * `target-size` (2.2 AA). Si se pasa `testInfo`, deja el anexo de la página
 * con los `incomplete` y las violaciones minor/moderate.
 *
 * @param {import("@playwright/test").Page} page
 * @param {import("@playwright/test").TestInfo} [testInfo]
 */
export async function expectNoSeriousViolations(page, testInfo) {
  const results = await new AxeBuilder({ page })
    .withTags(AXE_TAGS)
    .options({ rules: AXE_RULES })
    .analyze();

  if (testInfo) {
    writeAnnex(
      annexEntry(results, {
        project: testInfo.project.name,
        page: annexSlug(testInfo.title),
        url: page.url(),
      }),
    );
  }

  expect(
    blockingViolations(results.violations).map((violation) => ({
      id: violation.id,
      impact: violation.impact,
      nodes: violation.nodes.map((node) => node.target.join(" ")).slice(0, 5),
    })),
  ).toEqual([]);

  /* `target-size` es la única regla 2.2 de axe 4.14; se exige explícita para
     que el tag no quede vacío si una versión futura la cambia de impacto. */
  expect(
    results.violations
      .filter((violation) => violation.id === "target-size")
      .map((violation) => violation.nodes.map((node) => node.target.join(" "))),
  ).toEqual([]);
}
