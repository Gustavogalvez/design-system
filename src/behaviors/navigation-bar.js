/**
 * Navigation bar — comportamiento opcional (ESM, sin dependencias).
 *
 * El CSS resuelve geometría, variante horizontal, estados y movimiento. Este
 * módulo añade lo que necesita estado o teclado:
 *
 * · **Teclado**: `Space` activa el enlace enfocado (los `<a>` nativos solo
 *   responden a Enter); flechas izquierda/derecha mueven el foco entre
 *   destinos respetando RTL; `Home`/`End` van al primero/último. `Tab` sigue
 *   recorriendo todos los destinos, sin roving tabindex.
 * · **Reselección** (V4): activar el destino que ya tiene
 *   `aria-current="page"` sube el contenedor de scroll al inicio.
 * · **Ocultación al desplazar** (V5, opt-in): con
 *   `.m3-navigation-bar--scroll-hide` (u `options.hideOnScroll`) la barra se
 *   oculta al bajar y reaparece al subir. Permanece visible mientras el foco
 *   está dentro de la barra y no oculta el estado de foco.
 *
 * El contenedor de scroll sale de `options.scrollContainer`, del atributo
 * `data-m3-navigation-bar-scroll` (selector CSS en el `<nav>`, útil cuando el
 * desplazable es un hermano como `<main>`), de un ancestro con overflow o de
 * `window`. Un selector inválido se ignora y cae al siguiente criterio.
 *
 * API: `initNavigationBar(root, options)`, `initAllNavigationBars(scope)`.
 * El módulo se autoinicializa sobre los `.m3-navigation-bar` existentes.
 *
 * Límite declarado: la web no ofrece detección fiable de lector de pantalla;
 * el consumidor que lo necesite puede no aplicar `--scroll-hide` o pasar
 * `hideOnScroll: false`, y el foco dentro de la barra siempre la mantiene
 * visible.
 */

import { activeElementDeep } from "./_shared.js";

const BAR_SELECTOR = ".m3-navigation-bar";
const DESTINATION_SELECTOR = ".m3-navigation-bar__destination";
const SCROLL_HIDE_CLASS = "m3-navigation-bar--scroll-hide";
const HIDDEN_CLASS = "m3-navigation-bar--hidden";
const SCROLL_THRESHOLD = 8;
const instances = new WeakMap();

/**
 * Desplazamiento de índice que produce una flecha horizontal en el orden de
 * lectura. En RTL se espeja: ArrowRight retrocede y ArrowLeft avanza.
 * @param {string} key
 * @param {boolean} [rtl=false]
 * @returns {-1 | 0 | 1}
 */
export function arrowStep(key, rtl = false) {
  const forward = rtl ? -1 : 1;
  if (key === "ArrowRight") return forward;
  if (key === "ArrowLeft") return -forward;
  return 0;
}

/**
 * Estado `hidden` tras un evento de scroll, con histéresis para no parpadear.
 * En el tope siempre se muestra la barra. Un movimiento menor que `threshold`
 * conserva el estado anterior.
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

function resolveDeclaredScrollContainer(root) {
  const selector = root
    .getAttribute?.("data-m3-navigation-bar-scroll")
    ?.trim();
  if (!selector) return null;
  try {
    return root.ownerDocument?.querySelector(selector) ?? null;
  } catch {
    /* Un selector inválido no debe romper el auto-init: se ignora. */
    return null;
  }
}

function readScroll(container) {
  return container ? container.scrollTop : window.scrollY;
}

