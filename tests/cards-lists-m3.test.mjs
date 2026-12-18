import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const read = (path) =>
  readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

const cardCss = read("src/components/card.css");
const listCss = read("src/components/list.css");
const cardPreview = read("preview/card.html");
const listPreview = read("preview/list.html");
const listBehavior = read("src/behaviors/list.js");
const listTypes = read("src/behaviors/list.d.ts");

function blockOf(source, selector) {
  const start = source.indexOf(selector);
  assert.notEqual(start, -1, `falta ${selector}`);
  const open = source.indexOf("{", start);
  let depth = 0;
  for (let i = open; i < source.length; i += 1) {
    if (source[i] === "{") depth += 1;
    if (source[i] === "}") depth -= 1;
    if (depth === 0) return source.slice(open + 1, i);
  }
  throw new Error(`bloque sin cierre: ${selector}`);
}

test("card: outlined enfocado refuerza el borde y las transiciones cubren color y borde", () => {
  const focusBorder = cardCss.match(
    /\.m3-card--outlined\.m3-card--interactive:focus-visible:not\(\.m3-card--dragging\)\s*\{([^}]*)\}/,
  )?.[1];
  assert.ok(focusBorder, "falta el borde de outlined enfocado");
  assert.match(focusBorder, /border-color:\s*var\(--md-sys-color-on-surface\)/);

  const base = blockOf(cardCss, ".m3-card {");
  assert.match(base, /background-color var\(--md-sys-motion-effects-fast\)/);
  assert.match(base, /border-color var\(--md-sys-motion-effects-fast\)/);
  assert.match(base, /color var\(--md-sys-motion-effects-fast\)/);
});

test("card: ripple CSS opt-in con origen configurable, reduced-motion y forced-colors", () => {
  const ripple = cardCss.match(
    /\.m3-card--interactive::after\s*\{([^}]*)\}/,
  )?.[1];
  assert.ok(ripple, "falta el pseudo-elemento de ripple");
  assert.match(ripple, /--m3-card-ripple-origin/);
  assert.match(ripple, /background:\s*currentColor/);
  assert.match(ripple, /clip-path:\s*circle\(0% at var\(--m3-card-ripple-origin\)\)/);
  const pressedBefore = cardCss.match(
    /\.m3-card--interactive:active:not\([\s\S]*?::before\s*\{([^}]*)\}/,
  )?.[1];
  assert.ok(pressedBefore, "falta el pulsado de ::before");
  assert.match(pressedBefore, /opacity:\s*0/);
  const pressedAfter = cardCss.match(
    /\.m3-card--interactive:active:not\([\s\S]*?::after\s*\{([^}]*)\}/,
  )?.[1];
  assert.ok(pressedAfter, "falta el pulsado de ::after");
  assert.match(pressedAfter, /opacity:\s*var\(--state-pressed\)/);
  assert.match(pressedAfter, /clip-path:\s*circle\(150% at var\(--m3-card-ripple-origin\)\)/);
  assert.match(
    cardCss,
    /@media \(prefers-reduced-motion: reduce\)\s*\{[\s\S]*?\.m3-card--interactive::after[\s\S]*?transition:\s*none/,
  );
  const forced = blockOf(cardCss, "@media (forced-colors: active)");
  assert.match(forced, /\.m3-card--interactive::after\s*\{[^}]*content:\s*none/s);
});

