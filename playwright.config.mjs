import { defineConfig } from "@playwright/test";

// Las capturas pixel a pixel son una puerta local en Chromium: el rasterizado
// del runner de GitHub (fontconfig distinto) no reproduce la base de Debian.
// CI ejecuta comportamiento y axe en los tres motores; el proyecto
// chromium-visual (capturas) queda fuera de test:ci. Ver README.

export default defineConfig({
  testDir: "./tests/visual",
  testMatch: "**/*.spec.mjs",
  fullyParallel: true,
  workers: process.env.CI ? 4 : undefined,
  retries: 0,
  reporter: process.env.CI ? "dot" : "list",
  snapshotPathTemplate:
    "{testDir}/__screenshots__/{projectName}/{testFileName}/{arg}{ext}",
  use: {
    baseURL: "http://127.0.0.1:8091",
    viewport: { width: 600, height: 900 },
    deviceScaleFactor: 1,
    colorScheme: "dark",
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  expect: {
    toHaveScreenshot: {
      maxDiffPixelRatio: 0.001,
      maxDiffPixels: 20,
      threshold: 0.03,
      animations: "disabled",
      caret: "hide",
      scale: "css",
    },
  },
  webServer: {
    command: "python3 -m http.server 8091",
    url: "http://127.0.0.1:8091/preview/visual.html",
    reuseExistingServer: !process.env.CI,
    timeout: 15_000,
  },
  // Las capturas pixel a pixel siguen siendo el contrato de Chromium: fuentes
  // y antialiasing cambian por motor. El comportamiento y la geometría se
  // verifican en los tres.
  projects: [
    {
      name: "chromium",
      use: { browserName: "chromium" },
      testMatch: [
        "**/time-scroll.spec.mjs",
        "**/a11y.spec.mjs",
        "**/a11y-overlays.spec.mjs",
        "**/preview-a11y.spec.mjs",
        "**/preview-m3.spec.mjs",
        "**/preview-redesign.spec.mjs",
        "**/drag-handle.spec.mjs",
        "**/contrast.spec.mjs",
        "**/dialog-scroll.spec.mjs",
        "**/behaviors.spec.mjs",
        "**/local-fonts.spec.mjs",
        "**/forms.spec.mjs",
        "**/reflow.spec.mjs",
        "**/mobile.spec.mjs",
        "**/tooltip-touch.spec.mjs",
        "**/tooltip-static.spec.mjs",
        "**/bottom-sheet-drag.spec.mjs",
        "**/snackbar-behavior.spec.mjs",
        "**/tabs-scroll.spec.mjs",
        "**/navigation-bar-clamp.spec.mjs",
        "**/menu-submenu.spec.mjs",
        "**/carousel-behavior.spec.mjs",
        "**/split-button.spec.mjs",
        "**/density.spec.mjs",
        "**/bottom-app-bar.spec.mjs",
        "**/behavior-coverage.spec.mjs",
        "**/layout.spec.mjs",
        "**/foundations.spec.mjs",
      ],
    },
    {
      name: "chromium-visual",
      use: { browserName: "chromium" },
      testMatch: [
        "**/visual.spec.mjs",
        "**/shapes.spec.mjs",
        "**/contrast-visual.spec.mjs",
        "**/time-picker-visual.spec.mjs",
      ],
    },
    {
      name: "firefox",
      use: { browserName: "firefox" },
      testMatch: [
        "**/time-scroll.spec.mjs",
        "**/dialog-scroll.spec.mjs",
        "**/bottom-sheet-drag.spec.mjs",
        "**/snackbar-behavior.spec.mjs",
        "**/split-button.spec.mjs",
        "**/density.spec.mjs",
        "**/bottom-app-bar.spec.mjs",
        "**/menu-submenu.spec.mjs",
        "**/carousel-behavior.spec.mjs",
        "**/behavior-coverage.spec.mjs",
        "**/layout.spec.mjs",
        "**/foundations.spec.mjs",
        "**/preview-redesign.spec.mjs",
      ],
    },
    {
      name: "webkit",
      use: { browserName: "webkit" },
      testMatch: [
        "**/time-scroll.spec.mjs",
        "**/dialog-scroll.spec.mjs",
        "**/a11y.spec.mjs",
        "**/mobile.spec.mjs",
        "**/tooltip-touch.spec.mjs",
        "**/tooltip-static.spec.mjs",
        "**/bottom-sheet-drag.spec.mjs",
        "**/snackbar-behavior.spec.mjs",
        "**/tabs-scroll.spec.mjs",
        "**/navigation-bar-clamp.spec.mjs",
        "**/menu-submenu.spec.mjs",
        "**/carousel-behavior.spec.mjs",
        "**/split-button.spec.mjs",
        "**/density.spec.mjs",
        "**/bottom-app-bar.spec.mjs",
        "**/behavior-coverage.spec.mjs",
        "**/layout.spec.mjs",
        "**/foundations.spec.mjs",
        "**/preview-redesign.spec.mjs",
      ],
    },
  ],
});
