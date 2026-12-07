import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { test } from "node:test";
import {
  BUDGETS,
  behaviorFiles,
  checkSize,
  cssFiles,
  evaluateBudget,
  gzipSize,
} from "../scripts/size-budget.mjs";

const fixture = (t) => {
  const dir = mkdtempSync(path.join(tmpdir(), "size-budget-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  return dir;
};

test("cssFiles sigue @import con comillas dobles, simples y url(), sin duplicar", (t) => {
  const dir = fixture(t);
  writeFileSync(path.join(dir, "a.css"), "@import 'b.css';\n.a{}");
  writeFileSync(
    path.join(dir, "b.css"),
    '@import url("./c.css");\n@import "a.css";\n.b{}',
  );
  writeFileSync(path.join(dir, "c.css"), "@import url(d.css);\n.c{}");
  writeFileSync(
    path.join(dir, "d.css"),
    '/* @import "no-existe.css"; */\n.d{}',
  );
  const names = cssFiles(path.join(dir, "a.css")).map((file) =>
    path.basename(file),
  );
  assert.deepEqual(names, ["a.css", "b.css", "c.css", "d.css"]);
});

test("gzipSize comprime la concatenación de varios ficheros", (t) => {
  const dir = fixture(t);
  const a = path.join(dir, "a.css");
  const b = path.join(dir, "b.css");
  const bytes = randomBytes(4096);
  writeFileSync(a, bytes);
  writeFileSync(b, bytes);
  const one = gzipSize([a]);
  const both = gzipSize([a, b]);
  assert.ok(one > bytes.length * 0.8);
  assert.ok(both > one);
});

test("cssFiles ignora imports externos", (t) => {
  const dir = fixture(t);
  const file = path.join(dir, "ext.css");
  writeFileSync(
    file,
    '@import url("https://example.com/x.css");\n@import url(//cdn.example.com/y.css);\n.e{}',
  );
  assert.deepEqual(
    cssFiles(file).map((item) => path.basename(item)),
    ["ext.css"],
  );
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

test("evaluateBudget marca cada límite superado", () => {
  const pack = { size: 1, unpackedSize: 1 };
  assert.deepEqual(
    evaluateBudget({ cssGzip: 1, jsGzip: 1, pack }),
    [],
  );
  assert.deepEqual(
    evaluateBudget({ cssGzip: BUDGETS.cssGzip + 1, jsGzip: 1, pack }),
    ["CSS"],
  );
  assert.deepEqual(
    evaluateBudget({ cssGzip: 1, jsGzip: BUDGETS.jsGzip + 1, pack }),
    ["JS"],
  );
  assert.deepEqual(
    evaluateBudget({
      cssGzip: 1,
      jsGzip: 1,
      pack: { size: BUDGETS.packSize + 1, unpackedSize: 1 },
    }),
    ["tarball"],
  );
  assert.deepEqual(
    evaluateBudget({
      cssGzip: 1,
      jsGzip: 1,
      pack: { size: 1, unpackedSize: BUDGETS.unpackedSize + 1 },
    }),
    ["desempaquetado"],
  );
});

test("checkSize aplica los límites a un fixture", (t) => {
  const dir = fixture(t);
  mkdirSync(path.join(dir, "src/components"), { recursive: true });
  mkdirSync(path.join(dir, "src/behaviors"), { recursive: true });
  writeFileSync(path.join(dir, "src/index.css"), '@import "./components/a.css";');
  writeFileSync(path.join(dir, "src/components/a.css"), ".a{}");
  writeFileSync(path.join(dir, "src/behaviors/a.js"), "export {};");
  const result = checkSize({
    root: dir,
    budgets: { cssGzip: 1, jsGzip: 1, packSize: 1, unpackedSize: 1 },
    pack: { size: 2, unpackedSize: 2, fileCount: 1 },
  });
  assert.deepEqual(result.fallos, ["CSS", "JS", "tarball", "desempaquetado"]);
});

test("el presupuesto es positivo y el CSS es el mayor", () => {
  assert.ok(BUDGETS.cssGzip > 0);
  assert.ok(BUDGETS.jsGzip > 0);
  assert.ok(BUDGETS.packSize > 0);
  assert.ok(BUDGETS.unpackedSize > BUDGETS.packSize);
});
