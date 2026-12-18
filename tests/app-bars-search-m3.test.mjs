import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import {
  initAppBar,
  nextCollapseState,
} from "../src/behaviors/app-bar.js";
import {
  initSearch,
  searchStatusMessage,
} from "../src/behaviors/search.js";

const component = (name) =>
  readFileSync(new URL(`../src/components/${name}.css`, import.meta.url), "utf8");
const preview = (name) =>
  readFileSync(new URL(`../preview/${name}`, import.meta.url), "utf8");
const behavior = (name) =>
  readFileSync(new URL(`../src/behaviors/${name}.js`, import.meta.url), "utf8");
const types = (name) =>
  readFileSync(new URL(`../src/behaviors/${name}.d.ts`, import.meta.url), "utf8");

const appBar = component("app-bar");
const bottomAppBar = component("bottom-app-bar");
const search = component("search");
const appBarPreview = preview("app-bar.html");
const searchPreview = preview("search.html");
const appBarJs = behavior("app-bar");
const searchJs = behavior("search");

test("baseline medium y large conservan su tipografía y geometría propias", () => {
  const medium = appBar.match(/\.m3-app-bar--medium\s*\{([^}]*)\}/s)?.[1];
  assert.ok(medium, "falta el bloque de medium baseline");
  assert.match(medium, /--m3-app-bar-height:\s*112px/);
  assert.match(
    medium,
    /--m3-app-bar-title-size:\s*var\(--md-sys-typescale-headline-small-size\)/,
  );
  assert.match(medium, /--m3-app-bar-padding-block-end:\s*var\(--space-5\)/);
  assert.match(medium, /--m3-app-bar-row-gap:\s*0px/);

  const large = appBar.match(/\.m3-app-bar--large\s*\{([^}]*)\}/s)?.[1];
  assert.ok(large, "falta el bloque de large baseline");
  assert.match(large, /--m3-app-bar-height:\s*152px/);
  assert.match(
    large,
    /--m3-app-bar-title-size:\s*var\(--md-sys-typescale-headline-medium-size\)/,
  );
  assert.match(
    large,
    /--m3-app-bar-padding-block-end:\s*calc\(var\(--space-5\) \+ var\(--space-1\)\)/,
  );
  assert.match(large, /--m3-app-bar-row-gap:\s*var\(--space-6\)/);

  const flexibleMedium = appBar.match(
    /\.m3-app-bar--medium-flexible\s*\{([^}]*)\}/s,
  )?.[1];
  assert.ok(flexibleMedium);
  assert.match(
    flexibleMedium,
    /--m3-app-bar-title-size:\s*var\(--md-sys-typescale-headline-medium-size\)/,
  );
  const flexibleLarge = appBar.match(
    /\.m3-app-bar--large-flexible\s*\{([^}]*)\}/s,
  )?.[1];
  assert.ok(flexibleLarge);
  assert.match(
    flexibleLarge,
    /--m3-app-bar-title-size:\s*var\(--md-sys-typescale-display-small-size\)/,
  );
});

test("app bar: elevación de scroll sin sombra por defecto y override por token", () => {
  assert.match(
    appBar,
    /--m3-app-bar-scrolled-elevation:\s*var\(--md-sys-elevation-level-0\)/,
  );
  assert.match(
    appBar,
    /\.m3-app-bar--scrolled\s*\{[^}]*box-shadow:\s*var\(--m3-app-bar-scrolled-elevation\)/s,
  );
  assert.match(appBarPreview, /m3-app-bar--scrolled/);
  assert.match(appBarPreview, /nivel 2|--m3-app-bar-scrolled-elevation/);
});

test("app bar: icono líder on-surface y acciones on-surface-variant", () => {
  assert.match(
    appBar,
    /\.m3-app-bar__leading \.m3-app-bar__icon-button\s*\{[^}]*color:\s*var\(--md-sys-color-on-surface\)/s,
  );
  assert.match(
    appBar,
    /\.m3-app-bar__icon-button\s*\{[^}]*color:\s*var\(--md-sys-color-on-surface-variant\)/s,
  );
});

