/**
 * Slider — behavior opt-in para `.m3-slider` (M3 Expressive).
 *
 * El CSS puro ya dibuja pista, asa, marcas, icono y variantes con
 * `--m3-slider-value` / `--m3-slider-start` / `--m3-slider-end`. Este módulo
 * opcional cierra lo que el CSS no puede leer por sí solo:
 *   - sincroniza las variables CSS, `<output>`, `.m3-slider__bubble` y
 *     `aria-valuetext` en eventos `input`;
 *   - en `.m3-slider--range` acota las asas para que no se crucen (al menos
 *     un `step` de separación; con `step="any"`, continuo, se permite que se
 *     toquen) y permite pulsar/arrastrar la pista combinada para mover el asa
 *     más cercana;
 *   - añade `Space` + flechas como salto mayor (10 % del rango redondeado a
 *     múltiplos del `step`, o un paso si el rango es muy corto) y emite
 *     `input` + `change` tras el cambio sintético.
 *
 * Durante el arrastre de la pista del rango el asa elegida recibe la clase
 * `.m3-slider__input--dragging` (estado pressed equivalente a `:active`); se
 * retira al soltar, cancelar o destruir el controlador.
 *
 * Sin importar este archivo, el `<input type="range">` nativo sigue siendo el
 * control accesible (rol, nombre, foco, flechas, PageUp/PageDown, Home/End) y
 * el consumidor puede sincronizar las variables a mano.
 *
 * Convenciones de visualización (opcionales en el markup):
 *   data-unit="%"       unidad hablada para `<output>` y aria-valuetext;
 *   data-signed="true"  añade "+" a valores positivos.
 * El indicador `.m3-slider__bubble` muestra solo el número con signo, sin
 * unidad, como en la demo.
 *
 * API:
 *   initSlider(root) → controlador (idempotente)
 *   initAllSliders(scope) → controladores de `.m3-slider`
 *
 * ESM sin dependencias; no toca el DOM al importarse si no existe `document`.
 */

const SELECTOR = ".m3-slider";
const INPUT_SELECTOR = ".m3-slider__input";
const DRAGGING_CLASS = "m3-slider__input--dragging";
const REGISTRY = new WeakMap();

function clampNumber(value, low, high) {
  const numeric = Number.isFinite(value) ? value : low;
  return Math.min(high, Math.max(low, numeric));
}

function numberProperty(value, fallback) {
  if (value === "" || value === null || value === undefined) return fallback;
  const numeric = Number(value);
  return Number.isFinite(numeric) ? numeric : fallback;
}

function boundsOf(input) {
  return {
    min: numberProperty(input.min, 0),
    max: numberProperty(input.max, 100),
  };
}

/**
 * Resuelve el paso de un input range. Con `step="any"` devuelve
 * `{ continuous: true, step: 0 }`; si falta o es inválido cae a 1, como el
 * comportamiento nativo.
 * @param {{ step?: string | number }} input
 * @returns {{ continuous: boolean, step: number }}
 */
export function stepSpec(input) {
  const raw = input?.step;
  if (raw === "any") return { continuous: true, step: 0 };
  if (raw === "" || raw === null || raw === undefined) {
    return { continuous: false, step: 1 };
  }
  const numeric = Number(raw);
  return {
    continuous: false,
    step: Number.isFinite(numeric) && numeric > 0 ? numeric : 1,
  };
}

function formatCustomNumber(value) {
  return String(Number(value.toFixed(3)));
}

/**
 * Convierte el valor de un input range en porcentaje 0–100.
 * @param {{ min?: string | number, max?: string | number, value: string | number }} input
 * @returns {number}
 */
export function percentOf(input) {
  const { min, max } = boundsOf(input);
  if (max === min) return 0;
  const value = Number(input.value);
  const numeric = Number.isFinite(value) ? value : min;
  const percent = ((numeric - min) / (max - min)) * 100;
  return clampNumber(percent, 0, 100);
}

/**
 * Texto numérico del indicador: valor con signo opcional, sin unidad.
 * @param {{ value: string | number, dataset?: { signed?: string } }} input
 * @returns {string}
 */
export function displayValue(input) {
  const value = Number(input.value);
  const signed = input.dataset?.signed === "true" && value > 0;
  return `${signed ? "+" : ""}${String(input.value)}`;
}

/**
 * Texto hablado para `<output>` y aria-valuetext: valor con unidad opcional.
 * @param {{ value: string | number, dataset?: { signed?: string, unit?: string } }} input
 * @returns {string}
 */
export function spokenValue(input) {
  const unit = input.dataset?.unit;
  return `${displayValue(input)}${unit ? ` ${unit}` : ""}`;
}

