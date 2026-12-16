import { expect, test } from "@playwright/test";

test("shell: tema, API, evento y TOC aislado", async ({ page }) => {
  await page.goto("/preview/visual.html", { waitUntil: "networkidle" });
  await page.evaluate(() => {
    document.body.innerHTML = `
      <button type="button" data-pv-theme aria-label="Modo oscuro" aria-pressed="true">
        <span class="m3-icon" aria-hidden="true">light_mode</span>
      </button>
      <nav data-pv-toc aria-label="En esta página"></nav>
      <main id="qa-main"><h2>Uno</h2><h2>Dos</h2></main>`;
  });
  await page.addScriptTag({ url: "/preview/preview-shell.js" });
  const result = await page.evaluate(() => {
    const events = [];
    document.addEventListener("m3-preview-mode", (event) => {
      events.push(event.detail);
    });
    const before = window.M3Preview.getMode();
    window.M3Preview.setMode("light");
    const button = document.querySelector("[data-pv-theme]");
    const links = [...document.querySelectorAll("[data-pv-toc] a")].map((a) => ({
      text: a.textContent,
      href: a.getAttribute("href"),
    }));
    return {
      before,
      after: document.documentElement.dataset.mode,
      events,
      pressed: button.getAttribute("aria-pressed"),
      icon: button.querySelector(".m3-icon").textContent,
      links,
    };
  });
  expect(result.before).toBe("dark");
  expect(result.after).toBe("light");
  expect(result.events).toEqual([{ mode: "light" }]);
  expect(result.pressed).toBe("false");
  expect(result.icon).toBe("dark_mode");
  expect(result.links).toEqual([
    { text: "Uno", href: "#pv-seccion-1" },
    { text: "Dos", href: "#pv-seccion-2" },
  ]);
});
