import { existsSync } from "node:fs";
import { chromium } from "@playwright/test";

/** `true` si Playwright tiene un Chromium ejecutable en este entorno. */
export function hasChromium() {
  try {
    const executable = chromium.executablePath();
    return Boolean(executable && existsSync(executable));
  } catch {
    return false;
  }
}

/**
 * Envuelve `test` de `node:test` para omitir los casos que necesitan Chromium
 * cuando el navegador no está instalado (p. ej. el job unitario sin browsers).
 * @param {typeof import("node:test").test} test
 */
export function createBrowserTest(test) {
  const skip = hasChromium()
    ? false
    : "Chromium no instalado (ejecuta npx playwright install chromium)";
  return (name, optionsOrFn, fn) => {
    if (typeof optionsOrFn === "function") {
      return test(name, { skip }, optionsOrFn);
    }
    return test(
      name,
      { ...optionsOrFn, skip: optionsOrFn.skip ?? skip },
      fn,
    );
  };
}