test("app bar: búsqueda 312/50 %, roles propios y cambio al desplazar", () => {
  assert.match(
    appBar,
    /--m3-app-bar-search-min-inline-size:\s*312px/,
  );
  assert.match(
    appBar,
    /\.m3-app-bar--with-search \.m3-search\s*\{[^}]*min-inline-size:\s*0[^}]*max-inline-size:\s*var\(--m3-search-max-inline-size\)/s,
  );
  assert.match(
    appBar,
    /\.m3-app-bar--with-search \.m3-search\s*\{[^}]*inline-size:\s*min\([\s\S]*?max\(var\(--m3-app-bar-search-min-inline-size\),\s*var\(--m3-app-bar-search-ratio\)\)/s,
  );
  assert.match(
    appBar,
    /\.m3-app-bar--with-search \.m3-search\s*\{[^}]*background-color:\s*var\(--m3-app-bar-search-container\)/s,
  );
  assert.match(
    appBar,
    /--m3-app-bar-search-container:\s*var\(--md-sys-color-surface-container\)/,
  );
  assert.match(
    appBar,
    /--m3-app-bar-search-container-scrolled:\s*var\(--md-sys-color-surface-container-highest\)/,
  );
  assert.match(
    appBar,
    /\.m3-app-bar--with-search\.m3-app-bar--scrolled \.m3-search\s*\{[^}]*background-color:\s*var\(--m3-app-bar-search-container-scrolled\)/s,
  );
});

test("app bar: botón final filled/tonal/wide opt-in con una sola capa de estado", () => {
  assert.match(appBar, /\.m3-app-bar__icon-button--filled/);
  assert.match(appBar, /\.m3-app-bar__icon-button--tonal/);
  assert.match(appBar, /\.m3-app-bar__icon-button--wide/);
  assert.match(
    appBar,
    /\.m3-app-bar__icon-button--wide\s*\{[^}]*--m3-app-bar-button-inline-size:\s*52px[^}]*--m3-app-bar-button-layer-inline-size:\s*52px/s,
  );
  assert.match(
    appBar,
    /\.m3-app-bar__icon-button\.m3-app-bar__icon-button--filled\s*\{[^}]*color:\s*var\(--md-sys-color-on-primary\)/s,
  );
  assert.match(
    appBar,
    /\.m3-app-bar__icon-button\.m3-app-bar__icon-button--tonal\s*\{[^}]*color:\s*var\(--md-sys-color-on-secondary-container\)/s,
  );
  assert.match(appBarPreview, /m3-app-bar__icon-button--filled/);
  assert.match(appBarPreview, /m3-app-bar__icon-button--tonal/);
  assert.match(appBarPreview, /m3-app-bar__icon-button--wide/);
});

