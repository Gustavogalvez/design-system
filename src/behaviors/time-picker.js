/**
 * Time picker M3 Expressive: esfera, entrada de texto y scroll conmutables.
 * Gestiona selección, AM/PM, validación/error y sincroniza las vistas.
 *
 * Markup: raíz `[data-m3-time-picker]` con `data-value` ("HH:MM" 24 h),
 * `data-view` ("dial" | "input" | "scroll") y `data-field`. Vistas
 * `[data-m3-time-picker-view]`; doce `[data-m3-time-picker-number]` en orden
 * 12, 1…11 (minuto = índice × 5); campos `hour-input`/`minute-input` (0–23 y
 * 0–59); botones de periodo y toggle. El error opcional es
 * `[data-m3-time-picker-error]` (dentro o hermano siguiente de la raíz).
 * Con `[data-m3-time-scroll]` la vista por defecto es scroll; alternar a input
 * exige además un bloque `[data-m3-time-picker-view="input"]`.
 *
 * API: `initTimePicker(root, options)` y `initAllTimePickers(scope, options)`.
 * options: value, view, field, autoAdvance (true), labels (hour, minute,
 * period, dialHour, dialMinute, toggleText, toggleDial, toggleScroll),
 * onChange. Evento `time-picker:change` con { hours, minutes, period, value,
 * source, picker }; source: dial | input | period | scroll | api.
 *
 * Teclado: en la esfera flechas/Home/End mueven foco (roving tabindex),
 * Enter/Espacio seleccionan; Tab sale del grupo. Sin dependencias, ESM.
 */

import { initTimeScroll } from "./time-scroll.js";

const REGISTRY = new WeakMap();
const MINUTE_STEP = 5;
let uid = 0;

const pad2 = (value) => String(value).padStart(2, "0");
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

/** Acepta "9:05", "9:05 PM", "21:05" o { hours, minutes }; 0–23 o null. */
export function parseTime(input) {
  if (input == null) return null;

  if (typeof input === "object") {
    const hours = Number(input.hours);
    const minutes = Number(input.minutes);
    if (!Number.isFinite(hours) || !Number.isFinite(minutes)) return null;
    return {
      hours: clamp(Math.trunc(hours), 0, 23),
      minutes: clamp(Math.trunc(minutes), 0, 59),
    };
  }

  const match = /^(\d{1,2}):(\d{1,2})(?:\s*([ap]m))?$/i.exec(
    String(input).trim(),
  );
  if (!match) return null;

  let hours = Number(match[1]);
  const minutes = Number(match[2]);
  const period = match[3] ? match[3].toUpperCase() : null;

  if (period) {
    if (hours < 1 || hours > 12) return null;
    hours = (hours % 12) + (period === "PM" ? 12 : 0);
  }

  if (hours > 23 || minutes > 59) return null;
  return { hours, minutes };
}

/**
 * Conecta un `[data-m3-time-picker]`; idempotente por raíz.
 * `view`: "dial" | "input" | "scroll"; con scroll, "input" solo se aplica si
 * existe el bloque input. Devuelve el controlador (value, hours, minutes,
 * period, view, field, setValue, setView, destroy).
 */
