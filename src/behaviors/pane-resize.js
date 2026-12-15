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
 * El módulo escribe `--m3-pane-width` en el pane sólo tras un cambio de la
 * persona usuaria, actualiza `aria-valuenow`/`aria-valuemin`/`aria-valuemax` y
 * emite `pane-resize` (burbujea) con `{ width, min, max, pane }`. Mientras no
 * haya override manual, el ancho y `aria-valuenow` siguen al token del pane
 * (por ejemplo 360 → 412 al cruzar 1200 px). Teclado: flechas ±16 px (según
 * dirección), Home/End a los topes y Enter/Espacio alterna entre el ancho
 * inicial y el mínimo (colapsar/expandir). El arrastre con puntero usa pointer
 * capture; doble clic también alterna. Los topes por defecto 240/480 px son una
 * adaptación web: M3 sólo fija 360/412 dp como anchos recomendados.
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

function finiteNumber(value, name) {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    throw new TypeError(`${name} debe ser un número finito.`);
  }
  return value;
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

  const min = finiteNumber(
    options.min ?? numberOr(handle.getAttribute("aria-valuemin"), DEFAULT_MIN),
    "min",
  );
  const max = finiteNumber(
    options.max ?? numberOr(handle.getAttribute("aria-valuemax"), DEFAULT_MAX),
    "max",
  );
  if (min <= 0 || max < min) {
    throw new RangeError("initPaneResize necesita 0 < min <= max.");
  }
  const step = finiteNumber(options.step ?? DEFAULT_STEP, "step");
  if (step <= 0) {
    throw new RangeError("initPaneResize necesita step > 0.");
  }

  const initialStyle = pane.style.getPropertyValue("--m3-pane-width");
  const initialNow = handle.getAttribute("aria-valuenow");
  const initialText = handle.getAttribute("aria-valuetext");
  const initialMin = handle.getAttribute("aria-valuemin");
  const initialMax = handle.getAttribute("aria-valuemax");

  const readLayoutWidth = () => {
    const css = numberOr(
      getComputedStyle(pane).getPropertyValue("--m3-pane-width"),
      NaN,
    );
    if (Number.isFinite(css)) return css;
    const rect = pane.getBoundingClientRect().width;
    if (rect > 0) return rect;
    return numberOr(handle.getAttribute("aria-valuenow"), 360);
  };

  const clamp = (value) => Math.min(max, Math.max(min, Math.round(value)));
  let current = clamp(readLayoutWidth());
  let initial = current;
  let manual = false;
  let destroyed = false;
  let drag = null;
  let observer = null;

  function syncAria() {
    handle.setAttribute("aria-valuemin", String(min));
    handle.setAttribute("aria-valuemax", String(max));
    handle.setAttribute("aria-valuenow", String(current));
    handle.setAttribute("aria-valuetext", `${current} px`);
  }

  function syncFromLayout() {
    if (destroyed || manual || drag) return;
    const next = clamp(readLayoutWidth());
    if (next === current) return;
    current = next;
    initial = next;
    syncAria();
  }

  function apply(width) {
    const next = clamp(width);
    if (next === current) return;
    manual = true;
    current = next;
    pane.style.setProperty("--m3-pane-width", `${current}px`);
    syncAria();
    const detail = { width: current, min, max, pane };
    options.onChange?.(detail);
    handle.dispatchEvent(
      new CustomEvent("pane-resize", { bubbles: true, detail }),
    );
  }

  const isRtl = () => getComputedStyle(handle).direction === "rtl";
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
    if (event.button !== 0 || event.isPrimary === false) return;
    event.preventDefault();
    drag = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startWidth: current,
    };
    try {
      handle.setPointerCapture?.(event.pointerId);
    } catch {
      /* Puntero sintético sin captura activa: el arrastre sigue por eventos. */
    }
    handle.focus();
  };

  const onPointerMove = (event) => {
    if (!drag || event.pointerId !== drag.pointerId) return;
    const direction = isRtl() ? -1 : 1;
    apply(drag.startWidth + (event.clientX - drag.startX) * direction);
  };

  const endDrag = (event) => {
    if (!drag || event.pointerId !== drag.pointerId) return;
    drag = null;
    if (handle.hasPointerCapture?.(event.pointerId)) {
      handle.releasePointerCapture(event.pointerId);
    }
  };

  const onLostPointerCapture = (event) => {
    if (drag && event.pointerId === drag.pointerId) drag = null;
  };

  handle.addEventListener("keydown", onKeydown);
  handle.addEventListener("pointerdown", onPointerDown);
  handle.addEventListener("pointermove", onPointerMove);
  handle.addEventListener("pointerup", endDrag);
  handle.addEventListener("pointercancel", endDrag);
  handle.addEventListener("lostpointercapture", onLostPointerCapture);
  handle.addEventListener("dblclick", toggle);

  syncAria();
  if (typeof ResizeObserver !== "undefined") {
    observer = new ResizeObserver(syncFromLayout);
    observer.observe(pane);
  }

  const api = {
    destroy() {
      if (destroyed) return;
      destroyed = true;
      observer?.disconnect();
      observer = null;
      if (drag) {
        const pointerId = drag.pointerId;
        drag = null;
        try {
          if (handle.hasPointerCapture?.(pointerId)) {
            handle.releasePointerCapture(pointerId);
          }
        } catch {
          /* La captura ya no existe. */
        }
      }
      handle.removeEventListener("keydown", onKeydown);
      handle.removeEventListener("pointerdown", onPointerDown);
      handle.removeEventListener("pointermove", onPointerMove);
      handle.removeEventListener("pointerup", endDrag);
      handle.removeEventListener("pointercancel", endDrag);
      handle.removeEventListener("lostpointercapture", onLostPointerCapture);
      handle.removeEventListener("dblclick", toggle);
      if (initialStyle) pane.style.setProperty("--m3-pane-width", initialStyle);
      else pane.style.removeProperty("--m3-pane-width");
      for (const [name, value] of [
        ["aria-valuenow", initialNow],
        ["aria-valuetext", initialText],
        ["aria-valuemin", initialMin],
        ["aria-valuemax", initialMax],
      ]) {
        if (value === null) handle.removeAttribute(name);
        else handle.setAttribute(name, value);
      }
      if (views.get(handle) === api) views.delete(handle);
    },
  };

  views.set(handle, api);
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