test("app bar: colapso permanece small al subir hasta volver arriba", () => {
  assert.deepEqual(nextCollapseState(0, 136, 64, false), {
    fraction: 0,
    latched: false,
  });
  assert.deepEqual(nextCollapseState(36, 136, 64, false), {
    fraction: 0.5,
    latched: false,
  });
  assert.deepEqual(nextCollapseState(72, 136, 64, false), {
    fraction: 1,
    latched: true,
  });
  // Ya colapsada: subir a mitad de camino no la reexpande.
  assert.deepEqual(nextCollapseState(30, 136, 64, true), {
    fraction: 1,
    latched: true,
  });
  // Solo vuelve a expandirse al llegar arriba.
  assert.deepEqual(nextCollapseState(0, 136, 64, true), {
    fraction: 0,
    latched: false,
  });
  assert.match(appBarJs, /nextCollapseState\(/);
  assert.match(appBarJs, /m3-app-bar--scrolled/);
  assert.match(appBarPreview, /m3-app-bar--sticky[\s\S]{0,200}data-m3-app-bar|data-m3-app-bar[\s\S]{0,200}m3-app-bar--sticky/);
});

test("search: lupa on-surface, anillo M3 de 3 px secondary y sin sombra por defecto", () => {
  assert.match(
    search,
    /\.m3-search__leading\s*\{[^}]*color:\s*var\(--md-sys-color-on-surface\)/s,
  );
  assert.match(search, /--m3-search-focus-ring-width:\s*3px/);
  assert.match(
    search,
    /--m3-search-focus-ring-color:\s*var\(--md-sys-color-secondary\)/,
  );
  assert.match(
    search,
    /\.m3-search:focus-within\s*\{[^}]*outline:\s*var\(--m3-search-focus-ring-width\) solid var\(--m3-search-focus-ring-color\)/s,
  );
  assert.match(search, /--m3-search-elevation:\s*var\(--md-sys-elevation-level-0\)/);
  assert.match(
    search,
    /\.m3-search\s*\{[^}]*box-shadow:\s*var\(--m3-search-elevation\)/s,
  );
  assert.match(
    search,
    /--m3-search-view-elevation:\s*var\(--md-sys-elevation-level-0\)/,
  );
  assert.match(
    search,
    /\.m3-search-view\s*\{[^}]*box-shadow:\s*var\(--m3-search-view-elevation\)/s,
  );
});

test("search: contained usa cabecera de 56 y docked contained separa formas con gap 2", () => {
  assert.match(
    search,
    /\.m3-search-view--contained:not\(\.m3-search-view--docked\)\s*\{[^}]*--m3-search-view-header-height:\s*56px/s,
  );
  assert.match(search, /--m3-search-view-split-gap:\s*calc\(var\(--space-1\) \/ 2\)/);
  assert.match(
    search,
    /\.m3-search-view--docked\.m3-search-view--contained\s*\{[^}]*padding:\s*var\(--space-1\)[^}]*gap:\s*var\(--m3-search-view-split-gap\)[^}]*background:\s*transparent/s,
  );
  assert.match(
    search,
    /\.m3-search-view--docked\.m3-search-view--contained > \.m3-search-view__header\s*\{[^}]*background:\s*var\(--md-sys-color-surface-container-high\)[^}]*border-radius:\s*var\(--md-sys-shape-corner-extra-large\)/s,
  );
  assert.match(
    search,
    /\.m3-search-view--docked\.m3-search-view--contained > \.m3-search-view__content\s*\{[^}]*background:\s*var\(--md-sys-color-surface-container-high\)[^}]*border-radius:\s*var\(--md-sys-shape-corner-extra-large\)/s,
  );
  assert.match(
    searchPreview,
    /class="m3-search-view m3-search-view--docked m3-search-view--contained"|class="m3-search-view m3-search-view--contained m3-search-view--docked"/,
  );
});

