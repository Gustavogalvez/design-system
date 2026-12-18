import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const read = (path) =>
  readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

const css = read("src/components/date-picker.css");
const behavior = read("src/behaviors/date-picker.js");
const preview = read("preview/date-picker.html");
const dts = read("src/behaviors/date-picker.d.ts");

/* --- Utilidades puras exportadas por el behavior ------------------------- */

test("date-pickers M3: orden de fecha y formato según el locale", async () => {
  const { dateOrderForLocale, formatDateInput } = await import(
    "../src/behaviors/date-picker.js"
  );

  assert.equal(dateOrderForLocale("es"), "dmy");
  assert.equal(dateOrderForLocale("es-CL"), "dmy");
  assert.equal(dateOrderForLocale("en-US"), "mdy");
  assert.equal(dateOrderForLocale("sv-SE"), "ymd");
  assert.equal(dateOrderForLocale("no-es-un-locale-$$$"), "dmy");

  const date = new Date(2026, 11, 17, 12);
  assert.equal(formatDateInput(date, "es", "dmy"), "17/12/2026");
  assert.equal(formatDateInput(date, "en-US", "mdy"), "12/17/2026");
  assert.equal(formatDateInput(date, "sv-SE", "ymd"), "2026/12/17");
});

test("date-pickers M3: parseo flexible sin máscara mientras se escribe", async () => {
  const { parseDateInput } = await import(
    "../src/behaviors/date-picker.js"
  );
  const iso = (value) =>
    value
      ? `${value.getFullYear()}-${String(value.getMonth() + 1).padStart(2, "0")}-${String(
          value.getDate(),
        ).padStart(2, "0")}`
      : null;
  const parse = (text, locale = "es", order = null) =>
    iso(parseDateInput(text, locale, order));

  assert.equal(parse("17/12/2026"), "2026-12-17");
  assert.equal(parse("17/12/2026", "en-US", "dmy"), "2026-12-17");
  assert.equal(parse("7-1-2026"), "2026-01-07");
  assert.equal(parse("07.01.2026"), "2026-01-07");
  assert.equal(parse("17 12 2026"), "2026-12-17");
  assert.equal(parse("2026-12-17"), "2026-12-17");
  assert.equal(parse("2026/12/17", "es"), "2026-12-17");
  assert.equal(parse("12/17/2026", "en-US"), "2026-12-17");
  assert.equal(parse("12/17/2026", "es", "mdy"), "2026-12-17");
  assert.equal(parse("2024-02-29"), "2024-02-29");

  assert.equal(parse("31/02/2026"), null);
  assert.equal(parse("29/02/2026"), null);
  assert.equal(parse("17/13/2026"), null);
  assert.equal(parse("0/12/2026"), null);
  assert.equal(parse("17/12/26"), null);
  assert.equal(parse("17/12/2026/1"), null);
  assert.equal(parse("mañana"), null);
  assert.equal(parse("   "), null);
});

test("date-pickers M3: la semana empieza según el locale", async () => {
  const { weekStartForLocale } = await import(
    "../src/behaviors/date-picker.js"
  );
  assert.equal(weekStartForLocale("es-ES"), 1); // lunes
  assert.equal(weekStartForLocale("en-US"), 0); // domingo
  assert.equal(weekStartForLocale("ar-SA"), 0); // domingo
  assert.equal(weekStartForLocale("no-es-un-locale-$$$"), 1);
});

/* --- Contrato de CSS, behavior y preview --------------------------------- */

test("date-pickers M3: menús de mes y año y vista de año", () => {
  assert.match(css, /\.m3-date-picker__menu\s*\{/);
  assert.match(css, /\.m3-date-picker__menu-item\s*\{/);
  assert.match(css, /\.m3-date-picker__menu--years\s*\{/);
  assert.match(css, /\.m3-date-picker__menu--years\s*\{[^}]*grid-template-columns:\s*repeat\(3/s);
  assert.match(css, /\.m3-date-picker__selector\s*\{/);
  assert.match(css, /--m3-date-picker-menu-item-block:\s*48px/);
  assert.match(css, /--m3-date-picker-year-cell-inline:\s*72px/);
  assert.match(css, /--m3-date-picker-year-cell-block:\s*36px/);
  assert.match(css, /\.m3-date-picker__grid\[hidden\]/);
  assert.match(behavior, /role", "menuitemradio"/);
  assert.match(behavior, /data-date-picker-month/);
  assert.match(behavior, /data-date-picker-year/);
  assert.match(behavior, /Shift\+M|shiftKey && .*toLowerCase\(\) === "m"/);
  assert.match(behavior, /_setViewMode/);
  assert.match(behavior, /aria-expanded/);
});

test("date-pickers M3: número de filas dinámico (V1) y hoy refrescado al abrir", () => {
  assert.match(behavior, /const weeks = Math\.ceil/);
  assert.match(behavior, /for \(let week = 0; week < weeks; week/);
  assert.ok(
    (behavior.match(/this\.today = atNoon\(new Date\(\)\)/g) || []).length >= 2,
    "today se recalcula al abrir el modal",
  );
});

test("date-pickers M3: modal date input y cambio con edición/calendario", () => {
  assert.match(css, /\.m3-date-picker__input-view\s*\{/);
  assert.match(css, /\.m3-date-picker__field\s*\{/);
  assert.match(css, /\.m3-date-picker__field:focus-within\s*\{/);
  assert.match(css, /\.m3-date-picker__error\s*\{[^}]*on-error|\.m3-date-picker__error\s*\{[^}]*error/s);
  assert.match(behavior, /data-date-picker-edit/);
  assert.match(behavior, /data-date-picker-input/);
  assert.match(behavior, /_setInputMode/);
  assert.match(behavior, /parseDateInput\(/);
  assert.match(behavior, /aria-invalid/);
  assert.match(dts, /viewMode/);
  assert.match(preview, /data-date-picker-input-view/);
  assert.match(preview, /data-date-picker-edit/);
  assert.match(preview, /data-date-picker-input\b/);
});

test("date-pickers M3: pantalla completa compacta, cierre y cabecera", () => {
  assert.match(css, /\.m3-date-picker__header-action\s*\{/);
  assert.match(css, /\.m3-date-picker__header-action--close\s*\{/);
  assert.match(css, /@media \(width < 600px\)/);
  assert.match(css, /dialog\.m3-date-picker-modal\.m3-date-picker-modal--open/);
  assert.match(css, /\.m3-date-picker__header-actions\s*\{/);
  assert.match(behavior, /data-date-picker-close/);
  assert.match(preview, /data-date-picker-close/);
});

test("date-pickers M3: teclado y accesibilidad ampliada", () => {
  assert.match(behavior, /aria-keyshortcuts/);
  assert.match(css, /\.m3-date-picker__menu\s*\{[^}]*overflow-y:\s*auto/s);
  assert.match(css, /prefers-reduced-motion: reduce[\s\S]*\.m3-date-picker__menu/);
  assert.match(css, /forced-colors: active[\s\S]*\.m3-date-picker__menu-item/);
});