test("card: divisores full-bleed e inset y horizontal adaptable opt-in", () => {
  assert.match(cardCss, /--m3-card-divider-color:\s*var\(--md-sys-color-outline-variant\)/);
  const divider = blockOf(cardCss, ".m3-card__divider {");
  assert.match(divider, /inline-size:\s*calc\(100% \+ var\(--m3-card-padding\) \* 2\)/);
  assert.match(divider, /margin-inline:\s*calc\(var\(--m3-card-padding\) \* -1\)/);
  assert.match(cardCss, /\.m3-card__divider--inset\s*\{/);
  assert.match(cardCss, /\.m3-card__content > \.m3-card__divider\s*\{/);

  const responsive = cardCss.match(
    /@media \(max-width: 480px\)\s*\{([\s\S]*?)\n\}/,
  )?.[1];
  assert.ok(responsive, "falta la media query de la tarjeta adaptable");
  assert.match(
    responsive,
    /\.m3-card--horizontal\.m3-card--responsive:has\(> \.m3-card__content\)\s*\{[^}]*flex-direction:\s*column/s,
  );
  assert.match(responsive, /order:\s*-1/);
  assert.match(responsive, /--m3-card-responsive-media-block-size/);

  assert.match(cardPreview, /class="m3-card__divider/);
  assert.match(cardPreview, /m3-card--responsive/);
});

test("list: gap expresivo de 12 px, avatar title-medium con forma tokenizada y video líder", () => {
  assert.match(listCss, /--m3-list-gap:\s*var\(--space-3\)/);
  assert.match(
    listCss,
    /--m3-list-avatar-shape:\s*var\(--md-sys-shape-corner-full\)/,
  );
  assert.match(
    listCss,
    /--m3-list-media-shape:\s*var\(--md-sys-shape-corner-none\)/,
  );
  const avatar = blockOf(listCss, ".m3-list__avatar {");
  assert.match(avatar, /border-radius:\s*var\(--m3-list-avatar-shape\)/);
  assert.match(
    avatar,
    /font-size:\s*var\(--md-sys-typescale-title-medium-size\)/,
  );
  assert.match(
    avatar,
    /line-height:\s*var\(--md-sys-typescale-title-medium-line\)/,
  );
  assert.match(
    avatar,
    /font-weight:\s*var\(--md-sys-typescale-title-medium-weight\)/,
  );
  const media = blockOf(listCss, ".m3-list__media {");
  assert.match(media, /border-radius:\s*var\(--m3-list-media-shape\)/);

  assert.match(listCss, /--m3-list-video-width:\s*100px/);
  assert.match(listCss, /--m3-list-video-height:\s*56px/);
  assert.match(listCss, /--m3-list-video-large-width:\s*114px/);
  assert.match(listCss, /--m3-list-video-large-height:\s*64px/);
  const video = blockOf(listCss, ".m3-list__video {");
  assert.match(video, /inline-size:\s*var\(--m3-list-video-width\)/);
  assert.match(video, /block-size:\s*var\(--m3-list-video-height\)/);
  assert.match(
    listCss,
    /\.m3-list__video--large\s*\{[^}]*114|\.m3-list__video--large\s*\{[^}]*--m3-list-video-large-width/s,
  );
  assert.match(
    listCss,
    /:has\(> \.m3-list__leading :is\(\.m3-list__media, \.m3-list__video\)\)/,
  );
  assert.match(listPreview, /class="m3-list__video/);
  assert.match(listPreview, /m3-list__video--large/);
});

test("list: filas con checkbox o radio marcados pintan la selección completa", () => {
  const selected = listCss.match(
    /\.m3-list__item:has\([\s\S]*?\):checked[\s\S]*?\{([^}]*)\}/,
  )?.[1];
  assert.ok(selected, "falta la regla de selección por control marcado");
  assert.match(selected, /background:\s*var\(--md-sys-color-secondary-container\)/);
  assert.match(selected, /color:\s*var\(--md-sys-color-on-secondary-container\)/);
  assert.match(
    listCss,
    /\.m3-list__item:has\([^)]*\.m3-list__leading[\s\S]*?\):checked/,
  );
  assert.match(
    listCss,
    /:has\([\s\S]*?m3-checkbox__input, \.m3-radio__input\):checked[\s\S]*?\.m3-list__label\s*\{[^}]*font-weight:\s*var\(--md-sys-typescale-emphasized-body-large-weight\)/s,
  );
  assert.match(listPreview, /aria-labelledby="pv-list-/);
  assert.match(listPreview, /m3-list__leading[\s\S]*?m3-checkbox/);
});

test("list: segmented refuerza accesibilidad de selección (peso y Highlight)", () => {
  assert.match(
    listCss,
    /\.m3-list--segmented[\s\S]*?\[aria-checked="true"\][\s\S]*?\.m3-list__label\s*\{[^}]*font-weight:\s*var\(--md-sys-typescale-emphasized-body-large-weight\)/s,
  );
  const forced = blockOf(listCss, "@media (forced-colors: active)");
  assert.match(
    forced,
    /\[aria-checked="true"\]/,
  );
  assert.match(forced, /outline:\s*2px solid Highlight/);
});

test("list: variante baseline con esquinas rectas y columna vertical 8/12", () => {
  const baseline = blockOf(listCss, ".m3-list--baseline {");
  assert.match(baseline, /--m3-list-shape:\s*var\(--md-sys-shape-corner-none\)/);
  assert.match(
    baseline,
    /--m3-list-shape-hover:\s*var\(--md-sys-shape-corner-none\)/,
  );
  assert.match(
    baseline,
    /--m3-list-shape-active:\s*var\(--md-sys-shape-corner-none\)/,
  );
  const row = blockOf(listCss, ".m3-list--baseline .m3-list__row {");
  assert.match(row, /padding-block:\s*var\(--space-2\)/);
  assert.match(
    listCss,
    /\.m3-list--baseline \.m3-list__item--three-line > \.m3-list__row\s*\{[^}]*padding-block:\s*calc\(var\(--space-3\) \+ var\(--m3-density-offset, 0px\) \/ 2\)/s,
  );
  assert.match(
    listCss,
    /\.m3-list--baseline\s*\.m3-list__item:has\([\s\S]*?:checked\s*\)\s*>\s*\.m3-list__row\s*\{[^}]*--m3-list-shape:\s*var\(--md-sys-shape-corner-none\)/,
  );
  assert.match(
    listCss,
    /\.m3-list--baseline \.m3-list__expand\[open\]\s*\{[^}]*border-radius:\s*var\(--md-sys-shape-corner-none\)/s,
  );
  assert.match(listPreview, /m3-list--baseline/);
});

test("list: expandir/colapsar nativo con tokens List - Expand y movimiento", () => {
  assert.match(
    listCss,
    /--m3-list-expand-icon-container-expanded:\s*var\(--md-sys-color-surface-container\)/,
  );
  assert.doesNotMatch(
    listCss,
    /--m3-list-expand-icon-container-expanded:\s*var\(--md-sys-color-surface-container-high\)/,
  );
  assert.match(listCss, /--m3-list-expand-shape:\s*var\(--md-sys-shape-corner-large\)/);
  assert.match(listCss, /\.m3-list__expand\[open\]\s*\{[^}]*background:\s*var\(--m3-list-expand-container\)/s);
  const indicator = blockOf(listCss, ".m3-list__expand__indicator {");
  assert.match(indicator, /border-radius:\s*var\(--m3-list-expand-icon-shape\)/);
  assert.match(
    listCss,
    /\.m3-list__expand\[open\] > summary \.m3-list__expand__indicator\s*\{[^}]*var\(--m3-list-expand-icon-container-expanded\)/s,
  );
  assert.match(listCss, /transform:\s*rotate\(180deg\)/);
  assert.match(listCss, /@keyframes m3-list-expand-in/);
  assert.match(listCss, /\.m3-list__expand__indicator::marker|summary\.m3-list__row::-webkit-details-marker|summary\.m3-list__row\s*\{[^}]*list-style:\s*none/s);
  assert.match(listPreview, /<details class="m3-list__expand"/);
  assert.match(listPreview, /<summary class="m3-list__row/);
  assert.match(listPreview, /m3-list__expand__content/);
});

test("list: arrastre con elevación/forma, ripple CSS y reduced-motion propio", () => {
  const dragging = blockOf(listCss, ".m3-list__item--dragging {");
  assert.match(dragging, /box-shadow:\s*var\(--md-sys-elevation-level-2\)/);
  assert.match(dragging, /border-radius:\s*var\(--m3-list-shape-active\)/);
  assert.match(
    listCss,
    /\.m3-list__item--dragging > :is\(a, button, summary\)\.m3-list__row\s*\{[^}]*cursor:\s*grabbing/s,
  );

  const ripple = listCss.match(
    /:is\(a, button, summary\)\.m3-list__row::after\s*\{([^}]*)\}/,
  )?.[1];
  assert.ok(ripple, "falta el ripple de la fila");
  assert.match(ripple, /--m3-list-ripple-origin/);
  assert.match(ripple, /background:\s*currentColor/);
  assert.match(ripple, /clip-path:\s*circle\(0% at var\(--m3-list-ripple-origin\)\)/);
  assert.match(
    listCss,
    /:is\(a, button, summary\)\.m3-list__row:active:not\([\s\S]*?::after\s*\{[^}]*clip-path:\s*circle\(150% at var\(--m3-list-ripple-origin\)\)/,
  );

  const reducedIndex = listCss.indexOf("@media (prefers-reduced-motion: reduce)");
  assert.ok(reducedIndex > listCss.indexOf("@keyframes m3-list-expand-in"));
  assert.ok(reducedIndex > listCss.indexOf(".m3-list--segmented .m3-list__leading .m3-icon"));
  assert.equal(
    reducedIndex,
    listCss.lastIndexOf("@media (prefers-reduced-motion: reduce)"),
  );
  const reduced = blockOf(listCss, "@media (prefers-reduced-motion: reduce)");
  assert.match(reduced, /\.m3-list__expand__indicator/);
  assert.match(
    reduced,
    /\.m3-list__expand\[open\] > summary \.m3-list__expand__indicator \.m3-icon/,
  );
  assert.match(
    reduced,
    /\.m3-list__expand\[open\] > \.m3-list__expand__content/,
  );
  assert.match(reduced, /transition:\s*none/);
  assert.match(reduced, /animation:\s*none/);
  const forced = blockOf(listCss, "@media (forced-colors: active)");
  assert.match(forced, /summary\.m3-list__row::after|\.m3-list__row::after/);
});

test("list: preview conserva contractos y demuestra baseline, expand, controles y roving", () => {
  assert.match(listPreview, /class="m3-list m3-list--roving"/);
  assert.match(listPreview, /id="seleccion-control"/);
  assert.match(listPreview, /id="baseline"/);
  assert.match(listPreview, /id="expand"/);
  assert.match(listPreview, /role="radiogroup"/);
  assert.match(listPreview, /m3-list__subheader/);
});

test("behavior: roving opt-in para listas estándar de acción única", () => {
  assert.match(listBehavior, /ROVING_SELECTOR/);
  assert.match(listBehavior, /\.m3-list--roving/);
  assert.match(listBehavior, /export function initRovingList/);
  assert.match(listBehavior, /export function initRovingLists/);
  assert.match(listBehavior, /nextListIndex\(/);
  assert.match(listBehavior, /item\.disabled/);
  assert.match(listBehavior, /aria-disabled/);
  assert.match(listBehavior, /removeEventListener\("keydown", onKeydown\)/);
  assert.match(listBehavior, /setAttribute\("tabindex", value\)/);
  assert.match(listTypes, /interface RovingListController/);
  assert.match(listTypes, /export function initRovingList/);
  assert.match(listTypes, /export function initRovingLists/);
});

test("behavior real: roving excluye deshabilitados propios/del ítem, envuelve y restaura", async (t) => {
  const previous = {
    HTMLElement: globalThis.HTMLElement,
    document: globalThis.document,
    getComputedStyle: globalThis.getComputedStyle,
    manual: globalThis.__M3_MANUAL_INIT__,
  };
  t.after(() => {
    globalThis.HTMLElement = previous.HTMLElement;
    globalThis.document = previous.document;
    globalThis.getComputedStyle = previous.getComputedStyle;
    if (previous.manual === undefined) delete globalThis.__M3_MANUAL_INIT__;
    else globalThis.__M3_MANUAL_INIT__ = previous.manual;
  });

  class FakeHTMLElement {}
  class FakeClassList {
    constructor(names = []) {
      this.names = new Set(names);
    }
    contains(name) {
      return this.names.has(name);
    }
  }
  class FakeItem {
    constructor({ classes = [], attrs = {} } = {}) {
      this.classList = new FakeClassList(classes);
      this.attrs = new Map(Object.entries(attrs));
    }
    getAttribute(name) {
      return this.attrs.has(name) ? this.attrs.get(name) : null;
    }
  }
  class FakeRow extends FakeHTMLElement {
    constructor({ item, attrs = {}, disabled = false } = {}) {
      super();
      this.item = item;
      this.attrs = new Map(Object.entries(attrs));
      this.disabled = disabled;
      this.classList = new FakeClassList();
    }
    getAttribute(name) {
      return this.attrs.has(name) ? this.attrs.get(name) : null;
    }
    hasAttribute(name) {
      return this.attrs.has(name);
    }
    setAttribute(name, value) {
      this.attrs.set(name, String(value));
    }
    removeAttribute(name) {
      this.attrs.delete(name);
    }
    get tabIndex() {
      const value = this.getAttribute("tabindex");
      return value === null ? -1 : Number(value);
    }
    set tabIndex(value) {
      this.setAttribute("tabindex", value);
    }
    closest(selector) {
      return selector === ".m3-list__item" ? this.item : null;
    }
    focus() {
      globalThis.document.activeElement = this;
    }
  }
  class FakeList extends FakeHTMLElement {
    constructor(rows) {
      super();
      this.rows = rows;
      this.listeners = new Map();
    }
    querySelectorAll() {
      return this.rows;
    }
    addEventListener(type, handler) {
      this.listeners.set(type, [...(this.listeners.get(type) ?? []), handler]);
    }
    removeEventListener(type, handler) {
      this.listeners.set(
        type,
        (this.listeners.get(type) ?? []).filter((fn) => fn !== handler),
      );
    }
    emit(type, event) {
      for (const handler of this.listeners.get(type) ?? []) handler(event);
    }
  }

  const normalItem = new FakeItem({ classes: ["m3-list__item"] });
  const classDisabledItem = new FakeItem({
    classes: ["m3-list__item", "m3-list__item--disabled"],
  });
  const ariaDisabledItem = new FakeItem({
    classes: ["m3-list__item"],
    attrs: { "aria-disabled": "true" },
  });
  const row0 = new FakeRow({ item: normalItem });
  const row1 = new FakeRow({
    item: classDisabledItem,
    attrs: { tabindex: "0" },
  });
  const row2 = new FakeRow({ item: ariaDisabledItem });
  const row3 = new FakeRow({
    item: normalItem,
    attrs: { "aria-disabled": "true" },
  });
  const row4 = new FakeRow({ item: normalItem, disabled: true });
  const row5 = new FakeRow({ item: normalItem });
  const rows = [row0, row1, row2, row3, row4, row5];
  const list = new FakeList(rows);

  globalThis.HTMLElement = FakeHTMLElement;
  globalThis.document = { activeElement: null };
  globalThis.getComputedStyle = () => ({ direction: "ltr" });
  globalThis.__M3_MANUAL_INIT__ = true;
  const { initRovingList } = await import("../src/behaviors/list.js");

  const controller = initRovingList(list);
  assert.deepEqual(
    rows.map((row) => row.tabIndex),
    [0, -1, -1, -1, -1, -1],
  );

  globalThis.document.activeElement = row0;
  const press = (key) => {
    let prevented = false;
    list.emit("keydown", {
      key,
      defaultPrevented: false,
      altKey: false,
      ctrlKey: false,
      metaKey: false,
      preventDefault() {
        prevented = true;
      },
    });
    return prevented;
  };

  assert.equal(press("ArrowDown"), true);
  assert.equal(globalThis.document.activeElement, row5);
  assert.deepEqual(
    rows.map((row) => row.tabIndex),
    [-1, -1, -1, -1, -1, 0],
  );
  assert.equal(press("ArrowDown"), true);
  assert.equal(globalThis.document.activeElement, row0);
  assert.equal(press("ArrowUp"), true);
  assert.equal(globalThis.document.activeElement, row5);
  assert.equal(press("Home"), true);
  assert.equal(globalThis.document.activeElement, row0);

  controller.destroy();
  assert.equal(row0.getAttribute("tabindex"), null);
  assert.equal(row1.getAttribute("tabindex"), "0");
  assert.equal(row5.getAttribute("tabindex"), null);
  assert.equal(list.listeners.get("keydown").length, 0);
});
