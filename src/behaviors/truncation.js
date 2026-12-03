/**
 * Truncation — revela el texto completo de un elemento truncado con `title`.
 *
 * El CSS dibuja la elipsis o el `line-clamp`, pero no puede exponer el texto
 * que oculta. Este módulo comprueba si el contenido desborda y, solo entonces,
 * copia el texto a `title`; si deja de desbordar, retira el `title` que puso.
 * Respeta un `title` escrito por el consumidor y se recalcula al redimensionar
 * o cambiar el texto.
 *
 * Contrato: los elementos que el CSS recorta por diseño (chip, toolbar,
 * snackbar, carousel, list--truncate, menu) se autoinicializan. Para cualquier
 * otro elemento, añade `data-m3-truncation`. El módulo no toca elementos sin
 * desborde y respeta un `title` escrito por el consumidor.
 *
 * API:
 *   initTruncation(element) → controlador
 *   initAllTruncations(scope) → controladores
 *
 * Sin dependencias, ESM. El CSS no importa este archivo.
 */

const EXPLICIT = "[data-m3-truncation]";
/* Los elementos que el CSS recorta por diseño se autoinicializan: el behavior
 * solo actúa si de verdad hay desborde y respeta un title existente. Para
 * cualquier otro elemento, usá `data-m3-truncation`. */
const AUTO = [
  ".m3-chip__label",
  ".m3-toolbar__title",
  ".m3-snackbar__message",
  ".m3-snackbar__action-label",
  ".m3-carousel__title",
  ".m3-carousel__label",
  ".m3-list--truncate .m3-list__label",
  ".m3-list--truncate .m3-list__supporting",
  ".m3-menu__shortcut",
  ".m3-menu__field-value",
].join(",");
const SELECTOR = `${EXPLICIT},${AUTO}`;
const REGISTRY = new WeakMap();
let resizeObserver = null;
let windowBound = false;

function bindWindowResize() {
  if (windowBound || typeof window === "undefined" || typeof document === "undefined") return;
  windowBound = true;
  window.addEventListener(
    "resize",
    () => {
      for (const element of document.querySelectorAll(SELECTOR)) sync(element);
    },
    { passive: true },
  );
}

function normalize(text) {
  return (text || "").replace(/\s+/g, " ").trim();
}

function isTruncated(element) {
  const style = getComputedStyle(element);
  const horizontal =
    style.textOverflow === "ellipsis" &&
    element.scrollWidth > element.clientWidth + 1;
  const vertical = element.scrollHeight > element.clientHeight + 1;
  return horizontal || vertical;
}

function sync(element) {
  const state = REGISTRY.get(element);
  if (!state) return;
  if (!element.isConnected) {
    state.controller.destroy();
    return;
  }
  const text = normalize(element.textContent);
  if (!text) return;
  if (!isTruncated(element)) {
    if (state.applied) {
      element.removeAttribute("title");
      state.applied = false;
    }
    return;
  }
  if (!state.applied && element.hasAttribute("title")) return;
  if (element.getAttribute("title") === text) return;
  element.setAttribute("title", text);
  state.applied = true;
}

function getResizeObserver() {
  if (resizeObserver || typeof ResizeObserver === "undefined") return null;
  resizeObserver = new ResizeObserver((entries) => {
    for (const entry of entries) sync(entry.target);
  });
  return resizeObserver;
}

/**
 * Conecta un elemento truncable. Idempotente.
 * @param {Element} element
 * @returns {{ element: Element, refresh(): void, destroy(): void } | null}
 */
function initTruncation(element) {
  if (!(element instanceof HTMLElement)) return null;
  if (REGISTRY.has(element)) return REGISTRY.get(element).controller;

  const state = { applied: false, controller: null };
  const controller = {
    element,
    refresh() {
      sync(element);
    },
    destroy() {
      state.observer?.disconnect();
      getResizeObserver()?.unobserve(element);
      if (state.applied) element.removeAttribute("title");
      REGISTRY.delete(element);
    },
  };
  state.controller = controller;
  REGISTRY.set(element, state);

  getResizeObserver()?.observe(element);

  if (typeof MutationObserver !== "undefined") {
    state.observer = new MutationObserver(() => sync(element));
    state.observer.observe(element, {
      childList: true,
      characterData: true,
      subtree: true,
    });
  }

  // El layout puede no estar listo durante el DOMContentLoaded; un frame
  // después ya hay medidas. `requestAnimationFrame` no existe en SSR.
  const view = element.ownerDocument?.defaultView;
  if (view?.requestAnimationFrame) view.requestAnimationFrame(() => sync(element));
  else sync(element);

  return controller;
}

/**
 * Conecta todos los `[data-m3-truncation]` del ámbito.
 * @param {Document | ShadowRoot | Element} [scope]
 * @returns {Array<{ element: Element, refresh(): void, destroy(): void }>}
 */
function initAllTruncations(scope) {
  const root = scope ?? (typeof document !== "undefined" ? document : null);
  if (!root) return [];
  const roots = [];
  if (root instanceof Element && root.matches(SELECTOR)) roots.push(root);
  roots.push(...root.querySelectorAll(SELECTOR));
  bindWindowResize();
  return roots
    .map((element) => initTruncation(element))
    .filter(Boolean);
}

if (typeof document !== "undefined" && !globalThis.__M3_MANUAL_INIT__) {
  const boot = () => {
    if (document.querySelector(SELECTOR)) initAllTruncations();
  };
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot, { once: true });
  } else {
    boot();
  }
}

export { initTruncation, initAllTruncations };
