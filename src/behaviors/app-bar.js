/**
 * App bar — colapso flexible por scroll (ESM, sin dependencias).
 *
 * Escribe en la raíz `--m3-app-bar-collapse` (0…1) y
 * `--m3-app-bar-title-alpha`; el CSS deriva altura, padding, gap y opacidades.
 * Sin el módulo la barra queda expandida. El contenedor de scroll sale de
 * `options.scrollContainer`, `[data-m3-app-bar-scroll]`, el ancestro con
 * overflow o `window`. En barras sin `--collapse` solo sincroniza `--scrolled`;
 * con `--collapse` mantiene small al subir hasta volver arriba (pestillo M3).
 *
 * API: `initAppBar(root, options)`, `initAllAppBars(scope)`.
 */

const ROOT_SELECTOR = "[data-m3-app-bar], .m3-app-bar--collapse";
const COLLAPSED_HEIGHT = 64;
const SETTLE_DELAY = 150;
const SETTLE_DURATION = 200;
const INSTANCES = new WeakMap();
const ANCHORS = new WeakMap();

function acquireAnchor(container) {
  if (!container) return;
  const state = ANCHORS.get(container);
  if (state) {
    state.count += 1;
    return;
  }
  ANCHORS.set(container, {
    count: 1,
    previous: container.style.overflowAnchor,
  });
  container.style.overflowAnchor = "none";
}

function releaseAnchor(container) {
  if (!container) return;
  const state = ANCHORS.get(container);
  if (!state) return;
  state.count -= 1;
  if (state.count > 0) return;
  container.style.overflowAnchor = state.previous ?? "";
  ANCHORS.delete(container);
}

function clamp01(value) {
  return Math.min(1, Math.max(0, value));
}

/**
 * Fracción de colapso a partir del scroll. 0 = expandida, 1 = colapsada.
 * @param {number} scrollTop
 * @param {number} expandedHeight
 * @param {number} [collapsedHeight]
 * @returns {number}
 */
export function collapseFraction(
  scrollTop,
  expandedHeight,
  collapsedHeight = COLLAPSED_HEIGHT,
) {
  const limit = Math.max(0, expandedHeight - collapsedHeight);
  if (limit === 0) return 0;
  return clamp01(scrollTop / limit);
}

/** Estado de colapso con pestillo: small al subir hasta llegar arriba. */
export function nextCollapseState(
  scrollTop,
  expandedHeight,
  collapsedHeight = COLLAPSED_HEIGHT,
  latched = false,
) {
  if (latched) {
    if (scrollTop <= 0.5) return { fraction: 0, latched: false };
    return { fraction: 1, latched: true };
  }
  const fraction = collapseFraction(scrollTop, expandedHeight, collapsedHeight);
  return fraction >= 1
    ? { fraction: 1, latched: true }
    : { fraction, latched: false };
}

function bezierCoordinate(t, p1, p2) {
  const u = 1 - t;
  return 3 * u * u * t * p1 + 3 * u * t * t * p2 + t * t * t;
}

/**
 * Resuelve una curva cúbica de Bézier con los puntos de control dados.
 * Se usa para la copia colapsada del título, que Compose anima con
 * `CubicBezier(0.8, 0, 0.8, 0.15)`.
 * @param {number} x1
 * @param {number} y1
 * @param {number} x2
 * @param {number} y2
 * @param {number} progress 0…1
 * @returns {number}
 */
export function cubicBezier(x1, y1, x2, y2, progress) {
  const x = clamp01(progress);
  let t = x;
  for (let index = 0; index < 8; index += 1) {
    const current = bezierCoordinate(t, x1, x2) - x;
    if (Math.abs(current) < 1e-6) break;
    const u = 1 - t;
    const derivative = 3 * u * u * x1 + 6 * u * t * (x2 - x1) + 3 * t * t * (1 - x2);
    if (Math.abs(derivative) < 1e-6) break;
    t = clamp01(t - current / derivative);
  }
  return bezierCoordinate(t, y1, y2);
}

/**
 * Opacidades de las dos copias del título.
 * @param {number} fraction
 * @returns {{expanded: number, collapsed: number}}
 */
export function titleAlphas(fraction) {
  const value = clamp01(fraction);
  return {
    expanded: 1 - value,
    collapsed: cubicBezier(0.8, 0, 0.8, 0.15, value),
  };
}

/**
 * La copia colapsada manda para accesibilidad cuando su opacidad cruza 0.5,
 * no cuando la fracción llega a 0.5: la curva de Compose es lenta al principio.
 * @param {number} fraction
 * @returns {boolean}
 */
