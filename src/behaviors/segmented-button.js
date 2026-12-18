/**
 * Segmented button — roving tabindex y flechas para `.m3-segmented-button`.
 *
 * El CSS dibuja la selección desde `aria-pressed` y no alterna ni hace
 * exclusiva la selección: el consumidor sigue siendo quien actualiza
 * `aria-pressed`. Este módulo solo reduce el grupo a una parada de tabulación
 * (patrón toolbar/radiogroup) y mueve el foco con flechas, Home y End.
 *
 * Markup:
 *   <div class="m3-segmented-button" role="group" aria-label="Ordenar por">
 *     <button class="m3-segmented-button__segment" type="button"
 *             aria-pressed="true">…</button>
 *     <button class="m3-segmented-button__segment" type="button"
 *             aria-pressed="false">…</button>
 *   </div>
 *
 * API:
 *   initSegmentedButton(root) → controlador
 *   initAllSegmentedButtons(scope) → controladores de `.m3-segmented-button`
 *
 * Teclado: ArrowLeft/ArrowRight (espejados en RTL) mueven el foco entre
 * segmentos habilitados sin cambiar `aria-pressed`; Home/End van a los
 * extremos. Enter y Espacio son el click nativo del botón. La parada inicial
 * es el primer segmento habilitado, aunque otro esté seleccionado (M3). Al
 * enfocar o pulsar un segmento, la parada de tabulación lo sigue. Sin
 * dependencias, ESM.
 */

const SELECTOR = ".m3-segmented-button";
const SEGMENT_SELECTOR = ".m3-segmented-button__segment";
const REGISTRY = new WeakMap();

function isDisabled(segment) {
  return Boolean(segment.disabled) || segment.getAttribute("aria-disabled") === "true";
}

function enabledSegments(root) {
  return [...root.querySelectorAll(SEGMENT_SELECTOR)].filter(
    (segment) => !isDisabled(segment),
  );
}

function isRtl(element) {
  return getComputedStyle(element).direction === "rtl";
}

/**
 * Conecta un grupo segmented. Si ya estaba inicializado devuelve el mismo
 * controlador (idempotente).
 *
 * @param {HTMLElement | Element} root grupo `.m3-segmented-button`
 * @returns {{
 *   root: Element,
 *   destroy: () => void,
 * }}
 */
function initSegmentedButton(root) {
  if (!root || typeof root.querySelectorAll !== "function") {
    throw new TypeError("initSegmentedButton necesita un elemento .m3-segmented-button.");
  }
  const existing = REGISTRY.get(root);
  if (existing) return existing;

  const segments = [...root.querySelectorAll(SEGMENT_SELECTOR)];
  if (segments.length === 0) {
    throw new TypeError("initSegmentedButton necesita segmentos .m3-segmented-button__segment.");
  }
  const previousTabIndex = new Map(
    segments.map((segment) => [segment, segment.getAttribute("tabindex")]),
  );

  /* M3: el foco inicial cae en el primer segmento habilitado, con
   * independencia de cuál esté seleccionado. */
  const initial = enabledSegments(root)[0] ?? null;

  function setTabStop(target) {
    for (const segment of segments) {
      if (isDisabled(segment)) {
        segment.setAttribute("tabindex", "-1");
        continue;
      }
      segment.tabIndex = segment === target ? 0 : -1;
    }
  }

  function focusSegment(target) {
    if (!target) return;
    setTabStop(target);
    target.focus();
  }

  function onKeydown(event) {
    if (
      event.defaultPrevented ||
      event.altKey ||
      event.ctrlKey ||
      event.metaKey
    ) {
      return;
    }
    const current =
      event.target instanceof Element
        ? event.target.closest(SEGMENT_SELECTOR)
        : null;
    if (!current || !root.contains(current) || isDisabled(current)) return;
    const enabled = enabledSegments(root);
    const index = enabled.indexOf(current);
    if (index === -1) return;
    const rtl = isRtl(root);
    let next;
    switch (event.key) {
      case "ArrowRight":
        next = enabled[(index + (rtl ? -1 : 1) + enabled.length) % enabled.length];
        break;
      case "ArrowLeft":
        next = enabled[(index + (rtl ? 1 : -1) + enabled.length) % enabled.length];
        break;
      case "Home":
        next = enabled[0];
        break;
      case "End":
        next = enabled[enabled.length - 1];
        break;
      default:
        return;
    }
    if (!next) return;
    event.preventDefault();
    focusSegment(next);
  }

  function onFocusIn(event) {
    const segment =
      event.target instanceof Element
        ? event.target.closest(SEGMENT_SELECTOR)
        : null;
    if (segment && root.contains(segment) && !isDisabled(segment)) {
      setTabStop(segment);
    }
  }

  function onClick(event) {
    const segment =
      event.target instanceof Element
        ? event.target.closest(SEGMENT_SELECTOR)
        : null;
    if (segment && root.contains(segment) && !isDisabled(segment)) {
      setTabStop(segment);
    }
  }

  root.addEventListener("keydown", onKeydown);
  root.addEventListener("focusin", onFocusIn);
  root.addEventListener("click", onClick);
  setTabStop(initial);

  const api = {
    root,
    destroy() {
      root.removeEventListener("keydown", onKeydown);
      root.removeEventListener("focusin", onFocusIn);
      root.removeEventListener("click", onClick);
      for (const [segment, value] of previousTabIndex) {
        if (value === null) segment.removeAttribute("tabindex");
        else segment.setAttribute("tabindex", value);
      }
      if (REGISTRY.get(root) === api) REGISTRY.delete(root);
    },
  };

  REGISTRY.set(root, api);
  return api;
}

function initAllSegmentedButtons(scope = document) {
  const roots = [];
  if (
    typeof Element !== "undefined" &&
    scope instanceof Element &&
    scope.matches(SELECTOR)
  ) {
    roots.push(scope);
  }
  if (typeof scope.querySelectorAll === "function") {
    roots.push(...scope.querySelectorAll(SELECTOR));
  }
  return roots.map((root) => initSegmentedButton(root));
}

if (typeof document !== "undefined" && !globalThis.__M3_MANUAL_INIT__) {
  const boot = () => {
    if (document.querySelector(SELECTOR)) initAllSegmentedButtons();
  };
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot, { once: true });
  } else {
    boot();
  }
}

export { initSegmentedButton, initAllSegmentedButtons };