/**
 * Acota dos valores de un rango sin permitir que se crucen: conserva al menos
 * un `step` entre el mínimo y el máximo, o permite tocarse con `step="any"`,
 * y recorta el asa que se movió.
 * @param {{
 *   start: number,
 *   end: number,
 *   min?: number,
 *   max?: number,
 *   step?: number | "any",
 *   changed?: "start" | "end",
 * }} state
 * @returns {{ start: number, end: number }}
 */
export function clampRange({
  start,
  end,
  min = 0,
  max = 100,
  step = 1,
  changed = "start",
}) {
  const low = Math.min(min, max);
  const high = Math.max(min, max);
  const continuous = step === "any";
  const stepValue = continuous
    ? 0
    : Number.isFinite(step) && step > 0
      ? step
      : 1;
  const separation = continuous ? 0 : Math.min(stepValue, high - low);
  let startValue = clampNumber(Number(start), low, high);
  let endValue = clampNumber(Number(end), low, high);

  if (changed === "end") {
    if (startValue > endValue - separation) {
      endValue = startValue + separation;
    }
    if (endValue > high) {
      endValue = high;
      startValue = Math.max(low, high - separation);
    }
  } else {
    if (endValue < startValue + separation) {
      startValue = endValue - separation;
    }
    if (startValue < low) {
      startValue = low;
      endValue = Math.min(high, low + separation);
    }
  }

  return { start: startValue, end: endValue };
}

/**
 * Salto de `Space` + flechas: 10 % del rango redondeado a múltiplos del step
 * (nunca menor que un step). Con step 1 en 0–100 da 10; con step 10 da 10.
 * Con `step="any"` devuelve directamente el 10 % continuo del rango.
 * @param {{ min?: string | number, max?: string | number, step?: string | number }} input
 * @returns {number}
 */
export function bigStep(input) {
  const { min, max } = boundsOf(input);
  const { continuous, step } = stepSpec(input);
  const range = Math.abs(max - min);
  if (!(range > 0)) return continuous ? 0 : step;
  const tenth = range / 10;
  if (continuous) return tenth;
  const steps = Math.max(1, Math.round(tenth / step));
  return steps * step;
}

/**
 * Traduce la posición horizontal del puntero sobre la pista del rango a un
 * valor acotado y ajustado al step. Descuenta el ancho del asa (el recorrido
 * del centro va de `handleSize / 2` a `width - handleSize / 2`) y respeta RTL.
 * Con `step="any"` no redondea: devuelve el valor continuo acotado.
 * @param {number} clientX
 * @param {{ left: number, width: number }} trackRect
 * @param {{
 *   min?: number,
 *   max?: number,
 *   step?: number | "any",
 *   rtl?: boolean,
 *   handleSize?: number,
 * }} [options]
 * @returns {number}
 */
export function valueFromTrackPoint(clientX, trackRect, options = {}) {
  const { min = 0, max = 100, step = 1, rtl = false, handleSize = 4 } = options;
  const low = Math.min(min, max);
  const high = Math.max(min, max);
  const left = Number(trackRect?.left) || 0;
  const width = Number(trackRect?.width) || 0;
  const travel = Math.max(0, width - handleSize);
  if (travel <= 0) return low;

  let ratio = (clientX - left - handleSize / 2) / travel;
  if (rtl) ratio = 1 - ratio;
  ratio = clampNumber(ratio, 0, 1);

  const raw = min + ratio * (max - min);
  if (step === "any") return clampNumber(raw, low, high);
  const stepValue = Number.isFinite(step) && step > 0 ? step : 1;
  const snapped = min + Math.round((raw - min) / stepValue) * stepValue;
  return clampNumber(snapped, low, high);
}

function setCustomNumber(element, name, value) {
  element.style.setProperty(name, formatCustomNumber(value));
}

function syncSimple(root, input) {
  setCustomNumber(root, "--m3-slider-value", percentOf(input));
  const rail = input.closest(".m3-slider__rail") ?? root;
  const bubble = rail.querySelector(".m3-slider__bubble");
  if (bubble) bubble.textContent = displayValue(input);
  const output = root.querySelector(".m3-slider__value");
  if (output) output.textContent = spokenValue(input);
  input.setAttribute("aria-valuetext", spokenValue(input));
}

function syncRange(root, start, end, changed) {
  const { min, max } = boundsOf(start);
  const spec = stepSpec(start);
  const clamped = clampRange({
    start: Number(start.value),
    end: Number(end.value),
    min,
    max,
    step: spec.continuous ? "any" : spec.step,
    changed: changed === "end" ? "end" : "start",
  });
  if (Number(start.value) !== clamped.start) start.value = String(clamped.start);
  if (Number(end.value) !== clamped.end) end.value = String(clamped.end);

  setCustomNumber(root, "--m3-slider-start", percentOf(start));
  setCustomNumber(root, "--m3-slider-end", percentOf(end));

  for (const input of [start, end]) {
    const rail = input.closest(".m3-slider__rail") ?? root;
    const bubble = rail.querySelector(".m3-slider__bubble");
    if (bubble) bubble.textContent = displayValue(input);
    input.setAttribute("aria-valuetext", spokenValue(input));
  }

  const output =
    root.querySelector("[data-range-output]") ??
    root.querySelector(".m3-slider__value");
  if (output) {
    output.textContent = `${spokenValue(start)} – ${spokenValue(end)}`;
  }
}

