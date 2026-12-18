import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { initMenu, menuVerticalPlacement } from "../src/behaviors/menu.js";

const read = (path) =>
  readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const css = read("src/components/menu.css");
const preview = read("preview/menu.html");
const behavior = read("src/behaviors/menu.js");
const types = read("src/behaviors/menu.d.ts");

test("menú: el ítem seleccionado morpha la forma con el token de 8 dp", () => {
  assert.match(
    css,
    /--m3-menu-item-selected-shape:\s*var\(--md-sys-shape-corner-small\)/,
  );
  assert.match(
    css,
    /\.m3-menu__item\s*\{[\s\S]*?border-radius var\(--md-sys-motion-spatial-fast\)/,
  );
  assert.match(
    css,
    /\.m3-menu__item\[aria-checked="true"\],\s*\.m3-menu__item--selected\s*\{[^}]*border-radius:\s*var\(--m3-menu-item-selected-shape\)/,
  );
});

test("menú: la variante vibrant usa el mapeo tertiary-container/tertiary", () => {
  const vibrant = css.match(/\.m3-menu--vibrant\s*\{([^}]*)\}/)?.[1];
  assert.ok(vibrant, "falta el bloque .m3-menu--vibrant");
  assert.match(
    vibrant,
    /--m3-menu-container-color:\s*var\(--md-sys-color-tertiary-container\)/,
  );
  assert.match(
    vibrant,
    /--m3-menu-label-color:\s*var\(--md-sys-color-on-tertiary-container\)/,
  );
  assert.match(
    vibrant,
    /--m3-menu-selected-container-color:\s*var\(--md-sys-color-tertiary\)/,
  );
  assert.match(
    vibrant,
    /--m3-menu-selected-label-color:\s*var\(--md-sys-color-on-tertiary\)/,
  );
  assert.match(
    css,
    /\.m3-menu__item\[aria-checked="true"\],\s*\.m3-menu__item--selected\s*\{[^}]*background:\s*var\(--m3-menu-selected-container-color\)[^}]*color:\s*var\(--m3-menu-selected-label-color\)/,
  );
});

test("menú: estado activo del ítem con submenú y contenedor padre inactivo", () => {
  assert.match(
    css,
    /\.m3-menu__item\[aria-expanded="true"\]::before\s*\{[^}]*opacity:\s*var\(--state-hover\)/,
  );
  assert.match(
    css,
    /\.m3-menu\[data-m3-menu-submenu-open\]\s*\{[^}]*border-radius:\s*var\(--m3-menu-container-inactive-shape\)/,
  );
  const base = css.match(/\.m3-menu\s*\{([^}]*)\}/s)?.[1];
  assert.ok(base, "falta el bloque base de .m3-menu");
  assert.match(base, /border-radius:\s*var\(--m3-menu-container-active-shape\)/);
  assert.doesNotMatch(base, /--m3-menu-container-shape/);
  assert.match(
    css,
    /--m3-menu-container-active-shape:\s*var\(--md-sys-shape-corner-large\)/,
  );
  assert.match(
    css,
    /--m3-menu-container-inactive-shape:\s*var\(--md-sys-shape-corner-medium\)/,
  );
});

