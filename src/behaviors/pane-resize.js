/**
 * Pane resize — asa accesible para redimensionar un pane fijo o flexible.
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
 * El módulo escribe `--m3-pane-width` en un pane fijo (o `flex-basis` con
 * `flex-grow: 0` en uno flexible) sólo tras un cambio de la persona usuaria,
 * actualiza `aria-valuenow`/`aria-valuemin`/`aria-valuemax` y emite
 * `pane-resize` (burbujea) con `{ width, min, max, pane }`. Mientras no haya
 * override manual, el ancho y `aria-valuenow` siguen al token del pane (por
 * ejemplo 360 → 412 al cruzar 1200 px). Teclado: flechas ±16 px (según
 * dirección), Home/End a los topes y Enter/Espacio alterna entre el ancho
 * inicial y el mínimo (colapsar/expandir); con `min: 0` (o
 * `aria-valuemin="0"`) el colapso llega a 0. El arrastre con puntero usa
 * pointer capture; doble clic también alterna.
 *
 * Opciones:
 * - `pane`: pane objetivo (si falta, `aria-controls`).
 * - `flexible`: fuerza el modo flexible; por defecto se detecta por
 *   `.m3-pane--flexible`.
 * - `min`/`max`: topes en px (por defecto `aria-valuemin`/`aria-valuemax` o
 *   240/480). `min: 0` habilita el colapso completo.
 * - `step`: paso de flechas (16 por defecto).
 * - `snap`: activa el ajuste al soltar el arrastre a 360, 412 y el 50 %
 *   centrado (`true`), o a una lista de puntos (`number | "half"`). El punto
 *   se aplica si está a 24 px o menos de la posición soltada.
 * - `persist`: guarda el ancho en `localStorage` (`true` con clave derivada de
 *   los ids, o una clave string) y lo restaura al iniciar. También puede
 *   activarse con el atributo `data-m3-pane-persist` en el asa.
 * - `onChange`: callback tras cada cambio.
 *
 * Los topes por defecto 240/480 px son una adaptación web: M3 sólo fija
 * 360/412 dp como anchos recomendados.
 */
const SELECTOR = "[data-m3-pane-resizer]";
const DEFAULT_MIN = 240;
const DEFAULT_MAX = 480;
const DEFAULT_STEP = 16;
const DEFAULT_SNAP = [360, 412, "half"];
const SNAP_DISTANCE = 24;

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

function resolveSnap(value) {
  if (value === undefined || value === false || value === null) return null;
  if (value === true) return [...DEFAULT_SNAP];
  if (!Array.isArray(value)) {
    throw new TypeError("snap debe ser booleano o una lista de puntos.");
  }
  for (const point of value) {
    if (point === "half") continue;
    if (typeof point !== "number" || !Number.isFinite(point) || point <= 0) {
      throw new TypeError("snap sólo admite números positivos o \"half\".");
    }
  }
  return [...value];
}

