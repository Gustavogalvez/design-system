import { expect, test } from "@playwright/test";

// M-04: el ejemplo rico abierto por CSS (`--open`) se sale del viewport en
// WebKit a 390 px porque la celda queda a la derecha del escenario. Es un
// estado estático de la demo; el behavior sí recoloca. En móvil el escenario
// apila las celdas y el ancla queda centrada.
test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });

test("tooltip rico estático: cabe entero de 320 a 600", async ({ page }) => {
  await page.goto("/preview/tooltip.html", { waitUntil: "networkidle" });
  const tooltip = page.locator("#tt-rico-open");

  for (const width of [320, 360, 390, 430, 480, 481, 490, 500, 505]) {
    await page.setViewportSize({ width, height: 844 });
    await page.waitForTimeout(150);
    await tooltip.scrollIntoViewIfNeeded();
    const geometry = await tooltip.evaluate((element) => {
      const rect = element.getBoundingClientRect();
      const style = getComputedStyle(element);
      let clippedPx = 0;
      for (let node = element.parentElement; node; node = node.parentElement) {
        const nodeStyle = getComputedStyle(node);
        if (!["hidden", "clip"].includes(nodeStyle.overflowX)) continue;
        const nodeRect = node.getBoundingClientRect();
        clippedPx = Math.max(
          clippedPx,
          nodeRect.left - rect.left,
          rect.right - nodeRect.right,
        );
      }
      return {
        left: rect.left,
        right: rect.right,
        top: rect.top,
        bottom: rect.bottom,
        visibility: style.visibility,
        opacity: style.opacity,
        clippedPx,
        scrollWidth: document.documentElement.scrollWidth,
        clientWidth: document.documentElement.clientWidth,
        innerHeight: window.innerHeight,
      };
    });
    expect(geometry.visibility, `${width}px ${JSON.stringify(geometry)}`).toBe(
      "visible",
    );
    expect(geometry.opacity, `${width}px ${JSON.stringify(geometry)}`).toBe("1");
    expect(geometry.left, `${width}px ${JSON.stringify(geometry)}`).toBeGreaterThanOrEqual(-1);
    expect(geometry.right, `${width}px ${JSON.stringify(geometry)}`).toBeLessThanOrEqual(
      geometry.clientWidth + 1,
    );
    expect(geometry.top, `${width}px ${JSON.stringify(geometry)}`).toBeGreaterThanOrEqual(-1);
    expect(geometry.bottom, `${width}px ${JSON.stringify(geometry)}`).toBeLessThanOrEqual(
      geometry.innerHeight + 1,
    );
    expect(geometry.clippedPx, `${width}px ${JSON.stringify(geometry)}`).toBeLessThanOrEqual(
      0.5,
    );
    expect(geometry.scrollWidth, `${width}px ${JSON.stringify(geometry)}`).toBeLessThanOrEqual(
      geometry.clientWidth + 1,
    );
  }

  // A 600 px el escenario vuelve a su fila de escritorio y la burbuja sigue
  // dentro: la regla móvil no se filtra.
  await page.setViewportSize({ width: 600, height: 900 });
  await page.waitForTimeout(150);
  await tooltip.scrollIntoViewIfNeeded();
  const desktop = await tooltip.evaluate((element) => {
    const rect = element.getBoundingClientRect();
    return {
      right: rect.right,
      clientWidth: document.documentElement.clientWidth,
      stageDirection: getComputedStyle(element.closest(".stage")).flexDirection,
    };
  });
  expect(desktop.stageDirection).toBe("row");
  expect(desktop.right).toBeLessThanOrEqual(desktop.clientWidth + 1);
});
