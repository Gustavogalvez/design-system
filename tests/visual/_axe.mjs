import AxeBuilder from "@axe-core/playwright";
import { expect } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";
import { AXE_RULES, AXE_TAGS, annexEntry, annexSlug } from "./_axe-annex.mjs";

/* Anexo de revisión manual: gitignored (`ds-reports/`). Una página por
   fichero para que Chromium y WebKit no se pisen. */
export const ANNEX_DIR = "ds-reports/axe-annex";

/** @param {ReturnType<typeof annexEntry>} entry */
export function writeAnnex(entry, dir = ANNEX_DIR) {
  const target = path.join(dir, entry.project, `${entry.page}.json`);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, `${JSON.stringify(entry, null, 2)}\n`);
}

function describeViolations(results) {
  return results.violations.map((violation) => ({
    id: violation.id,
    impact: violation.impact,
    nodes: violation.nodes.map((node) => node.target.join(" ")).slice(0, 5),
  }));
}

/**
 * Falla con cualquier violación WCAG 2.1/2.2 A/AA o best-practice (incluida
 * `target-size`). Si se pasa `testInfo`, deja el anexo de la página con las
 * violaciones y los `incomplete`.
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

  expect(describeViolations(results)).toEqual([]);
}
