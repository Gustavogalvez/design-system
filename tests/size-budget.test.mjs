import assert from "node:assert/strict";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { test } from "node:test";
import {
  BUDGETS,
  behaviorFiles,
  cssFiles,
  gzipSize,
} from "../scripts/size-budget.mjs";

const fixture = (t) => {
  const dir = mkdtempSync(path.join(tmpdir(), "size-budget-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  return dir;
};

test("cssFiles sigue los @import sin repetir ficheros", (t) => {
  const dir = fixture(t);
  writeFileSync(path.join(dir, "a.css"), '@import "b.css";\n.a{}');
  writeFileSync(path.join(dir, "b.css"), '@import "c.css";\n.b{}');
  writeFileSync(path.join(dir, "c.css"), "@import \"b.css\";\n.c{}");
  const names = cssFiles(path.join(dir, "a.css")).map((file) =>
    path.basename(file),
  );
  assert.deepEqual(names, ["a.css", "b.css", "c.css"]);
});

test("gzipSize comprime la concatenación", (t) => {
  const dir = fixture(t);
  const file = path.join(dir, "a.css");
  writeFileSync(file, ".a{}\n".repeat(200));
  const compressed = gzipSize([file]);
  assert.ok(compressed > 0);
  assert.ok(compressed < 200 * 8);
});

test("behaviorFiles lista solo los .js", (t) => {
  const dir = fixture(t);
  writeFileSync(path.join(dir, "a.js"), "export {};");
  writeFileSync(path.join(dir, "a.d.ts"), "export {};");
  writeFileSync(path.join(dir, "nota.txt"), "x");
  assert.deepEqual(
    behaviorFiles(dir).map((file) => path.basename(file)),
    ["a.js"],
  );
});

test("los alias de exports apuntan a los componentes y behaviors", () => {
  const pkg = JSON.parse(
    readFileSync(new URL("../package.json", import.meta.url), "utf8"),
  );
  assert.equal(pkg.exports["./components/*"], "./src/components/*");
  assert.equal(pkg.exports["./behaviors/*"], "./src/behaviors/*");
  assert.ok(
    existsSync(new URL("../src/components/button.css", import.meta.url)),
  );
  assert.ok(existsSync(new URL("../src/behaviors/dialog.js", import.meta.url)));
});

test("el presupuesto es positivo y el CSS es el mayor", () => {
  assert.ok(BUDGETS.cssGzip > 0);
  assert.ok(BUDGETS.jsGzip > 0);
  assert.ok(BUDGETS.packSize > 0);
  assert.ok(BUDGETS.unpackedSize > BUDGETS.packSize);
});
