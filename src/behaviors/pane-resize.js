/**
 * Pane resize — asa accesible para redimensionar un pane fijo.
 *
 * Markup:
 *   <div class="m3-panes">
 *     <aside class="m3-pane m3-pane--fixed" id="lista">…</aside>
 *     <button class="m3-pane-resizer" type="button" role="separator"
 *             aria-orientation="vertical" aria-controls="lista"
 *             aria-valuenow="360" aria-valuemin="240" aria-valuemax="480"
 *             aria-label="Redimensionar lista" data-m3-pane-resizer>
 *       <span class="m3-drag-handle" aria-hidden="true"></span>
 *     </button>
 *     <section class="m3-pane m3-pane--flexible">…</section>
 *   </div>
 *
 * El módulo escribe `--m3-pane-width` en el pane, actualiza `aria-valuenow` y
 * emite `pane-resize` (burbujea) con `{ width, min, max, pane }`. Teclado:
 * flechas ±16 px (según dirección), Home/End a los topes y Enter/Espacio
 * alterna entre el ancho inicial y el mínimo (colapsar/expandir). El arrastre
 * con puntero usa pointer capture; doble clic también alterna. El ancho
 * máximo inicial de 480 px es una adaptación web: M3 sólo fija 360/412 dp
 * como anchos recomendados.
 */
const SELECTOR = "[data-m3-pane-resizer]";
const DEFAULT_MIN = 240;
const DEFAULT_MAX = 480;
const DEFAULT_STEP = 16;

const views = new WeakMap();

function numberOr(value, fallback) {
  const parsed = Number.parseFloat(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function isElement(value) {
  return typeof HTMLElement !== "undefined" && value instanceof HTMLElement;
}

function resolvePane(handle, provided) {
  if (isElement(provided)) return provided;
  const id = handle.getAttribute("aria-controls");
  if (!id) return null;
  const pane = handle.ownerDocument.getElementById(id);
  return isElement(pane) ? pane : null;
}

function initPaneResize(handle, options = {}) {
  if (!isElement(handle)) {
    throw new TypeError("initPaneResize necesita un elemento.");
  }
  if (views.has(handle)) return views.get(handle);

  const pane = resolvePane(handle, options.pane);
  if (!pane) {
    throw new TypeError("initPaneResize necesita un pane (aria-controls u opción pane).");
  }

  const min = options.min ?? numberOr(handle.getAttribute("aria-valuemin"), DEFAULT_MIN);
  const max = options.max ?? numberOr(handle.getAttribute("aria-valuemax"), DEFAULT_MAX);
  const step = options.step ?? DEFAULT_STEP;
  const initialStyle = pane.style.getPropertyValue("--m3-pane-width");
  const initialNow = handle.getAttribute("aria-valuenow");
  const initialText = handle.getAttribute("aria-valuetext");

  const readWidth = () => {
    const declared = numberOr(handle.getAttribute("aria-valuenow"), NaN);
    if (Number.isFinite(declared)) return declared;
    const css = numberOr(
      getComputedStyle(pane).getPropertyValue("--m3-pane-width"),
      NaN,
    );
    if (Number.isFinite(css)) return css;
    return pane.getBoundingClientRect().width || 360;
  };

  const clamp = (value) => Math.min(max, Math.max(min, Math.round(value)));
  let current = clamp(readWidth());
  const initial = current;
  let drag = null;

  function apply(width) {
    current = clamp(width);
    pane.style.setProperty("--m3-pane-width", `${current}px`);
    handle.setAttribute("aria-valuenow", String(current));
    handle.setAttribute("aria-valuetext", `${current} px`);
    const detail = { width: current, min, max, pane };
    options.onChange?.(detail);
    handle.dispatchEvent(
      new CustomEvent("pane-resize", { bubbles: true, detail }),
    );
  }

  const isRtl = () =>
    getComputedStyle(handle).direction === "rtl";

  const toggle = () => apply(current === min ? initial : min);

  const onKeydown = (event) => {
    let next;
    switch (event.key) {
      case "ArrowRight":
        next = current + (isRtl() ? -step : step);
        break;
      case "ArrowLeft":
        next = current + (isRtl() ? step : -step);
        break;
      case "Home":
        next = min;
        break;
      case "End":
        next = max;
        break;
      case "Enter":
      case " ":
        event.preventDefault();
        toggle();
        return;
      default:
        return;
    }
    event.preventDefault();
    apply(next);
  };

  const onPointerDown = (event) => {
    if (event.button !== 0 || !event.isPrimary) return;
    event.preventDefault();
    drag = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startWidth: current,
    };
    handle.setPointerCapture?.(event.pointerId);
    handle.focus();
  };

  const onPointerMove = (event) => {
    if (!drag || event.pointerId !== drag.pointerId) return;
    const direction = isRtl() ? -1 : 1;
    apply(drag.startWidth + (event.clientX - drag.startX) * direction);
  };

  const endDrag = (event) => {
    if (!drag || event.pointerId !== drag.pointerId) return;
    if (handle.hasPointerCapture?.(event.pointerId)) {
      handle.releasePointerCapture(event.pointerId);
    }
    drag = null;
  };

  handle.addEventListener("keydown", onKeydown);
  handle.addEventListener("pointerdown", onPointerDown);
  handle.addEventListener("pointermove", onPointerMove);
  handle.addEventListener("pointerup", endDrag);
  handle.addEventListener("pointercancel", endDrag);
  handle.addEventListener("dblclick", toggle);

  const api = {
    destroy() {
      handle.removeEventListener("keydown", onKeydown);
      handle.removeEventListener("pointerdown", onPointerDown);
      handle.removeEventListener("pointermove", onPointerMove);
      handle.removeEventListener("pointerup", endDrag);
      handle.removeEventListener("pointercancel", endDrag);
      handle.removeEventListener("dblclick", toggle);
      if (initialStyle) pane.style.setProperty("--m3-pane-width", initialStyle);
      else pane.style.removeProperty("--m3-pane-width");
      if (initialNow === null) handle.removeAttribute("aria-valuenow");
      else handle.setAttribute("aria-valuenow", initialNow);
      if (initialText === null) handle.removeAttribute("aria-valuetext");
      else handle.setAttribute("aria-valuetext", initialText);
      views.delete(handle);
    },
  };

  views.set(handle, api);
  // Fuerza el estado inicial accesible sin emitir evento.
  pane.style.setProperty("--m3-pane-width", `${current}px`);
  handle.setAttribute("aria-valuenow", String(current));
  handle.setAttribute("aria-valuetext", `${current} px`);
  return api;
}

function initAllPaneResizes(scope = document) {
  const handles = [];
  if (
    typeof Element !== "undefined" &&
    scope instanceof Element &&
    scope.matches(SELECTOR)
  ) {
    handles.push(scope);
  }
  if (typeof scope.querySelectorAll === "function") {
    handles.push(...scope.querySelectorAll(SELECTOR));
  }
  return handles.map((el) => initPaneResize(el));
}

if (typeof document !== "undefined" && !globalThis.__M3_MANUAL_INIT__) {
  const boot = () => {
    if (document.querySelector(SELECTOR)) initAllPaneResizes();
  };
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot, { once: true });
  } else {
    boot();
  }
}

export { initPaneResize, initAllPaneResizes };