function adjustByBigStep(
  input,
  direction,
  { range = false, start = null, end = null } = {},
) {
  const { min, max } = boundsOf(input);
  const low = Math.min(min, max);
  const high = Math.max(min, max);
  const { continuous, step } = stepSpec(input);
  const current = Number(input.value);
  const raw = current + direction * bigStep(input);
  const snapped = continuous
    ? raw
    : min + Math.round((raw - min) / step) * step;
  let next = clampNumber(snapped, low, high);
  if (range && start && end) {
    /* En rango el tope de la otra asa puede dejar el valor sin mover: se
       comprueba el resultado acotado antes de despachar input/change. */
    const clamped = clampRange({
      start: Number(start.value),
      end: Number(end.value),
      min,
      max,
      step: continuous ? "any" : step,
      changed: input === end ? "end" : "start",
    });
    next = input === start ? clamped.start : clamped.end;
  }
  if (next === current) return false;
  input.value = String(next);
  // El salto es sintético (preventDefault sobre la flecha): el navegador no
  // emite change por su cuenta, así que se despacha una sola vez tras input.
  input.dispatchEvent(new Event("input", { bubbles: true }));
  input.dispatchEvent(new Event("change", { bubbles: true }));
  return true;
}

function handleSizeOf(root) {
  const value = parseFloat(
    getComputedStyle(root).getPropertyValue("--_handle-w"),
  );
  return Number.isFinite(value) && value > 0 ? value : 4;
}

function pointerValue(root, start, track, clientX) {
  const rect = track.getBoundingClientRect();
  if (!rect.width) return null;
  const { min, max } = boundsOf(start);
  const rtl = getComputedStyle(root).direction === "rtl";
  const spec = stepSpec(start);
  return valueFromTrackPoint(
    clientX,
    { left: rect.left, width: rect.width },
    {
      min,
      max,
      step: spec.continuous ? "any" : spec.step,
      rtl,
      handleSize: handleSizeOf(root),
    },
  );
}

function setInputValue(input, value) {
  if (!Number.isFinite(value)) return false;
  const next = String(value);
  if (input.value === next) return false;
  input.value = next;
  input.dispatchEvent(new Event("input", { bubbles: true }));
  return true;
}

/**
 * Conecta un `.m3-slider` (simple, centrado o rango). Idempotente: si ya está
 * inicializado devuelve el mismo controlador.
 * @param {HTMLElement | Element} root
 * @returns {{ root: Element, destroy: () => void }}
 */
