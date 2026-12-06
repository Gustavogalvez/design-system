import { defineConfig } from "@playwright/test";

// El rasterizado de fuentes cambia entre la Debian local y el runner de
// GitHub (mismo Chromium, distinto fontconfig). En CI se tolera ese ruido de
// color por píxel; el número de píxeles distintos sigue acotado y en local el
// umbral permanece estricto.
const isCI = Boolean(process.env.CI);

export default defineConfig({
  testDir: "./tests/visual",
  testMatch: "**/*.spec.mjs",
  fullyParallel: false,
  workers: 1,
  retries: 0,
  reporter: "list",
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
      threshold: isCI ? 0.35 : 0.03,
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
    { name: "chromium", use: { browserName: "chromium" } },
    {
      name: "firefox",
      use: { browserName: "firefox" },
      testMatch: "**/time-scroll.spec.mjs",
    },
    {
      name: "webkit",
      use: { browserName: "webkit" },
      testMatch: "**/time-scroll.spec.mjs",
    },
  ],
});
