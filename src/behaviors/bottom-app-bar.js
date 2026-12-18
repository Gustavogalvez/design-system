/**
 * Bottom app bar — comportamiento opcional (ESM, sin dependencias).
 *
 * El CSS resuelve acciones, FAB, centrado, RTL y safe areas. Este módulo
 * añade la ocultación por scroll de `BottomAppBarScrollBehavior` (Compose):
 * con `.m3-bottom-app-bar--scroll-hide` (u `options.hideOnScroll`) la barra
 * se oculta al bajar y reaparece al subir. La barra permanece visible en el
 * tope del scroll y mientras el foco está dentro de ella.
 *
 * El contenedor de scroll sale de `options.scrollContainer`, del atributo
 * `data-m3-bottom-app-bar-scroll` (selector), del ancestro con overflow o de
 * `window`.
 *
 * API: `initBottomAppBar(root, options)`, `initAllBottomAppBars(scope)`.
 * El módulo se autoinicializa sobre los `.m3-bottom-app-bar` existentes.
 */

import { activeElementDeep } from "./_shared.js";

const BAR_SELECTOR = ".m3-bottom-app-bar";
const SCROLL_HIDE_CLASS = "m3-bottom-app-bar--scroll-hide";
const HIDDEN_CLASS = "m3-bottom-app-bar--hidden";
const SCROLL_THRESHOLD = 8;
const instances = new WeakMap();

/**
 * Estado `hidden` tras un evento de scroll, con histéresis para no parpadear.
 * En el tope siempre se muestra la barra.
 * @param {number} previousY
 * @param {number} currentY
 * @param {boolean} hidden
 * @param {number} [threshold=8]
 * @returns {boolean}
 */
export function nextHiddenOnScroll(
  previousY,
  currentY,
  hidden,
  threshold = SCROLL_THRESHOLD,
) {
  if (currentY <= 0) return false;
  const delta = currentY - previousY;
  if (delta > threshold) return true;
  if (delta < -threshold) return false;
  return hidden;
}

function nearestScrollable(element) {
  let node = element.parentElement;
  while (node && node !== node.ownerDocument?.documentElement) {
    const view = node.ownerDocument?.defaultView;
    const overflow = view ? view.getComputedStyle(node).overflowY : "";
    if (
      (overflow === "auto" || overflow === "scroll" || overflow === "overlay") &&
      node.scrollHeight > node.clientHeight
    ) {
      return node;
    }
    node = node.parentElement;
  }
  return null;
}

function readScroll(container) {
  return container ? container.scrollTop : window.scrollY;
}

/**
 * Inicializa una bottom app bar. Idempotente por raíz.
 * @param {Element} root Elemento `.m3-bottom-app-bar`.
 * @param {{ scrollContainer?: Element | null, hideOnScroll?: boolean }} [options]
 */
export function initBottomAppBar(root, options = {}) {
  if (!root?.matches?.(BAR_SELECTOR)) {
    throw new TypeError("initBottomAppBar: no se encontró la bottom app bar");
  }
  if (instances.has(root)) return instances.get(root);

  const selector = root
    .getAttribute("data-m3-bottom-app-bar-scroll")
    ?.trim();
  let targetedContainer = null;
  if (selector) {
    try {
      targetedContainer = root.ownerDocument?.querySelector(selector) ?? null;
    } catch {
      /* Un selector inválido no debe romper el auto-init: se ignora. */
    }
  }
  const scrollContainer =
    options.scrollContainer ??
    targetedContainer ??
    nearestScrollable(root) ??
    null;
  const addedScrollHide =
    options.hideOnScroll === true && !root.classList.contains(SCROLL_HIDE_CLASS);
  if (addedScrollHide) root.classList.add(SCROLL_HIDE_CLASS);
  const hideOnScroll =
    options.hideOnScroll ?? root.classList.contains(SCROLL_HIDE_CLASS);

  let hidden = false;
  const activeAtInit = activeElementDeep(root.ownerDocument);
  let pinned = Boolean(activeAtInit && root.contains(activeAtInit));
  let lastY = readScroll(scrollContainer);

  function setHidden(next) {
    if (next === hidden) return;
    hidden = next;
    root.classList.toggle(HIDDEN_CLASS, hidden);
  }

  function onFocusIn() {
    pinned = true;
    setHidden(false);
  }

  function onFocusOut(event) {
    const next = event.relatedTarget;
    if (next && root.contains(next)) return;
    pinned = false;
    lastY = readScroll(scrollContainer);
  }

  function onScroll() {
    const currentY = readScroll(scrollContainer);
    if (pinned || currentY <= 0) {
      lastY = currentY;
      setHidden(false);
      return;
    }
    setHidden(nextHiddenOnScroll(lastY, currentY, hidden, SCROLL_THRESHOLD));
    lastY = currentY;
  }

  if (hideOnScroll) {
    root.addEventListener("focusin", onFocusIn);
    root.addEventListener("focusout", onFocusOut);
  }

  const scrollSource = scrollContainer ?? window;
  if (hideOnScroll && typeof scrollSource.addEventListener === "function") {
    scrollSource.addEventListener("scroll", onScroll, { passive: true });
  }

  const controller = {
    element: root,
    destroy() {
      root.removeEventListener("focusin", onFocusIn);
      root.removeEventListener("focusout", onFocusOut);
      if (typeof scrollSource.removeEventListener === "function") {
        scrollSource.removeEventListener("scroll", onScroll);
      }
      root.classList.remove(HIDDEN_CLASS);
      if (addedScrollHide) root.classList.remove(SCROLL_HIDE_CLASS);
      instances.delete(root);
    },
  };

  instances.set(root, controller);
  return controller;
}

/**
 * Inicializa todas las bottom app bars del ámbito.
 * @param {Document | Element} [scope]
 */
export function initAllBottomAppBars(scope = document) {
  const roots = new Set(
    [...scope.querySelectorAll(BAR_SELECTOR)].filter(
      (bar) => !instances.has(bar),
    ),
  );
  if (scope instanceof Element && scope.matches(BAR_SELECTOR)) {
    roots.add(scope);
  }
  return [...roots].map((bar) => initBottomAppBar(bar));
}

if (typeof document !== "undefined" && !globalThis.__M3_MANUAL_INIT__) {
  const boot = () => initAllBottomAppBars();
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot, { once: true });
  } else {
    boot();
  }
}
