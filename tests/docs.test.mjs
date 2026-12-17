import assert from "node:assert/strict";
import {
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const ignored = new Set([
  ".git",
  "node_modules",
  "test-results",
  "ds-reports",
  "dist",
  ".worktrees",
]);
const patterns = [
  ["home", /(^|[^\w])\/home\//m],
  ["tilde", /(^|[^\w])~\//m],
  ["Users", /(^|[^\w])\/Users\//m],
  ["root", /(^|[^\w])\/root\//m],
  ["Windows", /\b[A-Za-z]:\\/m],
];

function markdownFiles(directory) {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    if (ignored.has(entry.name)) return [];
    const path = `${directory}/${entry.name}`;
    if (entry.isDirectory()) return markdownFiles(path);
    return entry.name.endsWith(".md") ? [path] : [];
  });
}

test("las versiones declaradas en los documentos y metadatos coinciden con package.json", () => {
  const pkg = JSON.parse(readFileSync(`${root}package.json`, "utf8"));
  const html = readFileSync(`${root}preview.html`, "utf8");
  const versionMatch = html.match(/data-version[^>]*>\s*([^<]+?)\s*</);
  assert.ok(versionMatch, "no se encontró data-version en preview.html");
  assert.equal(versionMatch[1].trim(), pkg.version);

  const readme = readFileSync(`${root}README.md`, "utf8");
  const readmeMatch = readme.match(
    /Versión actual:\s*([0-9]+\.[0-9]+\.[0-9]+)/,
  );
  assert.ok(readmeMatch, "no se encontró «Versión actual» en README.md");
  assert.equal(readmeMatch[1], pkg.version);

  const conformance = readFileSync(`${root}CONFORMANCE.md`, "utf8");
  const conformanceMatch = conformance.match(
    /Base:\s*`@gustavogalveza\/design-system@([^`]+)`/,
  );
  assert.ok(conformanceMatch, "no se encontró la base en CONFORMANCE.md");
  assert.equal(conformanceMatch[1], pkg.version);

  const conformanceDate = conformance.match(
    /Fecha:\s*\*\*(\d{4}-\d{2}-\d{2})\*\*/,
  );
  assert.ok(conformanceDate, "no se encontró la fecha en CONFORMANCE.md");

  const changelog = readFileSync(`${root}CHANGELOG.md`, "utf8");
  const releaseHeading = changelog
    .split("\n")
    .find((line) => line.startsWith(`## ${pkg.version} — `));
  assert.ok(
    releaseHeading,
    `no se encontró la sección «## ${pkg.version} — …» en CHANGELOG.md`,
  );
  const releaseDate = releaseHeading.match(
    /^## .+ — (\d{4}-\d{2}-\d{2})$/,
  )?.[1];
  assert.ok(
    releaseDate,
    `la sección de ${pkg.version} en CHANGELOG.md no tiene fecha YYYY-MM-DD`,
  );
  assert.equal(conformanceDate[1], releaseDate);

  const lock = JSON.parse(readFileSync(`${root}package-lock.json`, "utf8"));
  assert.equal(lock.version, pkg.version);
  assert.equal(lock.packages[""].version, pkg.version);
});

test("los .md del repo no exponen rutas absolutas de una máquina", () => {
  const files = markdownFiles(root);
  assert.ok(files.length > 0, "no se encontraron .md");
  for (const file of files) {
    const text = readFileSync(file, "utf8");
    for (const [name, pattern] of patterns) {
      assert.doesNotMatch(text, pattern, `${file}: ruta absoluta (${name})`);
    }
  }
});

test("ignora los artefactos generados al buscar .md", () => {
  // Un test de Playwright fallido deja `error-context.md` con rutas absolutas
  // en `test-results/`; el escaneo no debe leerlo.
  const directory = `${root}test-results/__doc-scan__`;
  const file = `${directory}/error-context.md`;
  mkdirSync(directory, { recursive: true });
  writeFileSync(file, "/home/alguien/proyecto");
  try {
    assert.ok(!markdownFiles(root).includes(file));
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});
