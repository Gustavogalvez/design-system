/**
 * Toolbar: navegación por flechas con un solo tab-stop.
 *
 * Un `role="toolbar"` promete que las flechas mueven el foco entre controles y
 * que `Tab` no recorre uno a uno. Este módulo aplica roving tabindex sin tocar
 * el markup: el primer control habilitado queda tabulable y el resto a −1.
 *
 * Uso:
 *   import { initToolbars } from "./src/behaviors/toolbar.js";
 *   initToolbars();            // todas las [role="toolbar"] del documento
 *   initToolbar(el);           // una sola, devuelve { destroy() }
 */

const SELECTOR = '[role="toolbar"]';
const FOCUSABLE =
  'button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

const views = new WeakMap();

function items(toolbar) {
  return [...toolbar.querySelectorAll(FOCUSABLE)].filter(
    (el) => el.getAttribute("aria-disabled") !== "true",
  );
}

/** Deja un único control en el orden de tabulación. */
function rove(toolbar, active) {
  for (const item of items(toolbar)) {
    item.tabIndex = item === active ? 0 : -1;
  }
}

function initToolbar(toolbar, { rtl = null } = {}) {
  if (!(toolbar instanceof HTMLElement)) {
    throw new TypeError("initToolbar necesita un elemento.");
  }
  if (views.has(toolbar)) return views.get(toolbar);

  const initial = items(toolbar)[0];
  if (initial) rove(toolbar, initial);

  const isRtl = () =>
    rtl ?? getComputedStyle(toolbar).direction === "rtl";

  const onKeydown = (event) => {
    if (event.defaultPrevented) return;

    const list = items(toolbar);
    if (list.length === 0) return;

    const index = list.indexOf(document.activeElement);
    const step = isRtl() ? -1 : 1;
    let next = null;

    switch (event.key) {
      case "ArrowRight":
        next = list[(index + step + list.length) % list.length];
        break;
      case "ArrowLeft":
        next = list[(index - step + list.length) % list.length];
        break;
      case "Home":
        next = list[0];
        break;
      case "End":
        next = list[list.length - 1];
        break;
      default:
        return;
    }

    event.preventDefault();
    rove(toolbar, next);
    next.focus();
  };

  /* Al enfocar con el ratón, el control tocado pasa a ser el tabulable. */
  const onFocusIn = (event) => {
    if (items(toolbar).includes(event.target)) {
      rove(toolbar, event.target);
    }
  };

  toolbar.addEventListener("keydown", onKeydown);
  toolbar.addEventListener("focusin", onFocusIn);

  const api = {
    destroy() {
      toolbar.removeEventListener("keydown", onKeydown);
      toolbar.removeEventListener("focusin", onFocusIn);
      for (const item of items(toolbar)) item.removeAttribute("tabindex");
      views.delete(toolbar);
    },
  };

  views.set(toolbar, api);
  return api;
}

function initToolbars(scope = document) {
  const roots = [];
  /* Igual que el resto de módulos: el propio ámbito cuenta si es una toolbar. */
  if (
    typeof Element !== "undefined" &&
    scope instanceof Element &&
    scope.matches(SELECTOR)
  ) {
    roots.push(scope);
  }
  roots.push(...scope.querySelectorAll(SELECTOR));
  return roots.map((el) => initToolbar(el));
}

if (typeof document !== "undefined" && !globalThis.__M3_MANUAL_INIT__) {
  const boot = () => {
    if (document.querySelector(SELECTOR)) initToolbars();
  };
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot, { once: true });
  } else {
    boot();
  }
}

export { initToolbar, initToolbars };