function initSlider(root) {
  if (!root || typeof root.querySelector !== "function") {
    throw new TypeError("initSlider necesita un elemento .m3-slider.");
  }
  const existing = REGISTRY.get(root);
  if (existing) return existing;

  const inputs = [...root.querySelectorAll(INPUT_SELECTOR)];
  if (inputs.length === 0) {
    throw new TypeError("initSlider necesita un .m3-slider__input.");
  }

  const isRange = root.classList.contains("m3-slider--range");
  let start = null;
  let end = null;
  if (isRange) {
    start = root.querySelector(".m3-slider__input--start") ?? inputs[0];
    end =
      root.querySelector(".m3-slider__input--end") ?? inputs[inputs.length - 1];
    if (!start || !end || start === end) {
      throw new TypeError(
        "initSlider necesita los dos inputs del rango (--start y --end).",
      );
    }
  }

  let spaceHeld = false;
  let drag = null;
  let dragChanged = false;
  let pointerId = null;

  function onInput(event) {
    const target = event.target;
    if (
      !(target instanceof Element) ||
      !target.matches(INPUT_SELECTOR) ||
      !root.contains(target)
    ) {
      return;
    }
    if (isRange) {
      syncRange(root, start, end, target === end ? "end" : "start");
    } else {
      syncSimple(root, target);
    }
  }

  function onKeydown(event) {
    const input =
      event.target instanceof Element
        ? event.target.closest(INPUT_SELECTOR)
        : null;
    if (!input || !root.contains(input) || input.disabled) return;

    if (event.key === " " || event.code === "Space") {
      spaceHeld = true;
      // Evita que Espacio desplace la página mientras se compone el salto.
      event.preventDefault();
      return;
    }
    if (!spaceHeld) return;

    const rtl = getComputedStyle(input).direction === "rtl";
    let direction;
    if (event.key === "ArrowRight") direction = rtl ? -1 : 1;
    else if (event.key === "ArrowLeft") direction = rtl ? 1 : -1;
    else if (event.key === "ArrowUp") direction = 1;
    else if (event.key === "ArrowDown") direction = -1;
    else return;

    event.preventDefault();
    adjustByBigStep(input, direction, { range: isRange, start, end });
  }

  function onKeyup(event) {
    if (event.key === " " || event.code === "Space") spaceHeld = false;
  }

  function onFocusOut() {
    spaceHeld = false;
  }

  function releasePointer() {
    if (drag) drag.classList.remove(DRAGGING_CLASS);
    if (
      pointerId !== null &&
      typeof root.hasPointerCapture === "function" &&
      root.hasPointerCapture(pointerId) &&
      typeof root.releasePointerCapture === "function"
    ) {
      root.releasePointerCapture(pointerId);
    }
    drag = null;
    dragChanged = false;
    pointerId = null;
  }

  function onPointerDown(event) {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    const range = root.querySelector(".m3-slider__range");
    if (!range || !(event.target instanceof Node) || !range.contains(event.target)) {
      return;
    }
    if (event.target instanceof Element && event.target.closest("input")) {
      return;
    }
    if (start.matches(":disabled") || end.matches(":disabled")) return;
    const track = root.querySelector(".m3-slider__track");
    if (!track) return;

    const value = pointerValue(root, start, track, event.clientX);
    if (value === null) return;
    const startValue = Number(start.value);
    const endValue = Number(end.value);
    const target =
      Math.abs(value - startValue) <= Math.abs(value - endValue)
        ? start
        : end;

    releasePointer();
    drag = target;
    pointerId = event.pointerId ?? null;
    target.classList.add(DRAGGING_CLASS);
    target.focus();
    if (pointerId !== null && typeof root.setPointerCapture === "function") {
      try {
        root.setPointerCapture(pointerId);
      } catch {
        /* El puntero ya no está activo; el arrastre sigue sin captura. */
      }
    }
    dragChanged = setInputValue(target, value);
    event.preventDefault();
  }

  function onPointerMove(event) {
    if (!drag) return;
    if (pointerId !== null && event.pointerId !== pointerId) return;
    const track = root.querySelector(".m3-slider__track");
    if (!track) return;
    const value = pointerValue(root, start, track, event.clientX);
    if (value !== null && setInputValue(drag, value)) dragChanged = true;
  }

  function onPointerUp(event) {
    if (!drag) return;
    if (pointerId !== null && event.pointerId !== pointerId) return;
    const target = drag;
    const changed = dragChanged;
    releasePointer();
    if (event.type === "pointerup" && changed) {
      target.dispatchEvent(new Event("change", { bubbles: true }));
    }
  }

  root.addEventListener("input", onInput);
  root.addEventListener("keydown", onKeydown);
  root.addEventListener("keyup", onKeyup);
  root.addEventListener("focusout", onFocusOut);
  if (isRange) {
    root.addEventListener("pointerdown", onPointerDown);
    root.addEventListener("pointermove", onPointerMove);
    root.addEventListener("pointerup", onPointerUp);
    root.addEventListener("pointercancel", onPointerUp);
  }

  if (isRange) syncRange(root, start, end, "start");
  else syncSimple(root, inputs[0]);

  const controller = {
    root,
    destroy() {
      releasePointer();
      root.removeEventListener("input", onInput);
      root.removeEventListener("keydown", onKeydown);
      root.removeEventListener("keyup", onKeyup);
      root.removeEventListener("focusout", onFocusOut);
      if (isRange) {
        root.removeEventListener("pointerdown", onPointerDown);
        root.removeEventListener("pointermove", onPointerMove);
        root.removeEventListener("pointerup", onPointerUp);
        root.removeEventListener("pointercancel", onPointerUp);
      }
      if (REGISTRY.get(root) === controller) REGISTRY.delete(root);
    },
  };
  REGISTRY.set(root, controller);
  return controller;
}

/**
 * Conecta todos los `.m3-slider` del ámbito.
 * @param {Document | Element} [scope]
 * @returns {Array<{ root: Element, destroy: () => void }>}
 */
function initAllSliders(scope = document) {
  if (!scope) return [];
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
  const controllers = [];
  for (const root of roots) {
    try {
      controllers.push(initSlider(root));
    } catch (error) {
      console.error("[slider]", error);
    }
  }
  return controllers;
}

if (typeof document !== "undefined" && !globalThis.__M3_MANUAL_INIT__) {
  const boot = () => {
    if (document.querySelector(SELECTOR)) initAllSliders();
  };
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot, { once: true });
  } else {
    boot();
  }
}

export { initSlider, initAllSliders };
