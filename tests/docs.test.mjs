import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const ignored = new Set([".git", "node_modules"]);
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