function resolvePersist(options, handle, pane) {
  const attr = handle.hasAttribute("data-m3-pane-persist")
    ? handle.getAttribute("data-m3-pane-persist")
    : undefined;
  let value = options.persist !== undefined ? options.persist : attr;
  if (
    value === undefined ||
    value === null ||
    value === false ||
    value === "false"
  ) {
    return null;
  }
  if (value === true || value === "" || value === "true") {
    value = `m3-pane-resize:${pane.id || handle.id || "pane"}`;
  } else if (typeof value !== "string") {
    throw new TypeError("persist debe ser booleano o una clave string.");
  }
  let storage;
  try {
    storage = globalThis.localStorage;
  } catch {
    return null;
  }
  if (!storage || typeof storage.getItem !== "function") return null;
  return { storage, key: value };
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
  if (min < 0 || max < min) {
    throw new RangeError("initPaneResize necesita 0 <= min <= max.");
  }
  const step = finiteNumber(options.step ?? DEFAULT_STEP, "step");
  if (step <= 0) {
    throw new RangeError("initPaneResize necesita step > 0.");
  }
  const snap = resolveSnap(options.snap);
  const persist = resolvePersist(options, handle, pane);
  const flexible =
    options.flexible !== undefined
      ? Boolean(options.flexible)
      : pane.classList.contains("m3-pane--flexible");

  const initialStyle = pane.style.getPropertyValue("--m3-pane-width");
  const initialFlexBasis = pane.style.getPropertyValue("flex-basis");
  const initialFlexGrow = pane.style.getPropertyValue("flex-grow");
  const initialFlexShrink = pane.style.getPropertyValue("flex-shrink");
  const initialNow = handle.getAttribute("aria-valuenow");
  const initialText = handle.getAttribute("aria-valuetext");
  const initialMin = handle.getAttribute("aria-valuemin");
  const initialMax = handle.getAttribute("aria-valuemax");

  const readLayoutWidth = () => {
    if (flexible) {
      const rect = pane.getBoundingClientRect().width;
      if (rect > 0) return rect;
      const basis = numberOr(getComputedStyle(pane).flexBasis, NaN);
      if (Number.isFinite(basis)) return basis;
      return numberOr(handle.getAttribute("aria-valuenow"), 360);
    }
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

  function writeWidth(width) {
    if (flexible) {
      pane.style.setProperty("flex-basis", `${width}px`);
      pane.style.setProperty("flex-grow", "0");
      pane.style.setProperty("flex-shrink", "0");
    } else {
      pane.style.setProperty("--m3-pane-width", `${width}px`);
    }
  }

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
    writeWidth(current);
    syncAria();
    if (persist) {
      try {
        persist.storage.setItem(persist.key, String(current));
      } catch {
        /* Cuota o almacenamiento restringido: el resize sigue funcionando. */
      }
    }
    const detail = { width: current, min, max, pane };
    options.onChange?.(detail);
    handle.dispatchEvent(
      new CustomEvent("pane-resize", { bubbles: true, detail }),
    );
  }

  function halfWidth() {
    const parent = pane.parentElement;
    if (!parent) return null;
    const total = parent.getBoundingClientRect().width;
    if (!(total > 0)) return null;
    let reserved = 0;
    for (const child of parent.children) {
      if (child === pane) continue;
      if (child === handle) {
        reserved += child.getBoundingClientRect().width;
        continue;
      }
      const style = getComputedStyle(child);
      const siblingFlexible =
        child.classList.contains("m3-pane--flexible") ||
        Number(style.flexGrow) > 0;
      if (!siblingFlexible) {
        reserved += child.getBoundingClientRect().width;
      }
    }
    return Math.round((total - reserved) / 2);
  }

  function snapWidth(width) {
    if (!snap) return width;
    const points = [];
    for (const point of snap) {
      const value = point === "half" ? halfWidth() : point;
      if (!Number.isFinite(value)) continue;
      const rounded = Math.round(value);
      if (rounded >= min && rounded <= max) points.push(rounded);
    }
    let best = width;
    let bestDistance = Number.POSITIVE_INFINITY;
    for (const point of points) {
      const distance = Math.abs(point - width);
      if (distance < bestDistance) {
        bestDistance = distance;
        best = point;
      }
    }
    return bestDistance <= SNAP_DISTANCE ? best : width;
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
      moved: false,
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
    if (event.clientX !== drag.startX) drag.moved = true;
    const direction = isRtl() ? -1 : 1;
    apply(drag.startWidth + (event.clientX - drag.startX) * direction);
  };

  const endDrag = (event, allowSnap = false) => {
    if (!drag || event.pointerId !== drag.pointerId) return;
    const { moved, startWidth } = drag;
    drag = null;
    if (handle.hasPointerCapture?.(event.pointerId)) {
      handle.releasePointerCapture(event.pointerId);
    }
    if (allowSnap && snap && moved && current !== startWidth) {
      apply(snapWidth(current));
    }
  };

  const onPointerUp = (event) => endDrag(event, true);
  const onPointerCancel = (event) => endDrag(event, false);

  const onLostPointerCapture = (event) => {
    if (drag && event.pointerId === drag.pointerId) drag = null;
  };

  handle.addEventListener("keydown", onKeydown);
  handle.addEventListener("pointerdown", onPointerDown);
  handle.addEventListener("pointermove", onPointerMove);
  handle.addEventListener("pointerup", onPointerUp);
  handle.addEventListener("pointercancel", onPointerCancel);
  handle.addEventListener("lostpointercapture", onLostPointerCapture);
  handle.addEventListener("dblclick", toggle);

  if (persist) {
    try {
      const stored = numberOr(persist.storage.getItem(persist.key), NaN);
      if (Number.isFinite(stored)) {
        current = clamp(stored);
        manual = true;
        writeWidth(current);
      }
    } catch {
      /* Almacenamiento restringido: se conserva el ancho del layout. */
    }
  }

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
      handle.removeEventListener("pointerup", onPointerUp);
      handle.removeEventListener("pointercancel", onPointerCancel);
      handle.removeEventListener("lostpointercapture", onLostPointerCapture);
      handle.removeEventListener("dblclick", toggle);
      if (initialStyle) pane.style.setProperty("--m3-pane-width", initialStyle);
      else pane.style.removeProperty("--m3-pane-width");
      for (const [name, value] of [
        ["flex-basis", initialFlexBasis],
        ["flex-grow", initialFlexGrow],
        ["flex-shrink", initialFlexShrink],
      ]) {
        if (value) pane.style.setProperty(name, value);
        else pane.style.removeProperty(name);
      }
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

function initAllPaneResizes(scope = document, options = {}) {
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
  return handles.map((el) => initPaneResize(el, options));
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
