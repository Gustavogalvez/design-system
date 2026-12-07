/**
 * Presupuesto de empaquetado. Las funciones puras viven aquí para poder
 * probarlas con `node --test`; el CLI se ejecuta con `npm run size`.
 */
import { execFileSync } from "node:child_process";
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";

export const BUDGETS = {
  cssGzip: 200 * 1024,
  jsGzip: 75 * 1024,
  packSize: 400 * 1024,
  unpackedSize: 1.5 * 1024 * 1024,
};

/** Sigue los `@import` de un CSS y devuelve todos los ficheros una vez. */
export function cssFiles(entry) {
  const seen = new Set();
  const files = [];
  const walk = (file) => {
    const resolved = path.resolve(file);
    if (seen.has(resolved)) return;
    seen.add(resolved);
    files.push(resolved);
    const text = readFileSync(resolved, "utf8");
    for (const match of text.matchAll(/@import\s+"([^"]+)"/g)) {
      walk(path.resolve(path.dirname(resolved), match[1]));
    }
  };
  walk(entry);
  return files;
}

/** Tamaño gzip de una lista de ficheros. */
export function gzipSize(files) {
  const data = Buffer.concat(files.map((file) => readFileSync(file)));
  return gzipSync(data, { level: 9 }).length;
}

/** Los módulos de behavior (solo `.js`, sin los `.d.ts`). */
export function behaviorFiles(directory) {
  return readdirSync(directory)
    .filter((file) => file.endsWith(".js"))
    .map((file) => path.join(directory, file));
}

/** Datos del tarball que publicaría npm (`npm pack --dry-run --json`). */
export function packStats() {
  const output = execFileSync("npm", ["pack", "--dry-run", "--json"], {
    encoding: "utf8",
    stdio: ["ignore", "pipe", "ignore"],
  });
  const [pack] = JSON.parse(output);
  return {
    size: pack.size,
    unpackedSize: pack.unpackedSize,
    fileCount: pack.entryCount,
  };
}

export function checkSize(root = fileURLToPath(new URL("../", import.meta.url))) {
  const css = cssFiles(path.join(root, "src/index.css"));
  const js = behaviorFiles(path.join(root, "src/behaviors"));
  const cssGzip = gzipSize(css);
  const jsGzip = gzipSize(js);
  const pack = packStats();
  const fallos = [];
  if (cssGzip > BUDGETS.cssGzip) fallos.push("CSS");
  if (jsGzip > BUDGETS.jsGzip) fallos.push("JS");
  if (pack.size > BUDGETS.packSize) fallos.push("tarball");
  if (pack.unpackedSize > BUDGETS.unpackedSize) fallos.push("desempaquetado");
  return {
    css: { size: cssGzip, budget: BUDGETS.cssGzip, files: css.length },
    js: { size: jsGzip, budget: BUDGETS.jsGzip, files: js.length },
    pack,
    fallos,
  };
}

const kib = (bytes) => `${(bytes / 1024).toFixed(1)} KiB`;

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { css, js, pack, fallos } = checkSize();
  console.log(`CSS ${kib(css.size)} / ${kib(css.budget)} (${css.files} ficheros)`);
  console.log(`JS  ${kib(js.size)} / ${kib(js.budget)} (${js.files} ficheros)`);
  console.log(
    `npm ${kib(pack.size)} / ${kib(BUDGETS.packSize)} · ${kib(
      pack.unpackedSize,
    )} / ${kib(BUDGETS.unpackedSize)} (${pack.fileCount} ficheros)`,
  );
  if (fallos.length > 0) {
    console.error(`Presupuesto excedido: ${fallos.join(", ")}`);
    process.exit(1);
  }
}