export function initTimePicker(root, options = {}) {
  if (!root || typeof root.querySelector !== "function") {
    throw new TypeError("initTimePicker: se esperaba un elemento raíz");
  }

  const existing = REGISTRY.get(root);
  if (existing) return existing;

  const doc = root.ownerDocument;
  const win = doc.defaultView;

  const dial = root.querySelector("[data-m3-time-picker-dial]");
  const numbers = Array.from(
    root.querySelectorAll("[data-m3-time-picker-number]"),
  );
  const hourButton = root.querySelector('[data-m3-time-picker-field="hour"]');
  const minuteButton = root.querySelector(
    '[data-m3-time-picker-field="minute"]',
  );
  const hourInput = root.querySelector("[data-m3-time-picker-hour-input]");
  const minuteInput = root.querySelector("[data-m3-time-picker-minute-input]");
  const periodButtons = Array.from(
    root.querySelectorAll("[data-m3-time-picker-period-button]"),
  );
  const views = Array.from(
    root.querySelectorAll("[data-m3-time-picker-view]"),
  );
  const toggle = root.querySelector("[data-m3-time-picker-toggle]");
  const toggleIcon = root.querySelector("[data-m3-time-picker-toggle-icon]");
  const status = root.querySelector("[data-m3-time-picker-status]");
  const output = root.querySelector("input[data-m3-time-picker-output]");
  const scrollRoot = root.querySelector("[data-m3-time-scroll]");
  const hasScroll = Boolean(scrollRoot);
  const hasInput = Boolean(
    root.querySelector('[data-m3-time-picker-view="input"]'),
  );
  const errorElement =
    root.querySelector("[data-m3-time-picker-error]") ??
    (root.nextElementSibling?.matches?.("[data-m3-time-picker-error]")
      ? root.nextElementSibling
      : null);
  if (errorElement && !errorElement.id) {
    errorElement.id = `m3-time-picker-error-${++uid}`;
  }

  const initialValue =
    options.value ??
    root.getAttribute("data-value") ??
    (hourInput && minuteInput
      ? `${hourInput.value || 0}:${minuteInput.value || 0}`
      : null);

  let state = parseTime(initialValue) ?? { hours: 0, minutes: 0 };
  let field =
    (options.field ?? root.getAttribute("data-field")) === "minute"
      ? "minute"
      : "hour";
  let view = hasScroll
    ? (options.view ?? root.getAttribute("data-view")) === "input" && hasInput
      ? "input"
      : "scroll"
    : (options.view ?? root.getAttribute("data-view")) === "input"
      ? "input"
      : "dial";
  const autoAdvance = options.autoAdvance !== false;
  function syncOverflow() {
    for (const view of views) {
      if (view.hidden || view.clientWidth === 0) continue;
      const selector = view.querySelector(
        ":scope > .m3-time-picker__selector",
      );
      if (!selector) continue;
      const viewRect = view.getBoundingClientRect();
      const children = [...selector.children]
        .map((child) => child.getBoundingClientRect())
        .filter((rect) => rect.width > 0);
      if (!children.length) continue;
      const overflow = Math.max(
        viewRect.left - Math.min(...children.map((rect) => rect.left)),
        Math.max(...children.map((rect) => rect.right)) - viewRect.right,
      );
      view.classList.toggle(
        "m3-time-picker__view--overflow",
        overflow > 1,
      );
    }
  }

  const labelKeys = {
    "dial-hour": "dialHour",
    "dial-minute": "dialMinute",
    "toggle-text": "toggleText",
    "toggle-dial": "toggleDial",
    "toggle-scroll": "toggleScroll",
  };
  const configuredLabel = (key) =>
    options.labels?.[key] ??
    options.labels?.[labelKeys[key]] ??
    root.getAttribute(`data-label-${key}`);
  const readLabel = (key, fallback) => configuredLabel(key) ?? fallback;
  const labels = {
    hour: readLabel("hour", "Hora"),
    minute: readLabel("minute", "Minuto"),
    period: readLabel("period", "Periodo de la hora"),
    dialHour: readLabel("dial-hour", "Esfera de horas"),
    dialMinute: readLabel("dial-minute", "Esfera de minutos"),
    toggleText: readLabel("toggle-text", "Cambiar a entrada de texto"),
    toggleDial: readLabel("toggle-dial", "Cambiar a esfera de reloj"),
    toggleScroll: readLabel(
      "toggle-scroll",
      "Cambiar a campos de desplazamiento",
    ),
  };
  const explicit = {
    hour: Boolean(configuredLabel("hour")),
    minute: Boolean(configuredLabel("minute")),
    period: Boolean(configuredLabel("period")),
    dialHour: Boolean(configuredLabel("dial-hour")),
    dialMinute: Boolean(configuredLabel("dial-minute")),
    toggleText: Boolean(configuredLabel("toggle-text")),
    toggleDial: Boolean(configuredLabel("toggle-dial")),
    toggleScroll: Boolean(configuredLabel("toggle-scroll")),
  };
  const initialText = (element) =>
    element?.getAttribute("aria-label")?.trim() ?? "";
  const stripNumber = (text, fallback) => {
    const cleaned = (text ?? "").replace(/\s+\d{1,2}$/, "").trim();
    return cleaned || fallback;
  };
  const hourPrefix = explicit.hour
    ? labels.hour
    : stripNumber(initialText(hourButton), labels.hour);
  const minutePrefix = explicit.minute
    ? labels.minute
    : stripNumber(initialText(minuteButton), labels.minute);
  const initialDial = initialText(dial);
  const defaultDial = ["Esfera de horas", "Esfera de minutos"];
  const customDial =
    !explicit.dialHour &&
    !explicit.dialMinute &&
    initialDial &&
    !defaultDial.includes(initialDial)
      ? initialDial
      : null;
  const initialToggle = initialText(toggle);
  const defaultToggle = [
    "Cambiar a entrada de texto",
    "Cambiar a esfera de reloj",
    "Cambiar a campos de desplazamiento",
  ];
  const customToggle =
    !explicit.toggleText &&
    !explicit.toggleDial &&
    !explicit.toggleScroll &&
    initialToggle &&
    !defaultToggle.includes(initialToggle)
      ? initialToggle
      : null;
  // Sufijo «de 12/60» solo con prefijos por defecto para no mezclar idiomas.
  const hourSuffix = !explicit.hour && hourPrefix === "Hora" ? " de 12" : "";
  const minuteSuffix =
    !explicit.minute && minutePrefix === "Minuto" ? " de 60" : "";
  const scrollLabels = {};
  if (configuredLabel("hour")) scrollLabels.hour = labels.hour;
  if (configuredLabel("minute")) scrollLabels.minute = labels.minute;

  for (const period of root.querySelectorAll(".m3-time-picker__period")) {
    if (explicit.period || !period.hasAttribute("aria-label")) {
      period.setAttribute("aria-label", labels.period);
    }
  }

  const periodOf = (hours) => (hours < 12 ? "AM" : "PM");
  const hour12 = () => state.hours % 12 || 12;
  const hourIndex = () => state.hours % 12;
  const minuteIndex = () => Math.round(state.minutes / MINUTE_STEP) % 12;
  const activeIndex = () => (field === "hour" ? hourIndex() : minuteIndex());

  // Ángulo acumulado: la manecilla interpola siempre el camino corto.
  let dialAngle = null;
  let scrollController = null;

  function shortAngle(target) {
    if (dialAngle === null) return target;
    let delta = (((target - dialAngle) % 360) + 540) % 360 - 180;
    if (delta === -180) delta = 180;
    return dialAngle + delta;
  }

  /** Pinta todas las representaciones; syncInputs:false no pisa lo escrito. */
  function render({ emit = true, source = "api", syncInputs = true } = {}) {
    const h = pad2(hour12());
    const m = pad2(state.minutes);
    const period = periodOf(state.hours);

    if (hourButton) {
      hourButton.textContent = h;
      hourButton.setAttribute("aria-pressed", field === "hour" ? "true" : "false");
      hourButton.setAttribute(
        "aria-label",
        `${hourPrefix} ${h}${hourSuffix}`,
      );
    }

    if (minuteButton) {
      minuteButton.textContent = m;
      minuteButton.setAttribute(
        "aria-pressed",
        field === "minute" ? "true" : "false",
      );
      minuteButton.setAttribute(
        "aria-label",
        `${minutePrefix} ${m}${minuteSuffix}`,
      );
    }

    if (hourInput && syncInputs) {
      hourInput.value = pad2(state.hours);
    }

    if (minuteInput && syncInputs) {
      minuteInput.value = m;
    }

    const isMinute = field === "minute";
    const active = activeIndex();

    numbers.forEach((button, index) => {
      const value = isMinute
        ? index * MINUTE_STEP
        : index === 0
          ? 12
          : index;
      const label = isMinute
        ? `${minutePrefix} ${pad2(value)}${minuteSuffix}`
        : `${hourPrefix} ${value}${hourSuffix}`;
      const text = isMinute ? pad2(value) : String(value);

      if (button.textContent !== text) button.textContent = text;
      button.setAttribute("aria-label", label);
      button.setAttribute(
        "aria-pressed",
        index === active ? "true" : "false",
      );
      button.tabIndex = index === active ? 0 : -1;
    });

    if (dial) {
      dial.setAttribute(
        "aria-label",
        customDial ?? (isMinute ? labels.dialMinute : labels.dialHour),
      );
      const target = isMinute ? state.minutes * 6 : hourIndex() * 30;
      dialAngle = shortAngle(target);
      dial.style.setProperty("--m3-time-picker-angle", `${dialAngle}deg`);
    }

    for (const button of periodButtons) {
      const value = button.getAttribute("data-m3-time-picker-period-button");
      button.setAttribute(
        "aria-pressed",
        value === period ? "true" : "false",
      );
    }

    if (status) status.textContent = `${h}:${m} ${period}`;

    const value24 = `${pad2(state.hours)}:${pad2(state.minutes)}`;
    if (output) output.value = value24;
    root.setAttribute("data-value", value24);
    scrollController?.setTime(state.hours, state.minutes);

    syncError();

    if (!emit) return;

    const detail = {
      hours: state.hours,
      minutes: state.minutes,
      period,
      value: value24,
      source,
      picker: root,
    };

    root.dispatchEvent(
      new CustomEvent("time-picker:change", { bubbles: true, detail }),
    );

    if (typeof options.onChange === "function") options.onChange(detail);
  }

  function setValue(value, { source = "api", emit = true } = {}) {
    const next = parseTime(value);
    if (!next) return false;
    state = next;
    render({ source, emit });
    return true;
  }

  function setField(next, { emit = false } = {}) {
    const value = next === "minute" ? "minute" : "hour";
    if (value === field) return;
    field = value;
    render({ emit, source: "api" });
  }

  function setPeriod(value) {
    const wanted = value === "PM" ? "PM" : "AM";
    if (periodOf(state.hours) === wanted) return;
    state.hours = (state.hours + 12) % 24;
    render({ source: "period" });
  }

  function focusNumber(index) {
    if (numbers.length === 0) return;
    const total = numbers.length;
    const target = ((index % total) + total) % total;
    numbers.forEach((button, i) => {
      button.tabIndex = i === target ? 0 : -1;
    });
    numbers[target].focus();
  }

  function selectNumber(index) {
    if (index < 0 || index >= numbers.length) return;
    const wasHour = field === "hour";

    if (wasHour) {
      const value = index === 0 ? 12 : index;
      state.hours = (value % 12) + (state.hours >= 12 ? 12 : 0);
      if (autoAdvance) field = "minute";
    } else {
      state.minutes = index * MINUTE_STEP;
    }

    render({ source: "dial" });

    /* Tras avanzar de hora a minuto, el foco sigue al minuto activo también
       con puntero: el botón pulsado acaba de cambiar de etiqueta y de roving. */
    if (wasHour && autoAdvance && field === "minute") {
      focusNumber(minuteIndex());
    }
  }

  function setView(next, { focus = true } = {}) {
    const value = hasScroll
      ? next === "input" && hasInput
        ? "input"
        : "scroll"
      : next === "input"
        ? "input"
        : "dial";
    view = value;

    for (const element of views) {
      element.hidden =
        element.getAttribute("data-m3-time-picker-view") !== value;
    }
    syncOverflow();

    root.setAttribute("data-view", value);

    if (toggle) {
      let label;
      if (hasScroll) {
        label = value === "input" ? labels.toggleScroll : labels.toggleText;
      } else {
        label = value === "dial" ? labels.toggleText : labels.toggleDial;
      }
      toggle.setAttribute("aria-label", customToggle ?? label);
    }

    if (toggleIcon) {
      let icon;
      if (hasScroll) {
        icon = value === "input" ? "touch_app" : "keyboard";
      } else {
        icon = value === "dial" ? "keyboard" : "schedule";
      }
      toggleIcon.textContent = icon;
    }

    if (hasScroll && value === "scroll") scrollController?.refresh();

    if (!focus) return;

    if (value === "input") {
      (field === "minute" ? minuteInput : hourInput)?.focus();
      return;
    }

    if (hasScroll) {
      const fieldSelector =
        field === "minute"
          ? '[data-m3-time-scroll-field="minute"] [data-m3-time-scroll-list]'
          : '[data-m3-time-scroll-field="hour"] [data-m3-time-scroll-list]';
      (
        scrollRoot.querySelector(fieldSelector) ??
        scrollRoot.querySelector("[data-m3-time-scroll-list]")
      )?.focus({ preventScroll: true });
      return;
    }

    focusNumber(activeIndex());
  }

  function readInput(input) {
    const raw = input.value.trim();
    if (raw === "") return null;
    const value = Number(raw);
    return Number.isFinite(value) ? Math.trunc(value) : null;
  }

  function onClick(event) {
    const target = event.target instanceof Element ? event.target : null;
    if (!target) return;

    const number = target.closest("[data-m3-time-picker-number]");
    if (number) {
      const index = numbers.indexOf(number);
      if (index !== -1) {
        selectNumber(index);
      }
      return;
    }

    const fieldButton = target.closest("[data-m3-time-picker-field]");
    if (fieldButton) {
      setField(fieldButton.getAttribute("data-m3-time-picker-field"));
      return;
    }

    const periodButton = target.closest(
      "[data-m3-time-picker-period-button]",
    );
    if (periodButton) {
      setPeriod(periodButton.getAttribute("data-m3-time-picker-period-button"));
      return;
    }

    if (target.closest("[data-m3-time-picker-toggle]")) {
      if (hasScroll && !hasInput) return;
      setView(
        hasScroll
          ? view === "scroll"
            ? "input"
            : "scroll"
          : view === "dial"
            ? "input"
            : "dial",
      );
    }
  }

  function onKeyDown(event) {
    if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) {
      return;
    }

    const target = event.target instanceof Element ? event.target : null;
    const periodButton = target?.closest(
      "[data-m3-time-picker-period-button]",
    );
    if (periodButton) {
      const buttonIndex = periodButtons.indexOf(periodButton);
      if (buttonIndex === -1) return;
      let next = null;
      if (event.key === "Home") next = 0;
      else if (event.key === "End") next = periodButtons.length - 1;
      else if (
        event.key === "ArrowLeft" ||
        event.key === "ArrowRight" ||
        event.key === "ArrowUp" ||
        event.key === "ArrowDown"
      ) {
        const rtl = win?.getComputedStyle(periodButton).direction === "rtl";
        const forward =
          event.key === "ArrowDown" ||
          (event.key === "ArrowRight" && !rtl) ||
          (event.key === "ArrowLeft" && rtl);
        const total = periodButtons.length;
        next = (buttonIndex + (forward ? 1 : -1) + total) % total;
      }
      if (next === null) return;
      event.preventDefault();
      const nextButton = periodButtons[next];
      setPeriod(
        nextButton.getAttribute("data-m3-time-picker-period-button"),
      );
      nextButton.focus({ preventScroll: true });
      return;
    }

    const number = target?.closest("[data-m3-time-picker-number]");
    if (!number) return;

    const index = numbers.indexOf(number);
    if (index === -1) return;

    const rtl = win?.getComputedStyle(number).direction === "rtl";
    let next;

    switch (event.key) {
      case "ArrowRight":
        next = index + (rtl ? -1 : 1);
        break;
      case "ArrowLeft":
        next = index + (rtl ? 1 : -1);
        break;
      case "ArrowDown":
        next = index + 1;
        break;
      case "ArrowUp":
        next = index - 1;
        break;
      case "Home":
        next = 0;
        break;
      case "End":
        next = numbers.length - 1;
        break;
      default:
        return;
    }

    event.preventDefault();
    focusNumber(next);
  }

  function ensureNumberVisible(number) {
    const view = number.closest(".m3-time-picker__view--dial");
    if (!view) return;
    const rect = number.getBoundingClientRect();
    const port = view.getBoundingClientRect();
    const ring = 6;
    if (rect.left - ring < port.left) {
      view.scrollLeft -= port.left - (rect.left - ring);
    } else if (rect.right + ring > port.right) {
      view.scrollLeft += rect.right + ring - port.right;
    }
  }

  function onFocusIn(event) {
    const target = event.target instanceof Element ? event.target : null;
    const number = target?.closest("[data-m3-time-picker-number]");
    if (!number) return;

    const index = numbers.indexOf(number);
    if (index === -1) return;

    numbers.forEach((button, i) => {
      button.tabIndex = i === index ? 0 : -1;
    });
    ensureNumberVisible(number);
  }

  function describedByWith(input, add) {
    const current = (input.getAttribute("aria-describedby") ?? "")
      .split(/\s+/)
      .filter(Boolean);
    const next = current.filter((token) => token !== errorElement?.id);
    if (add && errorElement?.id) next.push(errorElement.id);
    if (next.length) input.setAttribute("aria-describedby", next.join(" "));
    else input.removeAttribute("aria-describedby");
  }

  // Error: campos, columnas o periodo con aria-invalid/data-invalid.
  function syncError() {
    const marked = root.querySelectorAll(
      '[aria-invalid="true"], [data-invalid="true"]',
    );
    const controls = Array.from(new Set([hourInput, minuteInput, ...marked]));
    const invalid = controls.filter(
      (control) =>
        control &&
        ["aria-invalid", "data-invalid"].some(
          (name) => control.getAttribute(name) === "true",
        ),
    );
    if (errorElement) errorElement.hidden = invalid.length === 0;
    for (const control of controls) {
      if (control) {
        describedByWith(
          control,
          Boolean(errorElement && invalid.includes(control)),
        );
      }
    }
  }

  function onInput(event) {
    const input = event.target;
    if (input !== hourInput && input !== minuteInput) return;

    const isHour = input === hourInput;
    const max = isHour ? 23 : 59;
    const value = readInput(input);

    if (value === null) {
      input.removeAttribute("aria-invalid");
      syncError();
      return;
    }

    if (value < 0 || value > max) {
      input.setAttribute("aria-invalid", "true");
      syncError();
      return;
    }

    input.removeAttribute("aria-invalid");
    syncError();

    if (isHour) {
      if (state.hours === value) return;
      state.hours = value;
    } else {
      if (state.minutes === value) return;
      state.minutes = value;
    }

    render({ source: "input", syncInputs: false });
  }

  function onChange(event) {
    const input = event.target;
    if (input !== hourInput && input !== minuteInput) return;

    const isHour = input === hourInput;
    const max = isHour ? 23 : 59;
    const current = isHour ? state.hours : state.minutes;
    let value = readInput(input);
    if (value === null) value = current;
    value = clamp(value, 0, max);

    input.value = pad2(value);
    input.removeAttribute("aria-invalid");
    syncError();

    if (isHour) {
      if (state.hours === value) {
        render({ emit: false, syncInputs: false });
        return;
      }
      state.hours = value;
    } else {
      if (state.minutes === value) {
        render({ emit: false, syncInputs: false });
        return;
      }
      state.minutes = value;
    }

    render({ source: "input" });
  }

  root.addEventListener("click", onClick);
  root.addEventListener("keydown", onKeyDown);
  root.addEventListener("focusin", onFocusIn);
  root.addEventListener("input", onInput);
  root.addEventListener("change", onChange);

  const controller = {
    root,
    get value() {
      return `${pad2(state.hours)}:${pad2(state.minutes)}`;
    },
    get hours() {
      return state.hours;
    },
    get minutes() {
      return state.minutes;
    },
    get period() {
      return periodOf(state.hours);
    },
    get view() {
      return view;
    },
    get field() {
      return field;
    },
    setValue(value, config = {}) {
      return setValue(value, config);
    },
    setView(value, config = {}) {
      setView(value, config);
    },
    destroy() {
      root.removeEventListener("click", onClick);
      root.removeEventListener("keydown", onKeyDown);
      root.removeEventListener("focusin", onFocusIn);
      root.removeEventListener("input", onInput);
      root.removeEventListener("change", onChange);
      visibilityObserver?.disconnect();
      visibilityObserver = null;
      overflowObserver?.disconnect();
      overflowObserver = null;

      scrollController?.destroy();
      scrollController = null;
      REGISTRY.delete(root);
      return true;
    },
  };

  let visibilityObserver = null;
  let overflowObserver = null;
  if (typeof ResizeObserver === "function") {
    overflowObserver = new ResizeObserver(syncOverflow);
    overflowObserver.observe(root);
    overflowObserver.observe(doc.documentElement);
  }
  if (hasScroll) {
    scrollController = initTimeScroll(scrollRoot, {
      hours: state.hours,
      minutes: state.minutes,
      labels: scrollLabels,
      onChange: ({ hour, minute }) => {
        state.hours = (hour % 12) + (state.hours >= 12 ? 12 : 0);
        state.minutes = minute;
        render({ source: "scroll" });
      },
    });
    if (typeof ResizeObserver === "function") {
      visibilityObserver = new ResizeObserver(() => {
        if (root.getBoundingClientRect().width > 0) {
          scrollController?.refresh();
        }
      });
      visibilityObserver.observe(root);
    }
  }

  // Estado inicial sin evento: el consumidor aún no puede escucharlo.
  render({ emit: false, source: "init" });
  syncError();
  setView(view, { focus: false });

  REGISTRY.set(root, controller);
  return controller;
}

/** Inicializa los `[data-m3-time-picker]` de `scope` (por defecto document). */
export function initAllTimePickers(scope = document, options) {
  const roots = [];
  if (scope instanceof Element && scope.hasAttribute("data-m3-time-picker")) {
    roots.push(scope);
  }
  roots.push(...scope.querySelectorAll("[data-m3-time-picker]"));
  return roots.map((root) => initTimePicker(root, options));
}
