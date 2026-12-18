/**
 * Presupuesto de empaquetado. Las funciones puras viven aquí para poder
 * probarlas con `node --test`; el CLI se ejecuta con `npm run size`.
 */
import { execFileSync } from "node:child_process";
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";

/* Presupuestos revisados (Unreleased) tras el refinamiento M3 Expressive de los
 * 37 componentes: margen de ~4–7 % sobre el tamaño medido tras la revisión. */
export const BUDGETS = {
  cssGzip: 240 * 1024,
  jsGzip: 116 * 1024,
  packSize: 450 * 1024,
  unpackedSize: 1.75 * 1024 * 1024,
};

const IMPORT =
  /@import\s+(?:url\(\s*)?(?:"([^"]+)"|'([^']+)'|([^"')\s;]+))\s*\)?/gi;

/** Sigue los `@import` de un CSS (comillas simples o dobles, `url()`, sin
 * comentarios) y devuelve todos los ficheros una vez. */
export function cssFiles(entry) {
  const seen = new Set();
  const files = [];
  const walk = (file) => {
    const resolved = path.resolve(file);
    if (seen.has(resolved)) return;
    seen.add(resolved);
    files.push(resolved);
    const text = readFileSync(resolved, "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
    for (const match of text.matchAll(IMPORT)) {
      const spec = match[1] ?? match[2] ?? match[3];
      if (/^[a-z]+:|^\/\//i.test(spec)) continue;
      walk(path.resolve(path.dirname(resolved), spec));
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
export function packStats(root = process.cwd()) {
  const output = execFileSync("npm", ["pack", "--dry-run", "--json"], {
    cwd: root,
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

/** Compara las medidas con los límites y devuelve los que se superan. */
export function evaluateBudget({
  cssGzip,
  jsGzip,
  pack,
  budgets = BUDGETS,
}) {
  const limits = { ...BUDGETS, ...budgets };
  const fallos = [];
  if (cssGzip > limits.cssGzip) fallos.push("CSS");
  if (jsGzip > limits.jsGzip) fallos.push("JS");
  if (pack.size > limits.packSize) fallos.push("tarball");
  if (pack.unpackedSize > limits.unpackedSize) fallos.push("desempaquetado");
  return fallos;
}

export function checkSize({
  root = fileURLToPath(new URL("../", import.meta.url)),
  budgets = BUDGETS,
  pack = null,
} = {}) {
  const limits = { ...BUDGETS, ...budgets };
  const css = cssFiles(path.join(root, "src/index.css"));
  const js = behaviorFiles(path.join(root, "src/behaviors"));
  const cssGzip = gzipSize(css);
  const jsGzip = gzipSize(js);
  const stats = pack ?? packStats(root);
  const fallos = evaluateBudget({ cssGzip, jsGzip, pack: stats, budgets: limits });
  return {
    css: { size: cssGzip, budget: limits.cssGzip, files: css.length },
    js: { size: jsGzip, budget: limits.jsGzip, files: js.length },
    pack: stats,
    budgets: limits,
    fallos,
  };
}

const kib = (bytes) => `${(bytes / 1024).toFixed(1)} KiB`;

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { css, js, pack, budgets, fallos } = checkSize();
  console.log(`CSS ${kib(css.size)} / ${kib(css.budget)} (${css.files} ficheros)`);
  console.log(`JS  ${kib(js.size)} / ${kib(js.budget)} (${js.files} ficheros)`);
  console.log(
    `npm ${kib(pack.size)} / ${kib(budgets.packSize)} · ${kib(
      pack.unpackedSize,
    )} / ${kib(budgets.unpackedSize)} (${pack.fileCount} ficheros)`,
  );
  if (fallos.length > 0) {
    console.error(`Presupuesto excedido: ${fallos.join(", ")}`);
    process.exit(1);
  }
}
