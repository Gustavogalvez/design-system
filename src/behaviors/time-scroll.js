/**
 * Time scroll — columnas de hora y minuto para `.m3-time-picker--scroll`.
 *
 * M3 Expressive publica `TimeScroll` como un pager vertical de 52 dp por
 * ítem dentro de un campo de 120 dp. En web se implementa con scroll-snap
 * nativo y un controlador que mantiene `aria-selected`, el valor del picker
 * y el foco de teclado. No dibuja el periodo AM/PM: lo gestiona el behavior
 * del time picker, que combina la hora de 12 h con su periodo.
 *
 * Contrato de markup:
 *   <div class="m3-time-picker__scroll" data-m3-time-scroll>
 *     <div class="m3-time-picker__scroll-field"
 *          data-m3-time-scroll-field="hour"
 *          data-min="1" data-max="12" data-label="Hora">
 *       <div class="m3-time-picker__scroll-list"
 *            data-m3-time-scroll-list role="listbox" tabindex="0"></div>
 *     </div>
 *     <span class="m3-time-picker__scroll-separator">:</span>
 *     <div ... minute ...></div>
 *     <div class="m3-time-picker__period" role="group">…</div>
 *   </div>
 *
 * Las opciones se generan desde `data-min`/`data-max`; el campo es un listbox
 * con `aria-activedescendant`. API:
 *   initTimeScroll(root, { hours, minutes, onChange }) →
 *     { setTime, refresh, destroy, get hour, get minute }
 *
 * Evento: `time-scroll-change` en la raíz, burbujea.
 *   detail = { hour, minute, root }
 *
 * Sin este módulo las columnas quedan vacías: genera opciones, sincroniza el
 * valor y mantiene el estado accesible. Si la raíz arranca oculta (por
 * ejemplo, un diálogo cerrado), llama a `refresh()` al mostrarla; el time
 * picker ya lo hace con un `ResizeObserver`.
 */

const REGISTRY = new WeakMap();
const SLOT = 52;

let uid = 0;

/**
 * Índice de una opción dentro de su columna.
 * @param {number} value
 * @param {number} min
 * @returns {number}
 */
export function scrollIndex(value, min) {
  return Math.max(0, Math.trunc(value) - Math.trunc(min));
}

/**
 * Valor de una opción a partir de su índice.
 * @param {number} index
 * @param {number} min
 * @returns {number}
 */
export function scrollValue(index, min) {
  return Math.trunc(min) + Math.trunc(index);
}

function slotHeight(field) {
  const measured = field.options[0]?.getBoundingClientRect().height ?? 0;
  return measured > 0 ? measured : SLOT;
}

function nearestIndex(scrollTop, count, slot) {
  return Math.min(count - 1, Math.max(0, Math.round(scrollTop / slot)));
}