test("menú: gap de grupo usa tokens M3 y no hay forma de grupo muerta", () => {
  assert.match(css, /--m3-menu-group-gap:\s*var\(--space-0-5\)/);
  assert.match(css, /--m3-menu-group-padding:\s*var\(--space-0-5\)/);
  assert.match(
    css,
    /\.m3-menu__gap\s*\{[^}]*block-size:\s*calc\([\s\S]*?--m3-menu-group-gap[\s\S]*?--m3-menu-group-padding/,
  );
  assert.doesNotMatch(css, /--m3-menu-group-shape/);
  assert.doesNotMatch(css, /\.m3-menu__group\s*\{[^}]*border-radius/);
});

test("menú: disparador expandido conserva pressed y el campo gira la flecha", () => {
  assert.match(
    css,
    /:is\(\.m3-menu__trigger, \[data-m3-menu-trigger\]\):not\(\.m3-menu__item\)\[aria-expanded="true"\]:not\(:disabled\)::before\s*\{[^}]*opacity:\s*var\(--state-pressed\)/,
  );
  assert.match(
    css,
    /\.m3-menu__field\[aria-expanded="true"\]\s*\{[^}]*border-color:\s*var\(--md-sys-color-on-surface\)/,
  );
  assert.match(
    css,
    /\.m3-menu__field\[aria-expanded="true"\]\s+\.m3-icon\s*\{[^}]*transform:\s*rotate\(180deg\)/,
  );
});

test("menú: iconos directos miden 20 px y el chevron de submenú se espeja en RTL", () => {
  assert.match(
    css,
    /\.m3-menu__leading\.m3-icon,\s*\.m3-menu__trailing\.m3-icon\s*\{[^}]*font-size:\s*var\(--m3-menu-icon-size\)/,
  );
  assert.match(
    css,
    /:dir\(rtl\)\s+\.m3-menu__item\[aria-haspopup="menu"\][^{]*\{[^}]*scaleX\(-1\)/,
  );
});

test("menú: forced-colors conserva foco de 3 px y selección Highlight", () => {
  const forced = css.match(/@media \(forced-colors: active\)\s*\{([\s\S]*?)\n\}/)?.[1];
  assert.ok(forced, "falta el bloque forced-colors");
  assert.match(forced, /\.m3-menu__item:focus-visible\s*\{[^}]*outline:\s*3px solid CanvasText/);
  assert.match(
    forced,
    /\.m3-menu__item\[aria-checked="true"\]([\s\S]*?)\{[^}]*outline:\s*3px solid Highlight/,
  );
});

test("preview: demuestra vibrant, gap y mantiene las secciones del TOC", () => {
  assert.match(preview, /class="m3-menu m3-menu--vibrant/);
  assert.match(preview, /class="m3-menu__gap"/);
  const wide = [...preview.matchAll(/<section class="wide"[^>]*>[\s\S]*?<h2[^>]*>([^<]+)<\/h2>/g)];
  assert.deepEqual(
    wide.map((match) => match[1].trim()),
    ["320 px", "Paridad con el kit"],
  );
});

test("behavior: el submenú abierto marca el contenedor padre como inactivo", () => {
  assert.match(behavior, /data-m3-menu-submenu-open/);
  assert.match(behavior, /setAttribute\("data-m3-menu-submenu-open"/);
  assert.match(behavior, /removeAttribute\("data-m3-menu-submenu-open"/);
});

test("behavior: recoloca en scroll/resize y retira los listeners al cerrar", () => {
  assert.match(behavior, /addEventListener\("scroll",\s*onViewportChange,\s*true\)/);
  assert.match(behavior, /removeEventListener\("scroll",\s*onViewportChange,\s*true\)/);
  assert.match(behavior, /addEventListener\("resize",\s*onViewportChange\)/);
  assert.match(behavior, /removeEventListener\("resize",\s*onViewportChange\)/);
});

test("behavior: el registro global usa WeakRef y declara parent en tipos", () => {
  assert.match(behavior, /new WeakRef\(/);
  assert.match(behavior, /\.deref\(\)/);
  assert.match(types, /readonly parent: MenuController \| null/);
});

test("behavior: abrir de nuevo un submenú ya abierto mueve el foco al hijo", () => {
  assert.match(
    behavior,
    /if \(open\) \{\s*if \(focus\) focusItem\(focusLast \? "last" : 0\);\s*return;\s*\}/,
  );
});


test("menú: la colocación vertical elige el lado con más hueco y su medida", () => {
  assert.deepEqual(menuVerticalPlacement(28, 708), { side: "below", room: 708 });
  assert.deepEqual(menuVerticalPlacement(688, 48), { side: "above", room: 688 });
  assert.deepEqual(menuVerticalPlacement(100, 100), { side: "below", room: 100 });
  assert.deepEqual(menuVerticalPlacement(-10, -20), { side: "below", room: 0 });
});

test("menú: fitToViewport recalcula el lado al hacer scroll y no recorta con el lado obsoleto", (t) => {
  const previous = {
    requestAnimationFrame: globalThis.requestAnimationFrame,
    cancelAnimationFrame: globalThis.cancelAnimationFrame,
    getComputedStyle: globalThis.getComputedStyle,
    Node: globalThis.Node,
  };
  const makeStyle = () => {
    const style = {
      removeProperty(name) {
        const key = name.replace(/-([a-z])/g, (_, letter) => letter.toUpperCase());
        delete style[key];
      },
      setProperty(name, value) {
        style[name] = value;
      },
    };
    return style;
  };
  let nextFrame = 0;
  const frames = new Map();
  globalThis.requestAnimationFrame = (callback) => {
    nextFrame += 1;
    frames.set(nextFrame, callback);
    return nextFrame;
  };
  globalThis.cancelAnimationFrame = (id) => {
    frames.delete(id);
  };
  globalThis.getComputedStyle = () => ({ transform: "none", transformOrigin: "0 0" });
  globalThis.Node = class Node {};
  t.after(() => {
    for (const [name, value] of Object.entries(previous)) {
      if (value === undefined) delete globalThis[name];
      else globalThis[name] = value;
    }
  });
  const flushFrames = () => {
    const pending = [...frames.values()];
    frames.clear();
    for (const callback of pending) callback();
  };

  let triggerRect = { top: 40, bottom: 80, left: 20, right: 120 };
  const classSet = new Set();
  const menuListeners = new Map();
  const docListeners = new Map();
  const view = {
    innerWidth: 400,
    innerHeight: 800,
    addEventListener() {},
    removeEventListener() {},
  };
  const doc = {
    defaultView: view,
    activeElement: null,
    getElementById(id) {
      return id === "menu-test" ? menu : null;
    },
    addEventListener(type, fn, capture) {
      if (!docListeners.has(type)) docListeners.set(type, []);
      docListeners.get(type).push({ fn, capture });
    },
    removeEventListener(type, fn, capture) {
      const list = docListeners.get(type) ?? [];
      docListeners.set(
        type,
        list.filter((entry) => entry.fn !== fn || entry.capture !== capture),
      );
    },
  };
  const menu = {
    id: "menu-test",
    hidden: false,
    offsetWidth: 200,
    offsetHeight: 600,
    ownerDocument: doc,
    style: makeStyle(),
    dataset: {},
    attrs: new Map(),
    classList: {
      contains: (name) => classSet.has(name),
      add: (name) => classSet.add(name),
      remove: (name) => classSet.delete(name),
    },
    setAttribute(name, value) {
      this.attrs.set(name, String(value));
    },
    getAttribute(name) {
      return this.attrs.get(name) ?? null;
    },
    hasAttribute(name) {
      return this.attrs.has(name);
    },
    removeAttribute(name) {
      this.attrs.delete(name);
    },
    addEventListener(type, fn) {
      menuListeners.set(type, fn);
    },
    removeEventListener(type, fn) {
      if (menuListeners.get(type) === fn) menuListeners.delete(type);
    },
    getBoundingClientRect() {
      const above = this.dataset.m3MenuSide === "above";
      const top = above
        ? triggerRect.top - 4 - this.offsetHeight
        : triggerRect.bottom + 4;
      return {
        left: 20,
        top,
        right: 220,
        bottom: top + this.offsetHeight,
        width: 200,
        height: this.offsetHeight,
      };
    },
  };
  const trigger = {
    ownerDocument: doc,
    parentElement: null,
    style: makeStyle(),
    attrs: new Map(),
    matches: () => true,
    closest: () => null,
    setAttribute(name, value) {
      this.attrs.set(name, String(value));
    },
    getAttribute(name) {
      return this.attrs.get(name) ?? null;
    },
    hasAttribute(name) {
      return this.attrs.has(name);
    },
    removeAttribute(name) {
      this.attrs.delete(name);
    },
    addEventListener() {},
    removeEventListener() {},
    focus() {},
    getBoundingClientRect() {
      return { ...triggerRect };
    },
  };
  trigger.setAttribute("data-m3-menu-trigger", "");
  trigger.setAttribute("aria-controls", "menu-test");
  menu.ownerDocument = doc;

  const controller = initMenu(trigger);
  controller.open({ focus: false });
  flushFrames();
  assert.equal(controller.isOpen, true);
  assert.equal(menu.dataset.m3MenuSide, "below");
  assert.equal(menu.style.maxBlockSize, undefined);

  // La página se desplaza: el ancla queda cerca del borde inferior.
  triggerRect = { top: 700, bottom: 740, left: 20, right: 120 };
  const scroll = docListeners.get("scroll")?.[0]?.fn;
  assert.equal(typeof scroll, "function");
  scroll({ type: "scroll", target: doc });
  flushFrames();
  assert.equal(menu.dataset.m3MenuSide, "above");
  assert.equal(menu.style.maxBlockSize, undefined);
  controller.destroy();
  assert.equal(trigger.getAttribute("aria-controls"), "menu-test");
  assert.equal(trigger.getAttribute("aria-haspopup"), null);
  assert.equal(trigger.getAttribute("aria-expanded"), null);
  assert.equal(menu.hasAttribute("role"), false);
  assert.equal(menu.getAttribute("popover"), null);
  assert.equal(menu.hasAttribute("hidden"), false);
});