function prefersReducedMotion() {
  return (
    typeof matchMedia === "function" &&
    matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

function isRtl(element) {
  const view = element.ownerDocument?.defaultView;
  if (view?.getComputedStyle) {
    return view.getComputedStyle(element).direction === "rtl";
  }
  return element.closest?.("[dir]")?.getAttribute("dir") === "rtl";
}

/**
 * Inicializa una navigation bar. Idempotente por raíz. El contenedor de
 * scroll puede declararse en el `<nav>` con
 * `data-m3-navigation-bar-scroll="#selector"` (sin romper si el selector es
 * inválido) o pasarse en `options.scrollContainer`.
 * @param {Element} root Elemento `.m3-navigation-bar`.
 * @param {{ scrollContainer?: Element | null, hideOnScroll?: boolean }} [options]
 */
export function initNavigationBar(root, options = {}) {
  if (!root?.matches?.(BAR_SELECTOR)) {
    throw new TypeError("initNavigationBar: no se encontró la navigation bar");
  }
  if (instances.has(root)) return instances.get(root);

  const destinations = [...root.querySelectorAll(DESTINATION_SELECTOR)];
  const scrollContainer =
    options.scrollContainer ??
    resolveDeclaredScrollContainer(root) ??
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

  function scrollToTop() {
    const behavior = prefersReducedMotion() ? "auto" : "smooth";
    const target = scrollContainer ?? window;
    if (typeof target.scrollTo === "function") {
      const left =
        typeof target.scrollX === "number"
          ? target.scrollX
          : (target.scrollLeft ?? 0);
      target.scrollTo({ top: 0, left, behavior });
    } else if (scrollContainer) {
      scrollContainer.scrollTop = 0;
    } else {
      window.scrollTo(0, 0);
    }
  }

  function onKeyDown(event) {
    if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) {
      return;
    }
    const target = event.target?.closest?.(DESTINATION_SELECTOR);
    if (!target || !root.contains(target)) return;

    if (event.key === " " || event.key === "Spacebar") {
      /* Los enlaces no se activan con Space de forma nativa (M3 sí lo pide);
         solo se intercepta el enlace, no un botón real. */
      if (target.tagName === "A") {
        event.preventDefault();
        target.click();
      }
      return;
    }

    if (event.key === "Home" || event.key === "End") {
      const edge = event.key === "Home" ? destinations[0] : destinations.at(-1);
      if (!edge) return;
      event.preventDefault();
      edge.focus();
      return;
    }

    const step = arrowStep(event.key, isRtl(root));
    if (step === 0 || destinations.length === 0) return;
    const index = destinations.indexOf(target);
    if (index < 0) return;
    event.preventDefault();
    const nextIndex = (index + step + destinations.length) % destinations.length;
    destinations[nextIndex].focus();
  }

  function onClick(event) {
    if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey) {
      return;
    }
    const target = event.target?.closest?.(DESTINATION_SELECTOR);
    if (!target || !root.contains(target)) return;
    if (target.getAttribute("aria-current") !== "page") return;
    /* Reseleccionar el destino activo no navega: lleva al inicio (V4). */
    event.preventDefault();
    scrollToTop();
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

  root.addEventListener("keydown", onKeyDown);
  root.addEventListener("click", onClick);
  root.addEventListener("focusin", onFocusIn);
  root.addEventListener("focusout", onFocusOut);

  const scrollSource = scrollContainer ?? window;
  if (hideOnScroll && typeof scrollSource.addEventListener === "function") {
    scrollSource.addEventListener("scroll", onScroll, { passive: true });
  }

  const controller = {
    element: root,
    destroy() {
      root.removeEventListener("keydown", onKeyDown);
      root.removeEventListener("click", onClick);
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
 * Inicializa todas las navigation bars del ámbito.
 * @param {Document | Element} [scope]
 */
export function initAllNavigationBars(scope = document) {
  const roots = new Set(
    [...scope.querySelectorAll(BAR_SELECTOR)].filter(
      (bar) => !instances.has(bar),
    ),
  );
  if (scope instanceof Element && scope.matches(BAR_SELECTOR)) {
    roots.add(scope);
  }
  return [...roots].map((bar) => initNavigationBar(bar));
}

if (typeof document !== "undefined" && !globalThis.__M3_MANUAL_INIT__) {
  const boot = () => initAllNavigationBars();
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot, { once: true });
  } else {
    boot();
  }
}
