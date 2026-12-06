import AxeBuilder from "@axe-core/playwright";
import { expect } from "@playwright/test";

/** Falla solo con violaciones WCAG 2.1 A/AA serious o critical. */
export async function expectNoSeriousViolations(page) {
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();
  const blocking = results.violations.filter((violation) =>
    ["serious", "critical"].includes(violation.impact),
  );
  expect(
    blocking.map((violation) => ({
      id: violation.id,
      impact: violation.impact,
      nodes: violation.nodes
        .map((node) => node.target.join(" "))
        .slice(0, 5),
    })),
  ).toEqual([]);
}
