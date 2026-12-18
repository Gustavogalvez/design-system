import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import { chromium } from "@playwright/test";

const read = (path) =>
  readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

const rawCss = read("src/components/date-picker.css");
const css = rawCss.replace(/\/\*[\s\S]*?\*\//g, "");
const behavior = read("src/behaviors/date-picker.js");
const preview = read("preview/date-picker.html");
const dts = read("src/behaviors/date-picker.d.ts");

function hasChromium() {
  try {
    const path = chromium.executablePath();
    return Boolean(path && existsSync(path));
  } catch {
    return false;
  }
}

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
  assert.match(behavior, /viewMode/);
  assert.match(behavior, /aria-expanded/);
});

test("date-pickers M3: número de filas dinámico (V1)", () => {
  assert.match(behavior, /Math\.ceil\(/);
  assert.match(behavior, /m3-date-picker__row/);
});

test("date-pickers M3: modal date input y cambio con edición/calendario", () => {
  assert.match(css, /\.m3-date-picker__input-view\s*\{/);
  assert.match(css, /\.m3-date-picker__field\s*\{/);
  assert.match(css, /\.m3-date-picker__field:focus-within\s*\{/);
  assert.match(css, /\.m3-date-picker__error\s*\{[^}]*on-error|\.m3-date-picker__error\s*\{[^}]*error/s);
  assert.match(behavior, /data-date-picker-edit/);
  assert.match(behavior, /data-date-picker-input/);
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
  assert.match(behavior, /aria-controls/);
  assert.match(css, /\.m3-date-picker__menu\s*\{[^}]*overflow-y:\s*auto/s);
  assert.match(css, /prefers-reduced-motion: reduce[\s\S]*\.m3-date-picker__menu/);
  assert.match(css, /forced-colors: active[\s\S]*\.m3-date-picker__menu-item/);
  assert.match(css, /\.m3-date-picker__menu--years\s*\{[^}]*grid-template-columns:\s*repeat\(3/s);
  assert.match(behavior, /ArrowUp/);
  assert.match(behavior, /ArrowDown/);
  assert.match(behavior, /Home/);
  assert.match(behavior, /End/);
  assert.match(behavior, /-3/);
  assert.match(
    css,
    /\.m3-date-picker__selector:focus-visible,\s*\.m3-date-picker__header-action:focus-visible,\s*\.m3-date-picker__menu-item:focus-visible\s*\{[^}]*outline:\s*3px solid Highlight/s,
  );
});

test("date-pickers M3: CSS sin comentarios abiertos y rules de hint/error activas", () => {
  const opens = (rawCss.match(/\/\*/g) || []).length;
  const closes = (rawCss.match(/\*\//g) || []).length;
  assert.equal(opens, closes, "comentarios CSS balanceados");
  assert.equal((rawCss.match(/\/\*\s*--- Modal -{5,}/g) || []).length, 1);
  assert.match(
    css,
    /\.m3-date-picker__error\s*\{[^}]*color:\s*var\(--md-sys-color-error\)/s,
  );
  assert.match(
    css,
    /\.m3-date-picker__hint\s*\{[^}]*color:\s*var\(--md-sys-color-on-surface-variant\)/s,
  );
  assert.match(css, /\.m3-date-picker__hint,\s*\.m3-date-picker__error\s*\{/);
});

test("date-pickers M3: selectores con target de 48 px sin romper toolbar", () => {
  assert.match(
    css,
    /\.m3-date-picker__selector\s*\{[^}]*min-block-size:\s*var\(--m3-date-picker-target\)[^}]*min-inline-size:\s*var\(--m3-date-picker-target\)|\.m3-date-picker__selector\s*\{[^}]*min-inline-size:\s*var\(--m3-date-picker-target\)[^}]*min-block-size:\s*var\(--m3-date-picker-target\)/s,
  );
  assert.match(
    css,
    /\.m3-date-picker__selector::before\s*\{[^}]*inset:\s*calc\(/s,
  );
  assert.match(
    css,
    /\.m3-date-picker__toolbar\s*\{[^}]*min-block-size:\s*var\(--m3-date-picker-toolbar-block\)/s,
  );
});

test("date-pickers M3: modal compacto usa 100% relativo al dialog y no 100vw", () => {
  assert.match(
    css,
    /dialog\.m3-date-picker-modal \.m3-date-picker--modal\s*\{[^}]*inline-size:\s*100%[^}]*max-inline-size:\s*100%[^}]*block-size:\s*100%[^}]*max-block-size:\s*100%/s,
  );
  assert.match(
    css,
    /\.m3-date-picker-modal--fullscreen \.m3-date-picker--modal\s*\{[^}]*inline-size:\s*100%[^}]*max-inline-size:\s*100%/s,
  );
  assert.doesNotMatch(
    css,
    /dialog\.m3-date-picker-modal \.m3-date-picker--modal\s*\{[^}]*100(?:vw|dvh)/s,
  );
});

test("date-pickers M3: refresco de hoy con reloj puro, timer, focus y visibilitychange", async () => {
  const { msUntilNextDay } = await import("../src/behaviors/date-picker.js");
  const late = new Date(2026, 11, 18, 23, 59, 0, 0);
  assert.equal(msUntilNextDay(late), 61_000);
  const early = new Date(2026, 11, 18, 0, 0, 2, 0);
  assert.equal(msUntilNextDay(early), 86_399_000);
  assert.match(behavior, /clearTimeout\(/);
  assert.match(behavior, /visibilitychange/);
  assert.match(behavior, /"focus"/);
  assert.match(behavior, /"focusin"/);
  assert.match(behavior, /msUntilNextDay\(new Date\(\)\)/);
});

test("date-pickers M3: textos, patrón, hint y placeholder por locale", async () => {
  const { datePickerStrings, dateInputPattern } = await import(
    "../src/behaviors/date-picker.js"
  );
  const es = datePickerStrings("es-CL");
  const en = datePickerStrings("en-US");
  const ar = datePickerStrings("ar-SA");
  assert.equal(es.month, "Mes");
  assert.equal(es.year, "Año");
  assert.equal(es.date, "Fecha");
  assert.equal(en.month, "Month");
  assert.equal(en.year, "Year");
  assert.equal(en.invalid, "Invalid date. Use the format");
  assert.equal(ar.month, "الشهر");
  assert.equal(ar.year, "السنة");
  assert.equal(ar.noDate, "بلا تاريخ");

  assert.equal(dateInputPattern("es", "dmy"), "dd/mm/aaaa");
  assert.equal(dateInputPattern("en-US", "mdy"), "mm/dd/yyyy");
  assert.equal(dateInputPattern("ar-SA", "dmy"), "dd/mm/yyyy");
  assert.equal(dateInputPattern("sv-SE", "ymd"), "yyyy/mm/dd");
  assert.equal(dateInputPattern("es", "ymd"), "aaaa/mm/dd");

  assert.match(behavior, /data-date-picker-input-hint/);
  assert.match(behavior, /data-date-picker-input-label/);
  assert.match(behavior, /placeholder/);
  assert.match(behavior, /aria-invalid/);
  assert.match(dts, /datePickerStrings/);
  assert.match(dts, /dateInputPattern/);
  assert.match(dts, /msUntilNextDay/);
});

test("date-pickers M3: preview con copy actualizada de teclado y semana", () => {
  assert.match(preview, /semana del locale/i);
  assert.match(preview, /en orden DOM/i);
  assert.doesNotMatch(preview, /semana visible \(lunes a domingo\)/);
});

test(
  "date-pickers M3: destroy+reinit sin duplicar y locale de entrada en navegador",
  { skip: !hasChromium() },
  async () => {
    const browser = await chromium.launch();
    try {
      const page = await browser.newPage();
      const rootDir = fileURLToPath(new URL("../", import.meta.url));
      const types = {
        ".html": "text/html",
        ".js": "text/javascript",
        ".css": "text/css",
        ".woff2": "font/woff2",
      };
      await page.route("http://dp.test/**", async (route) => {
        const url = new URL(route.request().url());
        const pathname =
          url.pathname === "/" ? "/preview/date-picker.html" : url.pathname;
        const file = fileURLToPath(new URL(`.${pathname}`, `file://${rootDir}`));
        try {
          await route.fulfill({
            body: readFileSync(file),
            contentType:
              types[pathname.slice(pathname.lastIndexOf("."))] ||
              "application/octet-stream",
          });
        } catch {
          await route.fulfill({ status: 404, body: "" });
        }
      });
      await page.goto("http://dp.test/preview/date-picker.html", {
        waitUntil: "load",
      });
      const result = await page.evaluate(async () => {
        const { initDatePicker } = await import(
          "/src/behaviors/date-picker.js"
        );
        const root = document.getElementById("dp-docked");
        const counts = () => ({
          boxes: root.querySelectorAll(".m3-date-picker__selectors").length,
          months: root.querySelectorAll("[data-date-picker-month]").length,
          years: root.querySelectorAll("[data-date-picker-year]").length,
          menus: root.querySelectorAll(".m3-date-picker__menu").length,
        });
        const before = counts();
        initDatePicker(root).destroy();
        const period = root.querySelector("[data-date-picker-period]");
        const afterDestroy = {
          ...counts(),
          periodLive: period.classList.contains(
            "m3-date-picker__period--live-only",
          ),
          prevKeys: root
            .querySelector("[data-date-picker-prev]")
            .getAttribute("aria-keyshortcuts"),
        };
        const picker = initDatePicker(root);
        const afterReinit = counts();
        const month = root.querySelector("[data-date-picker-month]");
        month.click();
        const menuOpen = !root.querySelector(".m3-date-picker__menu").hidden;
        const controlled = root
          .querySelector("[data-date-picker-month]")
          .getAttribute("aria-controls");
        picker.destroy();

        const cloneLocale = (locale, format = null) => {
          const live = document.getElementById("dp-live");
          const clone = live.cloneNode(true);
          clone.id = `dp-clone-${locale}`;
          clone.querySelectorAll("[id]").forEach((el) => {
            el.id = `${clone.id}-${el.id}`;
          });
          clone
            .querySelectorAll(
              ".m3-date-picker__selectors, .m3-date-picker__menu",
            )
            .forEach((el) => el.remove());
          clone
            .querySelector("[data-date-picker-period]")
            ?.classList.remove("m3-date-picker__period--live-only");
          clone
            .querySelectorAll("[data-date-picker-prev], [data-date-picker-next]")
            .forEach((el) => el.removeAttribute("aria-keyshortcuts"));
          if (format) clone.dataset.datePickerInputFormat = format;
          const wrap = document.createElement("div");
          wrap.lang = locale;
          wrap.style.cssText =
            "position:absolute;inset-inline-start:-9999px;top:0;inline-size:360px";
          wrap.append(clone);
          document.body.append(wrap);
          const instance = initDatePicker(clone);
          const input = clone.querySelector("[data-date-picker-input]");
          const hint = clone.querySelector("[data-date-picker-input-hint]");
          const label = clone.querySelector("[data-date-picker-input-label]");
          const edit = clone.querySelector("[data-date-picker-edit]");
          const monthLabel = clone
            .querySelector("[data-date-picker-month]")
            .getAttribute("aria-label");
          const snapshot = {
            placeholder: input.placeholder,
            hint: hint.textContent,
            label: label.textContent,
            edit: edit.getAttribute("aria-label"),
            monthLabel,
          };
          edit.click();
          input.value = "31/02/2026";
          input.dispatchEvent(
            new KeyboardEvent("keydown", { key: "Enter", bubbles: true }),
          );
          const invalid = {
            aria: input.getAttribute("aria-invalid"),
            error: clone.querySelector("[data-date-picker-input-error]")
              .textContent,
          };
          input.value = locale.startsWith("en") ? "7/1/2027" : "2027-01-07";
          input.dispatchEvent(new Event("input", { bubbles: true }));
          const cleared = {
            aria: input.getAttribute("aria-invalid"),
            error: clone.querySelector("[data-date-picker-input-error]")
              .textContent,
          };
          instance.destroy();
          wrap.remove();
          return { snapshot, invalid, cleared };
        };

        return {
          rows: {
            dec: document.querySelectorAll("#dp-docked .m3-date-picker__row")
              .length,
            aug: document.querySelectorAll(
              "#dp-six-rows .m3-date-picker__row",
            ).length,
          },
          before,
          afterDestroy,
          afterReinit,
          menuOpen,
          controlled,
          en: cloneLocale("en-US"),
          ar: cloneLocale("ar-SA"),
          ymd: cloneLocale("sv-SE", "ymd"),
        };
      });
      assert.deepEqual(result.rows, { dec: 5, aug: 6 });
      assert.equal(result.before.boxes, 1);
      assert.equal(result.afterDestroy.boxes, 0);
      assert.equal(result.afterDestroy.periodLive, false);
      assert.equal(result.afterDestroy.prevKeys, null);
      assert.equal(result.afterReinit.boxes, 1);
      assert.equal(result.afterReinit.months, 1);
      assert.equal(result.afterReinit.years, 1);
      assert.equal(result.afterReinit.menus, 1);
      assert.equal(result.menuOpen, true);
      assert.equal(result.controlled, "dp-docked-menu");

      assert.deepEqual(result.en.snapshot, {
        placeholder: "mm/dd/yyyy",
        hint: "Format: mm/dd/yyyy",
        label: "Date",
        edit: "Enter date",
        monthLabel: "Month: December",
      });
      assert.equal(result.en.invalid.aria, "true");
      assert.match(result.en.invalid.error, /^Invalid date\. Use the format mm\/dd\/yyyy\.$/);
      assert.equal(result.en.cleared.aria, null);
      assert.equal(result.en.cleared.error, "");

      assert.equal(result.ar.snapshot.placeholder, "dd/mm/yyyy");
      assert.equal(result.ar.snapshot.hint, "التنسيق: dd/mm/yyyy");
      assert.equal(result.ar.snapshot.label, "التاريخ");
      assert.match(result.ar.snapshot.monthLabel, /^الشهر: /);
      assert.equal(result.ymd.snapshot.placeholder, "yyyy/mm/dd");
      assert.equal(result.ymd.snapshot.hint, "Formato: yyyy/mm/dd");

      const fallback = await page.evaluate(async () => {
        const layer = document.getElementById("dp-live-layer");
        const wrap = document.createElement("div");
        wrap.className = "m3-date-picker-modal";
        wrap.setAttribute("data-date-picker-modal", "");
        wrap.innerHTML =
          `<div class="m3-date-picker-modal__scrim" data-date-picker-scrim aria-hidden="true"></div>` +
          layer
            .querySelector("[data-date-picker]")
            .outerHTML.replaceAll("dp-live", "dp-fallback");
        document.body.append(wrap);
        const root = wrap.querySelector("[data-date-picker]");
        const { initDatePicker } = await import(
          "/src/behaviors/date-picker.js"
        );
        const { pushLayer, popLayer } = await import(
          "/src/behaviors/_shared.js"
        );
        const picker = initDatePicker(root);
        picker.open();
        const above = document.createElement("div");
        document.body.append(above);
        pushLayer(above);
        document.dispatchEvent(
          new KeyboardEvent("keydown", {
            key: "Escape",
            bubbles: true,
            cancelable: true,
          }),
        );
        const underLayer = { open: picker.isOpen };
        popLayer(above);
        document.dispatchEvent(
          new KeyboardEvent("keydown", {
            key: "Escape",
            bubbles: true,
            cancelable: true,
          }),
        );
        const after = { open: picker.isOpen };
        picker.destroy();
        above.remove();
        wrap.remove();
        return { underLayer, after };
      });
      assert.deepEqual(fallback, {
        underLayer: { open: true },
        after: { open: false },
      });
    } finally {
      await browser.close();
    }
  },
);

test(
  "date-pickers M3: closeOnSelect con la fecha ya elegida y roving tras la entrada",
  { skip: !hasChromium() },
  async () => {
    const browser = await chromium.launch();
    try {
      const page = await browser.newPage();
      const rootDir = fileURLToPath(new URL("../", import.meta.url));
      const types = {
        ".html": "text/html",
        ".js": "text/javascript",
        ".css": "text/css",
        ".woff2": "font/woff2",
      };
      await page.route("http://dp.test/**", async (route) => {
        const url = new URL(route.request().url());
        const pathname =
          url.pathname === "/" ? "/preview/date-picker.html" : url.pathname;
        const file = fileURLToPath(new URL(`.${pathname}`, `file://${rootDir}`));
        try {
          await route.fulfill({
            body: readFileSync(file),
            contentType:
              types[pathname.slice(pathname.lastIndexOf("."))] ||
              "application/octet-stream",
          });
        } catch {
          await route.fulfill({ status: 404, body: "" });
        }
      });
      await page.goto("http://dp.test/preview/date-picker.html", {
        waitUntil: "load",
      });
      const result = await page.evaluate(async () => {
        const { initDatePicker } = await import(
          "/src/behaviors/date-picker.js"
        );
        const root = document.getElementById("dp-live");
        root.dataset.datePickerCloseOnSelect = "false";
        const picker = initDatePicker(root);
        picker.open();
        const edit = root.querySelector("[data-date-picker-edit]");
        edit.click();
        const input = root.querySelector("[data-date-picker-input]");
        input.value = "15/12/2026";
        input.dispatchEvent(
          new KeyboardEvent("keydown", {
            key: "Enter",
            bubbles: true,
            cancelable: true,
          }),
        );
        const afterCommit = {
          value: root.dataset.date,
          roving: [...root.querySelectorAll("[data-date]")]
            .filter((cell) => cell.tabIndex === 0)
            .map((cell) => cell.dataset.date),
        };
        edit.click();
        const back = document.activeElement?.dataset?.date ?? null;
        picker.close({ restoreFocus: false, revert: true });
        picker.destroy();

        root.dataset.datePickerCloseOnSelect = "true";
        const picker2 = initDatePicker(root);
        let confirms = 0;
        root.addEventListener("date-picker:confirm", () => {
          confirms += 1;
        });
        picker2.open();
        const selected = root.dataset.date;
        picker2.select(selected, { focus: false });
        const sameDate = {
          open: picker2.isOpen,
          confirms,
          date: root.dataset.date,
        };
        picker2.destroy();
        return { afterCommit, back, sameDate, selected };
      });
      assert.equal(result.afterCommit.value, "2026-12-15");
      assert.deepEqual(result.afterCommit.roving, ["2026-12-15"]);
      assert.equal(result.back, "2026-12-15");
      assert.equal(result.selected, "2026-12-17");
      assert.deepEqual(result.sameDate, {
        open: false,
        confirms: 1,
        date: "2026-12-17",
      });
    } finally {
      await browser.close();
    }
  },
);