function prefersReducedMotion(doc) {
  return doc.defaultView?.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function buildField(doc, baseId, field, labels = {}) {
  const kind =
    field.getAttribute("data-m3-time-scroll-field") === "minute"
      ? "minute"
      : "hour";
  const min = Number(
    field.getAttribute("data-min") ?? (kind === "hour" ? 1 : 0),
  );
  const max = Number(
    field.getAttribute("data-max") ?? (kind === "hour" ? 12 : 59),
  );
  const list = field.querySelector("[data-m3-time-scroll-list]");
  if (!list) {
    throw new TypeError("initTimeScroll: falta [data-m3-time-scroll-list]");
  }

  const label =
    labels?.[kind] ??
    field.getAttribute("data-label") ??
    (kind === "hour" ? "Hora" : "Minuto");
  const disabled =
    field.getAttribute("aria-disabled") === "true" ||
    field.hasAttribute("data-disabled") ||
    list.getAttribute("aria-disabled") === "true";
  list.replaceChildren();
  list.setAttribute("role", "listbox");
  list.setAttribute("aria-label", label);
  list.tabIndex = disabled ? -1 : 0;
  if (disabled) {
    field.setAttribute("aria-disabled", "true");
    list.setAttribute("aria-disabled", "true");
  }

  const options = [];
  for (let value = min; value <= max; value += 1) {
    const text = String(value).padStart(2, "0");
    const option = doc.createElement("button");
    option.type = "button";
    option.className = "m3-time-picker__scroll-option";
    option.setAttribute("role", "option");
    option.id = `${baseId}-${kind}-${value}`;
    option.dataset.value = String(value);
    option.textContent = text;
    option.setAttribute("aria-label", `${label} ${text}`);
    option.setAttribute("aria-selected", "false");
    option.tabIndex = -1;
    option.disabled = disabled;
    list.append(option);
    options.push(option);
  }

  return {
    field,
    kind,
    min,
    max,
    list,
    options,
    disabled,
    value: min,
    timer: 0,
    syncing: false,
    targetTop: 0,
    listeners: [],
  };
}

/**
 * Conecta las columnas de un time picker scroll.
 * @param {Element} root
 * @param {{ hours?: number, minutes?: number, onChange?: (detail: { hour: number, minute: number }) => void }} [options]
 */
export function initTimeScroll(root, options = {}) {
  if (!root || typeof root.querySelector !== "function") {
    throw new TypeError("initTimeScroll: se esperaba un elemento raíz");
  }
  if (REGISTRY.has(root)) return REGISTRY.get(root);

  const doc = root.ownerDocument;
  const baseId = root.id || `m3-time-scroll-${++uid}`;
  const fields = Array.from(
    root.querySelectorAll("[data-m3-time-scroll-field]"),
  ).map((field) => buildField(doc, baseId, field, options.labels));
  const hourField = fields.find((field) => field.kind === "hour");
  const minuteField = fields.find((field) => field.kind === "minute");

  if (!hourField || !minuteField) {
    throw new TypeError(
      "initTimeScroll: se necesitan columnas de hora y minuto",
    );
  }

  const notify = () => {
    const detail = {
      hour: hourField.value,
      minute: minuteField.value,
      root,
    };
    root.dispatchEvent(
      new CustomEvent("time-scroll-change", { bubbles: true, detail }),
    );
    options.onChange?.({ hour: detail.hour, minute: detail.minute });
  };

  function paint(field, index) {
    field.options.forEach((option, position) => {
      option.setAttribute(
        "aria-selected",
        String(position === index),
      );
    });
    const selected = field.options[index];
    if (selected) {
      field.list.setAttribute("aria-activedescendant", selected.id);
    }
  }

  function setSelected(field, value, { smooth = false } = {}) {
    const index = scrollIndex(value, field.min);
    const option = field.options[index];
    if (!option) return;
    field.value = scrollValue(index, field.min);
    paint(field, index);

    const top = index * slotHeight(field);
    field.targetTop = top;
    if (Math.abs(field.list.scrollTop - top) <= 1) {
      field.syncing = false;
      return;
    }
    field.syncing = true;
    field.list.scrollTo({
      top,
      behavior: smooth && !prefersReducedMotion(doc) ? "smooth" : "auto",
    });
  }

  function commit(field) {
    const index = nearestIndex(
      field.list.scrollTop,
      field.options.length,
      slotHeight(field),
    );
    const value = scrollValue(index, field.min);
    if (value === field.value) return;
    field.value = value;
    paint(field, index);
    notify();
  }

  function settle(field) {
    const top = scrollIndex(field.value, field.min) * slotHeight(field);
    clearTimeout(field.timer);
    field.syncing = true;
    field.targetTop = top;
    field.list.scrollTo({ top, behavior: "auto" });
    field.syncing = false;
  }

  function select(field, value) {
    if (field.disabled) return;
    clearTimeout(field.timer);
    // La columna activa no se "asienta": su animación la reemplaza la nueva.
    for (const other of fields) {
      if (other !== field) settle(other);
    }
    const changed = scrollValue(scrollIndex(value, field.min), field.min) !== field.value;
    setSelected(field, value, { smooth: true });
    if (changed) notify();
  }

  function release(field) {
    field.syncing = false;
  }

  function onScroll(field) {
    if (field.disabled) return;
    if (field.syncing) {
      if (Math.abs(field.list.scrollTop - field.targetTop) <= 2) {
        release(field);
      }
      return;
    }
    clearTimeout(field.timer);
    field.timer = doc.defaultView?.setTimeout(() => commit(field), 80);
  }

  for (const field of fields) {
    const add = (type, handler, options) => {
      field.list.addEventListener(type, handler, options);
      field.listeners.push([type, handler]);
    };

    add("scroll", () => onScroll(field), { passive: true });
    const interrupt = () => release(field);
    add("pointerdown", interrupt, { passive: true });
    add("wheel", interrupt, { passive: true });
    add("touchstart", interrupt, { passive: true });
    add("click", (event) => {
      if (field.disabled) return;
      const option =
        event.target instanceof Element
          ? event.target.closest('[role="option"]')
          : null;
      if (!option) return;
      const value = Number(option.dataset.value);
      if (!Number.isFinite(value)) return;
      select(field, value);
      field.list.focus({ preventScroll: true });
    });
    add("keydown", (event) => {
      if (
        field.disabled ||
        event.defaultPrevented ||
        event.altKey ||
        event.ctrlKey ||
        event.metaKey
      ) {
        return;
      }
      // Si el usuario acaba de desplazar con la rueda y aún no ha asentado,
      // la posición manda: se compromete antes de calcular el paso.
      if (!field.syncing) {
        clearTimeout(field.timer);
        commit(field);
      }
      const index = scrollIndex(field.value, field.min);
      let next;
      switch (event.key) {
        case "Enter":
        case " ":
          // M3: Espacio o Enter activa el campo y confirma la opción activa.
          event.preventDefault();
          select(field, field.value);
          return;
        case "ArrowDown":
        case "ArrowRight":
          next = index + 1;
          break;
        case "ArrowUp":
        case "ArrowLeft":
          next = index - 1;
          break;
        case "Home":
          next = 0;
          break;
        case "End":
          next = field.options.length - 1;
          break;
        case "PageUp":
          next = index - 10;
          break;
        case "PageDown":
          next = index + 10;
          break;
        default:
          return;
      }
      event.preventDefault();
      const target = Math.min(
        field.options.length - 1,
        Math.max(0, next),
      );
      select(field, scrollValue(target, field.min));
    });
  }

  let observer = null;
  if (typeof ResizeObserver === "function") {
    observer = new ResizeObserver(() => {
      doc.defaultView?.requestAnimationFrame(() => {
        const rect = root.getBoundingClientRect();
        if (rect.width > 0 && rect.height > 0) {
          setSelected(hourField, hourField.value);
          setSelected(minuteField, minuteField.value);
        }
      });
    });
    observer.observe(root);
    for (const field of fields) observer.observe(field.field);
  }

  const controller = {
    root,
    get hour() {
      return hourField.value;
    },
    get minute() {
      return minuteField.value;
    },
    setTime(hours, minutes, config = {}) {
      const hourValue =
        hourField.min === 0 ? hours : hours % 12 || 12;
      if (hourField.value !== hourValue) {
        setSelected(hourField, hourValue, { smooth: config.smooth });
      }
      if (minuteField.value !== minutes) {
        setSelected(minuteField, minutes, { smooth: config.smooth });
      }
    },
    refresh() {
      setSelected(hourField, hourField.value);
      setSelected(minuteField, minuteField.value);
    },
    destroy() {
      observer?.disconnect();
      for (const field of fields) {
        clearTimeout(field.timer);
        for (const [type, handler] of field.listeners) {
          field.list.removeEventListener(type, handler);
        }
        field.listeners = [];
        field.list.replaceChildren();
        field.list.removeAttribute("role");
        field.list.removeAttribute("aria-label");
        field.list.removeAttribute("aria-activedescendant");
        field.list.removeAttribute("aria-disabled");
        field.list.removeAttribute("tabindex");
        field.field.removeAttribute("aria-disabled");
      }
      REGISTRY.delete(root);
    },
  };

  const initialHour =
    hourField.min === 0
      ? (options.hours ?? 0) % 24
      : (options.hours ?? 0) % 12 || 12;
  setSelected(hourField, initialHour);
  setSelected(minuteField, options.minutes ?? 0);
  REGISTRY.set(root, controller);
  return controller;
}