test("search: anuncio de sugerencias con región status y mensajes", () => {
  assert.equal(searchStatusMessage(0), "Sin resultados");
  assert.equal(searchStatusMessage(1), "1 resultado disponible");
  assert.equal(searchStatusMessage(3), "3 resultados disponibles");
  assert.match(searchJs, /MutationObserver/);
  assert.match(searchJs, /role",\s*"status"/);
  assert.match(searchJs, /aria-live",\s*"polite"/);
  assert.match(searchJs, /visually-hidden/);
  assert.match(searchJs, /data-m3-search-status/);
  assert.match(types("search"), /searchStatusMessage/);
  assert.match(types("search"), /announce\?:/);
  assert.match(types("search"), /statusMessage\?:/);
});

test("preview: app bar with search abre la vista de búsqueda", () => {
  const withSearch = searchPreview.match(
    /<header[^>]*m3-app-bar--with-search[^>]*>[\s\S]*?<\/header>/,
  )?.[0];
  assert.ok(withSearch);
  assert.match(withSearch, /data-m3-app-bar/);
  assert.match(withSearch, /data-m3-search-open="search-modal"/);
});

test("bottom app bar conserva su geometría y safe areas", () => {
  assert.match(bottomAppBar, /--m3-bottom-app-bar-height:\s*80px/);
  assert.match(
    bottomAppBar,
    /padding-block-end:\s*calc\(\s*var\(--space-2\) \+ env\(safe-area-inset-bottom, 0px\)\s*\)/s,
  );
  assert.match(bottomAppBar, /grid-template-columns:\s*minmax\(0, 1fr\) auto minmax\(0, 1fr\)/);
  assert.match(types("app-bar"), /nextCollapseState/);
});

/* --- Stubs mínimos para probar los behaviors sin dependencias DOM --------- */

class FakeElement extends EventTarget {
  constructor(tag = "DIV", classes = []) {
    super();
    this.tagName = tag;
    this._classes = new Set(classes);
    this._attrs = new Map();
    this._children = [];
    this._styles = new Map();
    this._text = "";
    this._visible = true;
    this._input = null;
    this.items = [];
    this.dataset = {};
    this.ownerDocument = null;
    this.hidden = false;
    this.tabIndex = 0;
    this.isConnected = true;
    this.value = "";
    const set = this._classes;
    this.classList = {
      contains: (name) => set.has(name),
      add: (name) => set.add(name),
      remove: (name) => set.delete(name),
      toggle: (name, force) => {
        const next = force === undefined ? !set.has(name) : Boolean(force);
        if (next) set.add(name);
        else set.delete(name);
        return next;
      },
    };
    this.style = {
      setProperty: (name, value) => this._styles.set(name, String(value)),
      removeProperty: (name) => this._styles.delete(name),
    };
  }
  get textContent() {
    return this._text;
  }
  set textContent(value) {
    this._text = String(value);
  }
  hasAttribute(name) {
    return this._attrs.has(name);
  }
  getAttribute(name) {
    return this._attrs.get(name) ?? null;
  }
  setAttribute(name, value) {
    this._attrs.set(name, String(value));
  }
  removeAttribute(name) {
    this._attrs.delete(name);
  }
  toggleAttribute(name, force) {
    const next = force === undefined ? !this.hasAttribute(name) : Boolean(force);
    if (next) this.setAttribute(name, "");
    else this.removeAttribute(name);
    return next;
  }
  matches(selector) {
    if (selector.includes(".m3-search-view")) return this._classes.has("m3-search-view");
    if (selector.includes("button")) return this.tagName === "BUTTON";
    return false;
  }
  querySelector(selector) {
    if (selector.includes("data-m3-search-status")) {
      return this._children.find((child) => child.hasAttribute("data-m3-search-status")) ?? null;
    }
    if (
      selector.includes("m3-search__input") ||
      selector.includes("m3-search-input") ||
      selector.includes("input[type='search']")
    ) {
      return this._input;
    }
    return null;
  }
  querySelectorAll(selector) {
    if (selector.includes("m3-list__row")) return this.items;
    if (selector.includes("a[href]")) return this._input ? [this._input] : [];
    return [];
  }
  closest() {
    return null;
  }
  append(...nodes) {
    for (const node of nodes) {
      node._parent = this;
      this._children.push(node);
    }
  }
  remove() {
    const parent = this._parent;
    if (!parent) return;
    parent._children = parent._children.filter((child) => child !== this);
    this._parent = null;
  }
  contains(node) {
    if (!node) return false;
    if (node === this) return true;
    return this._children.some((child) => child === node || child.contains(node));
  }
  getClientRects() {
    return this._visible ? [{}] : [];
  }
  focus() {
    if (this.ownerDocument) this.ownerDocument.activeElement = this;
  }
  blur() {
    if (this.ownerDocument?.activeElement === this) {
      this.ownerDocument.activeElement = null;
    }
  }
  select() {}
  show() {
    this.setAttribute("open", "");
  }
  close() {
    this.removeAttribute("open");
    this.dispatchEvent(new Event("close"));
  }
}

class FakeInput extends FakeElement {
  constructor() {
    super("INPUT");
  }
}

class FakeForm extends FakeElement {
  constructor() {
    super("FORM");
  }
}

class FakeDocument {
  constructor() {
    this.activeElement = null;
  }
  createElement() {
    const element = new FakeElement("P");
    element.ownerDocument = this;
    return element;
  }
  querySelectorAll() {
    return [];
  }
  querySelector() {
    return null;
  }
  getElementById() {
    return null;
  }
}

async function withSearchDom(run) {
  const saved = {
    Node: globalThis.Node,
    Element: globalThis.Element,
    HTMLElement: globalThis.HTMLElement,
    HTMLInputElement: globalThis.HTMLInputElement,
    HTMLFormElement: globalThis.HTMLFormElement,
    MutationObserver: globalThis.MutationObserver,
  };
  const observers = [];
  globalThis.Node = FakeElement;
  globalThis.Element = FakeElement;
  globalThis.HTMLElement = FakeElement;
  globalThis.HTMLInputElement = FakeInput;
  globalThis.HTMLFormElement = FakeForm;
  globalThis.MutationObserver = class {
    constructor(callback) {
      this.callback = callback;
      this.options = null;
      this.disconnected = false;
      observers.push(this);
    }
    observe(_target, options) {
      this.options = options;
    }
    disconnect() {
      this.disconnected = true;
    }
  };
  try {
    return await run(observers, saved);
  } finally {
    for (const [name, value] of Object.entries(saved)) {
      if (value === undefined) delete globalThis[name];
      else globalThis[name] = value;
    }
  }
}

function makeRow(doc) {
  const row = new FakeElement("BUTTON", ["m3-list__row"]);
  row.ownerDocument = doc;
  return row;
}

test("behavior search: initSearch e initAllSearches aceptan el propio formulario", () => {
  assert.match(searchJs, /root\.matches\("form\.m3-search"\)/);
  assert.match(searchJs, /scope\.matches\("form\.m3-search"\)/);
});

test("behavior search: el status se limpia al cerrar, reabrir y con 0 resultados", async () => {
  await withSearchDom(async (observers, saved) => {
    const doc = new FakeDocument();
    const view = new FakeElement("DIALOG", ["m3-search-view", "m3-search-view--block"]);
    view.ownerDocument = doc;
    const input = new FakeInput();
    input.ownerDocument = doc;
    view._input = input;
    view.append(input);
    const rows = [makeRow(doc), makeRow(doc), makeRow(doc)];
    view.items = rows;

    const controller = initSearch(view, { modal: false });
    const status = view.querySelector("[data-m3-search-status]");
    assert.ok(status, "debe crear la región status");
    assert.equal(status.getAttribute("role"), "status");
    assert.equal(status.getAttribute("aria-live"), "polite");
    assert.equal(observers.length, 1);
    assert.equal(observers[0].options.attributes, true);
    for (const attr of ["hidden", "style", "class", "aria-hidden", "disabled"]) {
      assert.ok(
        observers[0].options.attributeFilter.includes(attr),
        `falta observar ${attr}`,
      );
    }

    controller.open(null);
    assert.equal(status.textContent, "3 resultados disponibles");
    controller.close();
    assert.equal(status.textContent, "", "al cerrar no debe quedar texto");

    // Reabrir con 0 resultados no conserva el mensaje de la sesión anterior.
    view.items = [];
    controller.open(null);
    assert.equal(status.textContent, "");
    // La mutación hidden del propio view al abrir no anuncia "Sin resultados".
    observers[0].callback([
      { type: "attributes", target: view, attributeName: "hidden" },
    ]);
    await new Promise((resolve) => setTimeout(resolve, 5));
    assert.equal(status.textContent, "");
    // Las mutaciones del propio status no se reanuncian ni cambian el texto.
    observers[0].callback([{ target: status }]);
    await new Promise((resolve) => setTimeout(resolve, 5));
    assert.equal(status.textContent, "");

    // Mutación observada en la lista: anuncia 1 y luego sin resultados.
    view.items = [rows[0]];
    controller.close();
    controller.open(null);
    assert.equal(status.textContent, "1 resultado disponible");
    observers[0].callback([{ target: view }]);
    await new Promise((resolve) => setTimeout(resolve, 5));
    assert.equal(status.textContent, "1 resultado disponible");
    view.items = [];
    observers[0].callback([{ target: view }]);
    await new Promise((resolve) => setTimeout(resolve, 5));
    assert.equal(status.textContent, "Sin resultados");

    // Cierre externo del <dialog>: también limpia.
    view.items = [rows[0], rows[1]];
    controller.close();
    controller.open(null);
    assert.equal(status.textContent, "2 resultados disponibles");
    view.removeAttribute("open");
    view.dispatchEvent(new Event("close"));
    assert.equal(controller.isOpen, false);
    assert.equal(status.textContent, "");

    controller.destroy();
    assert.equal(view.querySelector("[data-m3-search-status]"), null);
    assert.equal(observers[0].disconnected, true);
    assert.equal(saved.Node === undefined || typeof saved.Node === "function", true);
  });
});

function makeClassList(initial = []) {
  const set = new Set(initial);
  return {
    contains: (name) => set.has(name),
    add: (name) => set.add(name),
    remove: (name) => set.delete(name),
    toggle: (name, force) => {
      const next = force === undefined ? !set.has(name) : Boolean(force);
      if (next) set.add(name);
      else set.delete(name);
      return next;
    },
  };
}

function makeScroller() {
  const listeners = new Map();
  return {
    scrollTop: 0,
    style: {},
    addEventListener(type, callback) {
      listeners.set(type, callback);
    },
    removeEventListener(type, callback) {
      if (listeners.get(type) === callback) listeners.delete(type);
    },
    emit(type) {
      listeners.get(type)?.();
    },
    hasListener(type) {
      return listeners.has(type);
    },
  };
}

test("behavior app-bar: --scrolled automático y destroy restaura el estado inicial", () => {
  const scroller = makeScroller();
  const bar = {
    classList: makeClassList(["m3-app-bar", "m3-app-bar--sticky", "m3-app-bar--scrolled"]),
    getAttribute: () => null,
    matches: () => true,
  };
  const controller = initAppBar(bar, { scrollContainer: scroller });
  assert.equal(scroller.hasListener("scroll"), true);
  assert.equal(bar.classList.contains("m3-app-bar--scrolled"), false);
  scroller.scrollTop = 40;
  scroller.emit("scroll");
  assert.equal(bar.classList.contains("m3-app-bar--scrolled"), true);
  scroller.scrollTop = 0;
  scroller.emit("scroll");
  assert.equal(bar.classList.contains("m3-app-bar--scrolled"), false);
  controller.destroy();
  assert.equal(scroller.hasListener("scroll"), false);
  assert.equal(bar.classList.contains("m3-app-bar--scrolled"), true);

  const scroller2 = makeScroller();
  const bar2 = {
    classList: makeClassList(["m3-app-bar", "m3-app-bar--sticky"]),
    getAttribute: () => null,
    matches: () => true,
  };
  const controller2 = initAppBar(bar2, { scrollContainer: scroller2 });
  scroller2.scrollTop = 10;
  scroller2.emit("scroll");
  assert.equal(bar2.classList.contains("m3-app-bar--scrolled"), true);
  controller2.destroy();
  assert.equal(bar2.classList.contains("m3-app-bar--scrolled"), false);
});

test("behavior app-bar: el pestillo real permanece colapsado al subir y expande en 0", () => {
  const previousWindow = globalThis.window;
  const previousGetComputedStyle = globalThis.getComputedStyle;
  const previousResizeObserver = globalThis.ResizeObserver;
  const previousRequestAnimationFrame = globalThis.requestAnimationFrame;
  let resizeCallback = null;
  globalThis.ResizeObserver = class {
    constructor(callback) {
      resizeCallback = callback;
    }
    observe() {}
    disconnect() {}
  };
  globalThis.requestAnimationFrame = (callback) => {
    callback(performance.now());
    return 1;
  };
  globalThis.window = {
    setTimeout: (callback, delay) => setTimeout(callback, delay),
    scrollY: 0,
  };
  globalThis.getComputedStyle = () => ({
    getPropertyValue: (name) => (name === "--m3-app-bar-height" ? "136px" : ""),
  });
  try {
    const scroller = makeScroller();
    const attrs = new Map();
    const styles = new Map();
    const classes = new Set(["m3-app-bar", "m3-app-bar--medium-flexible", "m3-app-bar--collapse"]);
    const group = () => ({
      attributes: new Map(),
      setAttribute(name, value) {
        this.attributes.set(name, String(value));
      },
      removeAttribute(name) {
        this.attributes.delete(name);
      },
      getAttribute(name) {
        return this.attributes.get(name) ?? null;
      },
    });
    const expanded = group();
    const collapsed = group();
    const bar = {
      classList: {
        contains: (name) => classes.has(name),
        add: (name) => classes.add(name),
        remove: (name) => classes.delete(name),
        toggle: (name, force) => {
          const next = force === undefined ? !classes.has(name) : Boolean(force);
          if (next) classes.add(name);
          else classes.delete(name);
          return next;
        },
      },
      style: {
        setProperty: (name, value) => styles.set(name, String(value)),
        removeProperty: (name) => styles.delete(name),
        getPropertyValue: (name) => styles.get(name) ?? "",
        getPropertyPriority: () => "",
      },
      getAttribute: (name) => attrs.get(name) ?? null,
      setAttribute: (name, value) => attrs.set(name, String(value)),
      removeAttribute: (name) => attrs.delete(name),
      hasAttribute: (name) => attrs.has(name),
      toggleAttribute(name, force) {
        const next = force === undefined ? !attrs.has(name) : Boolean(force);
        if (next) attrs.set(name, "");
        else attrs.delete(name);
        return next;
      },
      matches: () => true,
      querySelector(selector) {
        if (selector.includes("--expanded")) return expanded;
        if (selector.includes("--collapsed")) return collapsed;
        return null;
      },
      getBoundingClientRect: () => ({ height: 136 }),
      parentElement: null,
    };
    const controller = initAppBar(bar, { scrollContainer: scroller });
    assert.equal(bar.hasAttribute("data-m3-app-bar-collapsed"), false);
    assert.equal(styles.get("--m3-app-bar-collapse"), "0");
    assert.equal(expanded.getAttribute("aria-hidden"), "false");
    assert.equal(collapsed.getAttribute("aria-hidden"), "true");

    scroller.scrollTop = 136;
    scroller.emit("scroll");
    assert.equal(bar.hasAttribute("data-m3-app-bar-collapsed"), true);
    assert.equal(styles.get("--m3-app-bar-collapse"), "1");
    assert.equal(classes.has("m3-app-bar--scrolled"), true);
    assert.equal(expanded.getAttribute("aria-hidden"), "true");
    assert.equal(collapsed.getAttribute("aria-hidden"), "false");

    // El ResizeObserver mide expanded sin dejar la barra visualmente expandida
    // mientras el estado lógico sigue colapsado (mismo alto no llama a update).
    resizeCallback?.([]);
    assert.equal(styles.get("--m3-app-bar-collapse"), "1");
    assert.equal(bar.hasAttribute("data-m3-app-bar-collapsed"), true);

    scroller.scrollTop = 30;
    scroller.emit("scroll");
    assert.equal(bar.hasAttribute("data-m3-app-bar-collapsed"), true);
    assert.equal(styles.get("--m3-app-bar-collapse"), "1");
    assert.equal(expanded.getAttribute("aria-hidden"), "true");
    assert.equal(collapsed.getAttribute("aria-hidden"), "false");

    scroller.scrollTop = 0;
    scroller.emit("scroll");
    assert.equal(bar.hasAttribute("data-m3-app-bar-collapsed"), false);
    assert.equal(styles.get("--m3-app-bar-collapse"), "0");
    assert.equal(expanded.getAttribute("aria-hidden"), "false");
    assert.equal(collapsed.getAttribute("aria-hidden"), "true");

    controller.destroy();
    assert.equal(scroller.hasListener("scroll"), false);
    assert.equal(attrs.has("data-m3-app-bar-collapsed"), false);
    assert.equal(styles.has("--m3-app-bar-collapse"), false);
    assert.equal(classes.has("m3-app-bar--scrolled"), false);
  } finally {
    if (previousWindow === undefined) delete globalThis.window;
    else globalThis.window = previousWindow;
    if (previousGetComputedStyle === undefined) {
      delete globalThis.getComputedStyle;
    } else {
      globalThis.getComputedStyle = previousGetComputedStyle;
    }
    if (previousResizeObserver === undefined) delete globalThis.ResizeObserver;
    else globalThis.ResizeObserver = previousResizeObserver;
    if (previousRequestAnimationFrame === undefined) {
      delete globalThis.requestAnimationFrame;
    } else {
      globalThis.requestAnimationFrame = previousRequestAnimationFrame;
    }
  }
});