export function isCollapsed(fraction) {
  return titleAlphas(fraction).collapsed >= 0.5;
}

/**
 * Destino del snap al soltar: 0 o 1, salvo que ya esté en un extremo.
 * @param {number} fraction
 * @returns {number}
 */
export function settleTarget(fraction) {
  if (fraction <= 0.01) return 0;
  if (fraction >= 0.99) return 1;
  return fraction < 0.5 ? 0 : 1;
}

function nearestScrollable(element) {
  let node = element.parentElement;
  while (node && node !== document.documentElement) {
    const overflow = getComputedStyle(node).overflowY;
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

function prefersReducedMotion() {
  return (
    typeof matchMedia === "function" &&
    matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

/**
 * Conecta una app bar. Idempotente por raíz.
 * @param {Element} root
 * @param {{ scrollContainer?: Element | null }} [options]
 */
export function initAppBar(root, options = {}) {
  const element = root?.matches?.(ROOT_SELECTOR)
    ? root
    : root?.querySelector?.(ROOT_SELECTOR);
  if (!element) {
    throw new TypeError("initAppBar: no se encontró la app bar");
  }
  if (INSTANCES.has(element)) return INSTANCES.get(element);

  const targetSelector = element.getAttribute("data-m3-app-bar-scroll");
  const targetedContainer = targetSelector
    ? element.ownerDocument.querySelector(targetSelector)
    : null;
  const markedContainer =
    element.parentElement?.closest("[data-m3-app-bar-scroll]") ?? null;
  const scrollContainer =
    options.scrollContainer ??
    targetedContainer ??
    markedContainer ??
    nearestScrollable(element) ??
    null;

  /* Sin colapso: solo sincroniza `--scrolled` con el scroll. */
  if (!element.classList.contains("m3-app-bar--collapse")) {
    const initialScrolled = element.classList.contains("m3-app-bar--scrolled");
    const syncScrolled = () => {
      element.classList.toggle(
        "m3-app-bar--scrolled",
        readScroll(scrollContainer) > 0,
      );
    };
    const source = scrollContainer ?? window;
    source.addEventListener("scroll", syncScrolled, { passive: true });
    syncScrolled();
    const controller = {
      element,
      destroy() {
        source.removeEventListener("scroll", syncScrolled);
        element.classList.toggle("m3-app-bar--scrolled", initialScrolled);
        INSTANCES.delete(element);
      },
    };
    INSTANCES.set(element, controller);
    return controller;
  }

  /* Evita el eco de scroll anchoring al cambiar la altura. */
  acquireAnchor(scrollContainer);
  const initialScrolled = element.classList.contains("m3-app-bar--scrolled");
  /* Se mide expandida y con `block-size:auto` (subtítulos/títulos que envuelven).
     La animación en curso se conserva: las variables inline se restauran al
     terminar la medición para no dejar la barra visualmente expandida. */
  function measureExpanded() {
    const collapse = element.style.getPropertyValue("--m3-app-bar-collapse");
    const collapsePriority = element.style.getPropertyPriority(
      "--m3-app-bar-collapse",
    );
    const alpha = element.style.getPropertyValue("--m3-app-bar-title-alpha");
    const alphaPriority = element.style.getPropertyPriority(
      "--m3-app-bar-title-alpha",
    );
    element.setAttribute("data-m3-app-bar-measuring", "");
    element.style.setProperty("--m3-app-bar-collapse", "0");
    let height;
    try {
      height = element.getBoundingClientRect().height;
    } finally {
      element.removeAttribute("data-m3-app-bar-measuring");
      if (collapse) {
        element.style.setProperty(
          "--m3-app-bar-collapse",
          collapse,
          collapsePriority,
        );
      } else {
        element.style.removeProperty("--m3-app-bar-collapse");
      }
      if (alpha) {
        element.style.setProperty(
          "--m3-app-bar-title-alpha",
          alpha,
          alphaPriority,
        );
      } else {
        element.style.removeProperty("--m3-app-bar-title-alpha");
      }
    }
    return height;
  }

  const tokenHeight = Number.parseFloat(
    getComputedStyle(element).getPropertyValue("--m3-app-bar-height"),
  );
  let limitSource = Math.max(measureExpanded(), tokenHeight || 0);
  element.style.setProperty(
    "--m3-app-bar-expanded-height",
    `${limitSource}px`,
  );

  const expandedGroup = element.querySelector(
    ".m3-app-bar__title-group--expanded",
  );
  const collapsedGroup = element.querySelector(
    ".m3-app-bar__title-group--collapsed",
  );

  let current = 0;
  let frame = 0;
  let settleTimer = 0;
  let snapping = false;
  let latched = false;
  let ignoreScrollUntil = 0;
  let measureObserver = null;

  function apply(fraction) {
    current = clamp01(fraction);
    const alphas = titleAlphas(current);
    element.style.setProperty("--m3-app-bar-collapse", String(current));
    element.style.setProperty(
      "--m3-app-bar-title-alpha",
      String(alphas.collapsed),
    );
    const collapsed = isCollapsed(current);
    element.toggleAttribute("data-m3-app-bar-collapsed", collapsed);
    expandedGroup?.setAttribute("aria-hidden", String(collapsed));
    collapsedGroup?.setAttribute("aria-hidden", String(!collapsed));
  }

  function update() {
    if (performance.now() < ignoreScrollUntil) return;
    /* Un scroll durante el snap manda: se cancela la animación y se vuelve a
       leer la posición real. */
    if (snapping) {
      if (frame) cancelAnimationFrame(frame);
      frame = 0;
      snapping = false;
    }
    const scroll = readScroll(scrollContainer);
    element.classList.toggle("m3-app-bar--scrolled", scroll > 0);
    const next = nextCollapseState(
      scroll,
      limitSource,
      COLLAPSED_HEIGHT,
      latched,
    );
    latched = next.latched;
    apply(next.fraction);
    clearTimeout(settleTimer);
    settleTimer = window.setTimeout(settle, SETTLE_DELAY);
  }

  function settle() {
    if (snapping || current <= 0.01 || current >= 0.99) return;
    if (prefersReducedMotion()) {
      /* El cambio de altura puede mover el scroll; se ignora ese eco para no
         reexpandir la barra inmediatamente. */
      ignoreScrollUntil = performance.now() + 300;
      latched = settleTarget(current) === 1;
      apply(settleTarget(current));
      return;
    }
    const from = current;
    const target = settleTarget(current);
    if (target === 1) latched = true;
    const start = performance.now();
    snapping = true;

    const step = (now) => {
      const progress = Math.min(1, (now - start) / SETTLE_DURATION);
      const eased = 1 - (1 - progress) ** 3;
      apply(from + (target - from) * eased);
      if (progress < 1) {
        frame = requestAnimationFrame(step);
      } else {
        snapping = false;
        frame = 0;
      }
    };

    frame = requestAnimationFrame(step);
  }

  /* El título puede envolver al cambiar el ancho: se vuelve a medir. */
  if (typeof ResizeObserver === "function" && expandedGroup) {
    let measureFrame = 0;
    measureObserver = new ResizeObserver(() => {
      if (measureFrame) return;
      measureFrame = requestAnimationFrame(() => {
        measureFrame = 0;
        const height = measureExpanded();
        if (height > 0 && height !== limitSource) {
          limitSource = height;
          element.style.setProperty(
            "--m3-app-bar-expanded-height",
            `${height}px`,
          );
          update();
        }
      });
    });
    measureObserver.observe(expandedGroup);
  }

  const listener = () => update();
  const source = scrollContainer ?? window;
  source.addEventListener("scroll", listener, { passive: true });
  update();

  const controller = {
    element,
    destroy() {
      source.removeEventListener("scroll", listener);
      clearTimeout(settleTimer);
      if (frame) cancelAnimationFrame(frame);
      measureObserver?.disconnect();
      releaseAnchor(scrollContainer);
      element.style.removeProperty("--m3-app-bar-collapse");
      element.style.removeProperty("--m3-app-bar-expanded-height");
      element.style.removeProperty("--m3-app-bar-title-alpha");
      element.removeAttribute("data-m3-app-bar-collapsed");
      element.classList.toggle("m3-app-bar--scrolled", initialScrolled);
      expandedGroup?.removeAttribute("aria-hidden");
      collapsedGroup?.setAttribute("aria-hidden", "true");
      INSTANCES.delete(element);
    },
  };

  INSTANCES.set(element, controller);
  return controller;
}

/**
 * Inicializa todas las app bars colapsables del ámbito.
 * @param {Document | Element} [scope]
 */
export function initAllAppBars(scope = document) {
  const roots = [];
  if (scope instanceof Element && scope.matches(ROOT_SELECTOR)) roots.push(scope);
  roots.push(...scope.querySelectorAll(ROOT_SELECTOR));
  return roots.map((element) => initAppBar(element));
}

if (typeof document !== "undefined" && !globalThis.__M3_MANUAL_INIT__) {
  const boot = () => {
    if (document.querySelector(ROOT_SELECTOR)) initAllAppBars();
  };
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot, { once: true });
  } else {
    boot();
  }
}
