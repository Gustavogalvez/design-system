/**
 * Date picker — comportamiento M3 Expressive para una fecha (docked y modal).
 *
 * El CSS dibuja la tarjeta; este módulo resuelve la lógica del DOM:
 * generación del mes y días de semana según locale, navegación por teclado,
 * selección, menús de mes/año, entrada de fecha manual y modal nativo.
 *
 * Contrato de datos: `data-date`, `data-year`, `data-month` y atributos
 * `data-date-picker-*` (ver `src/behaviors/date-picker.d.ts`). Emite en el
 * root, con burbujeo: `date-picker:open`, `close`, `confirm`, `change` y
 * `month`. Sin dependencias, ESM.
 */

import {
  cancelFocusFrame,
  closeOthers,
  focusWhenReady,
  isTopLayer,
  lockScroll,
  popLayer,
  pushLayer,
  syncToggles,
  trapTab,
  unlockScroll,
} from "./_shared.js";

/** Instancias vivas por root para idempotencia y cierre de otros modales. */
const REGISTRY = new Map();
const OPEN_CLASS = "m3-date-picker-modal--open";
const MONTH_CHANGE_CLASS = "m3-date-picker--month-change";
/** Lunes de referencia para resolver el primer día de semana del locale. */
const MONDAY_BASE = new Date(2024, 0, 1, 12);
const ORDER_KEYS = new Set(["dmy", "mdy", "ymd"]);

/** Textos de interfaz resueltos por idioma base del locale. */
const STRINGS = {
  es: {
    month: "Mes",
    year: "Año",
    format: "Formato",
    date: "Fecha",
    edit: "Introducir fecha",
    calendar: "Mostrar calendario",
    invalid: "Fecha no válida. Usa el formato",
    noDate: "Sin fecha",
  },
  en: {
    month: "Month",
    year: "Year",
    format: "Format",
    date: "Date",
    edit: "Enter date",
    calendar: "Show calendar",
    invalid: "Invalid date. Use the format",
    noDate: "No date",
  },
  ar: {
    month: "الشهر",
    year: "السنة",
    format: "التنسيق",
    date: "التاريخ",
    edit: "إدخال التاريخ",
    calendar: "عرض التقويم",
    invalid: "تاريخ غير صالح. استخدم التنسيق",
    noDate: "بلا تاريخ",
  },
};

/**
 * Devuelve los textos de interfaz del idioma base del locale (`es` por defecto).
 * @param {string} [locale]
 */
export function datePickerStrings(locale = "es") {
  const base = String(locale || "es").toLowerCase().split("-")[0];
  return STRINGS[base] || STRINGS.es;
}

/**
 * Patrón visible para la entrada manual según locale y orden de campos.
 * @param {string} [locale]
 * @param {"dmy"|"mdy"|"ymd"} [order]
 */
export function dateInputPattern(
  locale = "es",
  order = dateOrderForLocale(locale),
) {
  const spanish = String(locale || "es").toLowerCase().startsWith("es");
  const tokens = { d: "dd", m: "mm", y: spanish ? "aaaa" : "yyyy" };
  return [...order].map((key) => tokens[key]).join("/");
}

/**
 * Milisegundos hasta la medianoche local siguiente (con 1 s de margen).
 * @param {Date} [now]
 */
export function msUntilNextDay(now = new Date()) {
  const next = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate() + 1,
    0,
    0,
    1,
  );
  return Math.max(1, next.getTime() - now.getTime());
}

/**
 * Orden de día/mes/año del locale (`dmy` para es, `mdy` para en-US…).
 * Se fija el calendario gregoriano para no depender del calendario por defecto.
 */
export function dateOrderForLocale(locale = "es") {
  try {
    const order = new Intl.DateTimeFormat(locale, {
      day: "numeric",
      month: "numeric",
      year: "numeric",
      calendar: "gregory",
    })
      .formatToParts(new Date(2026, 10, 23, 12))
      .filter(
        (part) =>
          part.type === "day" ||
          part.type === "month" ||
          part.type === "year",
      )
      .map((part) => part.type[0])
      .join("");
    if (ORDER_KEYS.has(order)) return order;
  } catch {
    /* locale inválido: cae al orden español. */
  }
  return "dmy";
}

/**
 * Formatea una fecha como texto numérico localizado (`17/12/2026`).
 * @param {Date} date
 * @param {string} [locale]
 * @param {"dmy"|"mdy"|"ymd"|null} [order]
 */
export function formatDateInput(date, locale = "es", order = null) {
  const sequence = ORDER_KEYS.has(order) ? order : dateOrderForLocale(locale);
  const values = {
    d: pad2(date.getDate()),
    m: pad2(date.getMonth() + 1),
    y: String(date.getFullYear()).padStart(4, "0"),
  };
  return [...sequence].map((key) => values[key]).join("/");
}

/**
 * Parsea una fecha escrita a mano aceptando `/`, `-`, `.` y espacios, con
 * mes/día de uno o dos dígitos y año de cuatro. No aplica máscaras al escribir:
 * la normalización ocurre al confirmar o salir del campo.
 * @param {string} text
 * @param {string} [locale]
 * @param {"dmy"|"mdy"|"ymd"|null} [order]
 * @returns {Date|null}
 */
export function parseDateInput(text, locale = "es", order = null) {
  if (typeof text !== "string") return null;
  const parts = text.trim().split(/[/.\-\s]+/).filter(Boolean);
  if (parts.length !== 3 || parts.some((part) => !/^\d+$/.test(part))) {
    return null;
  }
  const sequence = ORDER_KEYS.has(order) ? order : dateOrderForLocale(locale);
  let year;
  let month;
  let day;
  if (parts[0].length === 4) {
    // ISO o año primero: YYYY-MM-DD / YYYY/MM/DD.
    [year, month, day] = parts.map(Number);
    if (parts[1].length > 2 || parts[2].length > 2) return null;
  } else {
    // El año debe ir al final con cuatro dígitos.
    if (sequence === "ymd" || parts[2].length !== 4) return null;
    if (parts[0].length > 2 || parts[1].length > 2) return null;
    const [first, second, third] = parts.map(Number);
    if (sequence === "mdy") {
      month = first;
      day = second;
    } else {
      day = first;
      month = second;
    }
    year = third;
  }
  if (
    !Number.isInteger(year) ||
    year < 1000 ||
    year > 9999 ||
    month < 1 ||
    month > 12 ||
    day < 1 ||
    day > daysInMonth(year, month - 1)
  ) {
    return null;
  }
  return new Date(year, month - 1, day, 12);
}

/**
 * Primer día de la semana del locale como índice de `Date.getDay()`
 * (0 = domingo … 6 = sábado). Sin información válida, lunes.
 */
export function weekStartForLocale(locale = "es") {
  try {
    const intlLocale = new Intl.Locale(locale);
    const info =
      typeof intlLocale.getWeekInfo === "function"
        ? intlLocale.getWeekInfo()
        : intlLocale.weekInfo;
    if (info && Number.isInteger(info.firstDay)) return info.firstDay % 7;
  } catch {
    /* locale inválido: lunes por defecto. */
  }
  return 1;
}

let instanceCount = 0;

/** Rellena con cero a la izquierda. */
function pad2(value) {
  return String(value).padStart(2, "0");
}

/** Fecha local a mediodía: evita saltos de día por DST. */
function atNoon(date) {
  return new Date(
    date.getFullYear(),
    date.getMonth(),
    date.getDate(),
    12,
    0,
    0,
    0,
  );
}

function toISO(date) {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(
    date.getDate(),
  )}`;
}

/** Parseo estricto ISO `YYYY-MM-DD`; rechaza fechas inexistentes. */
function parseISO(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return null;
  }
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(year, month - 1, day, 12);
  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) {
    return null;
  }
  return date;
}

function addDays(date, amount) {
  const next = new Date(date);
  next.setDate(next.getDate() + amount);
  return atNoon(next);
}

function daysInMonth(year, month) {
  return new Date(year, month + 1, 0).getDate();
}

/** Suma meses conservando el día, acotado al último día del mes destino. */
function addMonths(date, amount) {
  const year = date.getFullYear();
  const month = date.getMonth();
  const target = new Date(year, month + amount, 1, 12);
  target.setDate(
    Math.min(
      date.getDate(),
      daysInMonth(target.getFullYear(), target.getMonth()),
    ),
  );
  return atNoon(target);
}

function isRTL(element) {
  return getComputedStyle(element).direction === "rtl";
}

/** Locale del ancestro `[lang]` más cercano, o del documento, o `es`. */
function localeOf(root) {
  const doc = root.ownerDocument;
  return (
    root.closest("[lang]")?.getAttribute("lang") ||
    doc?.documentElement.lang ||
    "es"
  );
}

function formatter(locale, options) {
  try {
    return new Intl.DateTimeFormat(locale, options);
  } catch {
    return new Intl.DateTimeFormat("es", options);
  }
}

/** Crea un formateador gregoriano con el locale dado. */
function formatFor(locale, extra) {
  return formatter(locale, { calendar: "gregory", ...extra });
}

/** Define atributos ARIA solo si el consumidor no los trajo ya. */
function setAttrs(el, values) {
  if (!el) return;
  for (const key in values) {
    const value = values[key];
    if (value && !el.hasAttribute(key)) el.setAttribute(key, value);
  }
}

/** Escapa texto para los `innerHTML` de días y cabeceras de semana. */
const escapeHtml = (value) =>
  String(value).replace(/[&<>"]/g, (char) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
  })[char]);

/**
 * Controlador del calendario M3 Expressive. Instancia única por root; aplica
 * docked o modal según el ancestro `[data-date-picker-modal]`.
 */
export class DatePicker {
  constructor(root, options = {}) {
    if (!(root instanceof HTMLElement)) {
      throw new TypeError("DatePicker necesita un elemento raíz.");
    }
    // Reinstanciar el mismo calendario devuelve el existente.
    const previous = REGISTRY.get(root);
    if (previous) return previous;

    this.grid = root.querySelector("[data-date-picker-grid], [role='grid']");
    if (!this.grid) {
      throw new Error(
        "DatePicker: falta la rejilla [data-date-picker-grid] dentro del root.",
      );
    }

    this.root = root;
    // `closest` incluye al propio root: soporta <dialog> o fallback <div>.
    this.modal = root.closest("[data-date-picker-modal]");
    this.isModal = Boolean(this.modal);
    this.nativeDialog = Boolean(
      this.modal &&
        typeof HTMLDialogElement !== "undefined" &&
        this.modal instanceof HTMLDialogElement,
    );
    this.scrim =
      this.modal?.querySelector("[data-date-picker-scrim]") || null;

    this.periodEl = root.querySelector(
      "[data-date-picker-period], .m3-date-picker__period",
    );
    this.selectedEl = root.querySelector(
      "[data-date-picker-selected], .m3-date-picker__selected",
    );
    this.labelEl = root.querySelector(
      "[data-date-picker-label], .m3-date-picker__label",
    );
    this.prevButton = root.querySelector("[data-date-picker-prev]");
    this.nextButton = root.querySelector("[data-date-picker-next]");
    this.confirmButton = root.querySelector("[data-date-picker-confirm]");
    this.editButton = root.querySelector("[data-date-picker-edit]");
    this.inputView = root.querySelector("[data-date-picker-input-view]");
    this.inputEl = root.querySelector("[data-date-picker-input]");
    this.inputError = root.querySelector("[data-date-picker-input-error]");
    this.menuEl = null;
    this._menuOpener = null;
    this._selectorBox = null;

    if (!root.id) root.id = `m3-date-picker-${++instanceCount}`;
    this.id = root.id;
    for (const [el, suffix] of [
      [this.labelEl, "label"],
      [this.selectedEl, "selected"],
      [this.periodEl, "period"],
    ]) {
      if (el && !el.id) el.id = `${this.id}-${suffix}`;
    }

    const labels = {
      "aria-labelledby": this.labelEl?.id,
      "aria-describedby": this.selectedEl?.id,
    };
    if (this.isModal && this.nativeDialog) {
      setAttrs(this.modal, labels);
    } else if (this.isModal) {
      root.setAttribute("role", "dialog");
      root.setAttribute("aria-modal", "true");
      setAttrs(root, { tabindex: "-1", ...labels });
    } else {
      setAttrs(root, { role: "group", ...labels });
    }
    setAttrs(this.grid, {
      role: "grid",
      "aria-labelledby": this.periodEl?.id,
    });

    this.options = {
      returnFocus: true,
      lockScroll: true,
      closeOnSelect: false,
      initialFocus: null,
      ...options,
    };
    if (root.dataset.datePickerReturnFocus === "false") {
      this.options.returnFocus = false;
    }
    if (root.dataset.datePickerLockScroll === "false") {
      this.options.lockScroll = false;
    }
    if (root.dataset.datePickerCloseOnSelect === "true") {
      this.options.closeOnSelect = true;
    }

    this.locale = localeOf(root);
    // Todos los formateadores comparten primero el locale y el calendario gregoriano.
    const makeFormatter = (extra) => formatFor(this.locale, extra);
    this.fullFormatter = makeFormatter({
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
    });
    this.longFormatter = makeFormatter({
      day: "numeric",
      month: "long",
      year: "numeric",
    });
    this.periodFormatter = makeFormatter({ month: "long", year: "numeric" });
    this.shortWeekdayFormatter = makeFormatter({ weekday: "short" });
    this.longWeekdayFormatter = makeFormatter({ weekday: "long" });
    this.monthFormatter = makeFormatter({ month: "long" });
    this.numberFormatter = formatterNumber(this.locale);
    this.strings = datePickerStrings(this.locale);
    // El orden de entrada se puede fijar con data-date-picker-input-format.
    this.dateOrder = ORDER_KEYS.has(root.dataset.datePickerInputFormat)
      ? root.dataset.datePickerInputFormat
      : dateOrderForLocale(this.locale);
    this.weekStart = weekStartForLocale(this.locale);

    this.today = atNoon(new Date());
    this._todayTimer = null;

    // Valor inicial: data-date > celda seleccionada > celda de hoy > null.
    const initialIso =
      root.dataset.date ||
      root.querySelector('[aria-selected="true"][data-date]')?.dataset.date ||
      root.querySelector(`[data-date="${toISO(this.today)}"]`)?.dataset.date ||
      null;
    this.value = parseISO(initialIso);
    this.committed = this.value ? new Date(this.value) : null;

    const viewDate = this.value || this.today;
    const yearValue = Number.parseInt(root.dataset.year, 10);
    const monthValue = Number.parseInt(root.dataset.month, 10);
    this.viewYear = Number.isInteger(yearValue)
      ? yearValue
      : viewDate.getFullYear();
    this.viewMonth = Number.isInteger(monthValue)
      ? Math.min(11, Math.max(0, monthValue - 1))
      : viewDate.getMonth();

    this.viewMode = "day";
    this.inputMode = false;
    this.isOpen = this.isModal
      ? this.nativeDialog
        ? this.modal.hasAttribute("open")
        : this.modal.classList.contains(OPEN_CLASS)
      : true;
    this._opener = null;
    this._destroyed = false;
    this._rovingIso = null;
    this._scrollLocked = false;
    this._focusFrame = null;

    // Enlaza todos los handlers privados una sola vez por instancia.
    for (const name of Object.getOwnPropertyNames(DatePicker.prototype)) {
      if (name.startsWith("_") && typeof this[name] === "function") {
        this[name] = this[name].bind(this);
      }
    }

    this.grid.addEventListener("click", this._onGridClick);
    this.grid.addEventListener("focusin", this._onGridFocusIn);
    this.grid.addEventListener("keydown", this._onGridKeyDown);
    root.addEventListener("keydown", this._onRootKeyDown);
    root.addEventListener("focusout", this._onRootFocusOut);
    root.addEventListener("input", this._onRootInput);
    root.addEventListener("focusin", this._onTodayChange);
    document.addEventListener("click", this._onDocumentClick);
    document.addEventListener("keydown", this._onDocumentKeyDown);
    document.addEventListener("visibilitychange", this._onTodayChange);
    root.ownerDocument.defaultView?.addEventListener(
      "focus",
      this._onTodayChange,
    );
    this.prevButton?.addEventListener("click", this._onPrevClick);
    this.nextButton?.addEventListener("click", this._onNextClick);
    this.scrim?.addEventListener("click", this._onScrimClick);
    this.modal?.addEventListener("click", this._onModalClick);
    if (this.nativeDialog) {
      this.modal.addEventListener("cancel", this._onDialogCancel);
      this.modal.addEventListener("close", this._onDialogClose);
    }

    this._enhanceSelectors();
    this._initInput();
    this._render();
    this._syncToggles();
    this._scheduleTodayRefresh();

    if (this.isModal) {
      this._syncModalState();
      if (this.isOpen) {
        pushLayer(this.modal);
        this.committed = this.value ? new Date(this.value) : null;
        this._lockScroll();
        this._focusCell(this._initialFocusIso());
      }
    }

    REGISTRY.set(root, this);
  }

  /**
   * Abre el modal (solo modal). `opener` recupera el foco al cerrar y la vista
   * arranca en el mes del valor elegido o de hoy.
   */
  open(opener = document.activeElement) {
    if (!this.isModal || this._destroyed || this.isOpen) return this;

    closeOthers(REGISTRY, this, (other) => other.isModal && other.isOpen);

    this._refreshToday();
    this._opener = opener instanceof HTMLElement ? opener : null;
    this.isOpen = true;
    pushLayer(this.modal);

    if (this.inputMode) this._setInputMode(false, { focus: false });
    if (this.viewMode !== "day") this._setViewMode("day", { focus: false });

    const viewDate = this.value || this.today;
    this.viewYear = viewDate.getFullYear();
    this.viewMonth = viewDate.getMonth();
    this._render();

    this.modal.classList.add(OPEN_CLASS);
    if (this.nativeDialog && !this.modal.open) {
      this.modal.showModal();
    }
    this._syncModalState();
    this._syncToggles();
    this._lockScroll();
    this._focusCell(this._initialFocusIso());
    this._emit("date-picker:open");
    return this;
  }

  /**
   * Cierra el modal; `revert` descarta el borrador y `restoreFocus` devuelve
   * el foco al disparador. Comparte la limpieza con `_onDialogClose`.
   */
  close({ restoreFocus = this.options.returnFocus, revert = false } = {}) {
    if (!this.isModal || this._destroyed || !this.isOpen) return this;
    if (revert) this._revert();
    this.isOpen = false;
    popLayer(this.modal);
    this.modal.classList.remove(OPEN_CLASS);
    if (this.nativeDialog && this.modal.open) this.modal.close();
    this._syncToggles();
    this._unlockScroll();
    this._finishClose(restoreFocus);
    return this;
  }

  _finishClose(restoreFocus) {
    const opener = this._opener;
    this._opener = null;
    if (restoreFocus && opener?.isConnected) {
      opener.focus({ preventScroll: true });
    } else if (this.root.contains(document.activeElement)) {
      document.activeElement.blur();
    }
    this._syncModalState();
    this._emit("date-picker:close");
  }

  /** Alterna apertura del modal. */
  toggle(opener = document.activeElement) {
    return this.isOpen ? this.close() : this.open(opener);
  }

  /** Confirma el borrador, emite `date-picker:confirm` y cierra el modal. */
  confirm() {
    if (this._destroyed) return this;
    if (this.inputMode && this.inputEl) {
      const valid = this._commitInput();
      if (!valid) {
        this.inputEl.focus({ preventScroll: true });
        return this;
      }
    }
    if (!this.value) return this;

    this.committed = new Date(this.value);
    if (this.confirmButton) this.confirmButton.disabled = false;
    this._emit("date-picker:confirm");

    if (this.isModal && this.isOpen) {
      this.close({ revert: false });
    }
    return this;
  }

  /** Descarta el borrador y vuelve a la última fecha confirmada. */
  cancel({ restoreFocus = this.options.returnFocus } = {}) {
    if (this._destroyed) return this;

    this._revert();

    if (this.isModal && this.isOpen) {
      this.close({ restoreFocus, revert: false });
    }
    return this;
  }

  /** Selecciona una fecha (borrador) sin confirmar. */
  select(date, { focus = false, emit = true, source = "api" } = {}) {
    if (this._destroyed) return this;

    const next = typeof date === "string" ? parseISO(date) : atNoon(date);
    if (!next || Number.isNaN(next.getTime())) return this;

    const previous = this.value ? new Date(this.value) : null;
    const nextIso = toISO(next);
    if (previous && toISO(previous) === nextIso) {
      this._setRoving(nextIso);
      if (focus) this._focusCell(nextIso);
      if (this.isModal && this.isOpen && this.options.closeOnSelect) {
        this.confirm();
      }
      return this;
    }

    this.value = next;
    this.root.dataset.date = nextIso;
    const viewChanged =
      next.getFullYear() !== this.viewYear ||
      next.getMonth() !== this.viewMonth;

    if (viewChanged) {
      this._setView(next);
      this._render({ focusIso: nextIso, focus });
    } else {
      this._syncSelection();
      this._setRoving(nextIso);
      if (focus) this._focusCell(nextIso);
    }

    if (emit) {
      this._emit("date-picker:change", {
        previousDate: previous,
        previousIso: previous ? toISO(previous) : null,
        source,
      });
    }

    if (this.isModal && this.isOpen && this.options.closeOnSelect) {
      this.confirm();
    }
    return this;
  }

  /** @returns {Date|null} Fecha seleccionada (borrador). */
  get selectedDate() {
    return this.value ? new Date(this.value) : null;
  }

  /** @returns {Date|null} Fecha confirmada con Aceptar. */
  get confirmedDate() {
    return this.committed ? new Date(this.committed) : null;
  }

  /**
   * Retira listeners, cancela timers, elimina selectores/menú generados,
   * restaura el periodo y libera scroll/foco. Idempotente.
   */
  destroy() {
    if (this._destroyed) return;
    this._destroyed = true;
    clearTimeout(this._monthTimer);
    clearTimeout(this._todayTimer);
    this._monthBurst = false;
    this.root.classList.remove(MONTH_CHANGE_CLASS);

    const opener = this._opener;
    const wasOpen = this.isOpen;

    this.grid.removeEventListener("click", this._onGridClick);
    this.grid.removeEventListener("focusin", this._onGridFocusIn);
    this.grid.removeEventListener("keydown", this._onGridKeyDown);
    this.root.removeEventListener("keydown", this._onRootKeyDown);
    this.root.removeEventListener("focusout", this._onRootFocusOut);
    this.root.removeEventListener("input", this._onRootInput);
    this.root.removeEventListener("focusin", this._onTodayChange);
    document.removeEventListener("click", this._onDocumentClick);
    document.removeEventListener("keydown", this._onDocumentKeyDown);
    document.removeEventListener("visibilitychange", this._onTodayChange);
    this.root.ownerDocument.defaultView?.removeEventListener(
      "focus",
      this._onTodayChange,
    );
    this.prevButton?.removeEventListener("click", this._onPrevClick);
    this.nextButton?.removeEventListener("click", this._onNextClick);
    this.scrim?.removeEventListener("click", this._onScrimClick);
    this.modal?.removeEventListener("click", this._onModalClick);
    if (this.nativeDialog) {
      this.modal.removeEventListener("cancel", this._onDialogCancel);
      this.modal.removeEventListener("close", this._onDialogClose);
      if (this.modal.open) this.modal.close();
    }

    cancelFocusFrame(this);
    popLayer(this.modal);
    this._unlockScroll();

    this.modal?.classList.remove(OPEN_CLASS);
    this.modal?.removeAttribute("inert");
    this.modal?.removeAttribute("aria-hidden");

    if (this.menuEl) {
      this.menuEl.remove();
      this.menuEl = null;
    }
    this._selectorBox?.remove();
    this._selectorBox = null;
    this.monthButton = null;
    this.yearButton = null;
    this._menuOpener = null;
    this.periodEl?.classList.remove("m3-date-picker__period--live-only");
    const toolbar = this.root.querySelector(".m3-date-picker__toolbar");
    if (toolbar) toolbar.hidden = false;
    const calendar = this.root.querySelector(".m3-date-picker__calendar");
    if (calendar) calendar.hidden = false;
    if (this.inputView) this.inputView.hidden = true;
    if (this.editButton) {
      const icon = this.editButton.querySelector(".m3-icon");
      if (icon) icon.textContent = "edit";
      this.editButton.setAttribute("aria-label", this.strings.edit);
      this.editButton.title = this.strings.edit;
    }
    this.prevButton?.removeAttribute("aria-keyshortcuts");
    this.nextButton?.removeAttribute("aria-keyshortcuts");

    for (const toggle of document.querySelectorAll("[data-date-picker-open]")) {
      if (toggle.getAttribute("data-date-picker-open") !== this.id) continue;
      toggle.removeAttribute("aria-expanded");
      toggle.removeAttribute("aria-controls");
      toggle.removeAttribute("aria-haspopup");
    }

    if (wasOpen && opener?.isConnected) {
      opener.focus({ preventScroll: true });
    }

    this.isOpen = false;
    this._opener = null;
    REGISTRY.delete(this.root);
  }

  /** Vuelve la vista al mes/año de una fecha y lo persiste en data-*. */
  _setView(date) {
    this.viewYear = date.getFullYear();
    this.viewMonth = date.getMonth();
    this.root.dataset.year = String(this.viewYear);
    this.root.dataset.month = String(this.viewMonth + 1);
  }

  /** Restaura el borrador a la última fecha confirmada y emite change. */
  _revert() {
    const previous = this.value ? new Date(this.value) : null;
    this.value = this.committed ? new Date(this.committed) : null;

    const previousIso = previous ? toISO(previous) : null;
    const nextIso = this.value ? toISO(this.value) : null;
    if (previousIso === nextIso) return;

    if (nextIso) {
      this.root.dataset.date = nextIso;
    } else {
      delete this.root.dataset.date;
    }

    if (this.value) {
      this._setView(this.value);
      this._render({ focusIso: nextIso });
    } else {
      this._render();
    }
    this._emit("date-picker:change", {
      previousDate: previous,
      previousIso,
      source: "cancel",
    });
  }

  _syncSelection() {
    const iso = this.value ? toISO(this.value) : null;
    for (const cell of this.grid.querySelectorAll("[data-date]")) {
      const selected = cell.dataset.date === iso;
      cell.classList.toggle("m3-date-picker__day--selected", selected);
      cell.setAttribute("aria-selected", selected ? "true" : "false");
    }
    if (this.selectedEl) {
      this.selectedEl.textContent = this.value
        ? this.longFormatter.format(this.value)
        : this.strings.noDate;
    }
    if (this.inputMode && this.inputEl) {
      this.inputEl.value = this.value
        ? formatDateInput(this.value, this.locale, this.dateOrder)
        : "";
    }
    if (this.confirmButton) this.confirmButton.disabled = !this.value;
  }

  _syncToggles() {
    const toggles = syncToggles(
      "data-date-picker-open",
      this.id,
      this.isOpen,
      this.root.ownerDocument,
    );
    if (this.isOpen && !this._opener) this._opener = toggles[0] || null;
  }

  _syncModalState() {
    if (!this.modal || !this.options || this.nativeDialog) return;
    if (this.isOpen) {
      this.modal.removeAttribute("inert");
      this.modal.removeAttribute("aria-hidden");
    } else {
      this.modal.setAttribute("inert", "");
      this.modal.setAttribute("aria-hidden", "true");
    }
  }

  _lockScroll() {
    if (!this.options.lockScroll || this._scrollLocked) return;
    lockScroll(this.root.ownerDocument);
    this._scrollLocked = true;
  }

  _unlockScroll() {
    if (!this._scrollLocked) return;
    unlockScroll(this.root.ownerDocument);
    this._scrollLocked = false;
  }

  /**
   * Render completo de cabecera, periodo, semana, mes y selección.
   * `focusIso` fija la celda de roving tabindex; `focus` mueve el foco real.
   */
  _render({ focusIso = null, focus = false } = {}) {
    this.root.dataset.year = String(this.viewYear);
    this.root.dataset.month = String(this.viewMonth + 1);

    if (this.periodEl) {
      this.periodEl.textContent = this.periodFormatter.format(
        new Date(this.viewYear, this.viewMonth, 1, 12),
      );
    }
    if (this.selectedEl) {
      this.selectedEl.textContent = this.value
        ? this.longFormatter.format(this.value)
        : this.strings.noDate;
    }

    this._syncSelectors();
    this._renderWeekdays();
    this._buildMonth();

    const targetIso =
      focusIso ||
      (this._rovingIso && this._isoInView(this._rovingIso)
        ? this._rovingIso
        : this._initialFocusIso());
    this._setRoving(targetIso);

    this._syncSelection();

    if (focus && targetIso) {
      this._focusCell(targetIso);
    }
  }

  /** Cabeceras de día columna a columna según el primer día del locale. */
  _renderWeekdays() {
    const row = this.grid.querySelector(
      "[data-date-picker-weekdays], [role='row']",
    );
    if (!row) return;
    row.setAttribute("role", "row");
    row.dataset.datePickerWeekdays = "";
    row.classList.add("m3-date-picker__weekdays");
    const start = addDays(MONDAY_BASE, this.weekStart - 1);
    let html = "";
    for (let index = 0; index < 7; index += 1) {
      const date = addDays(start, index);
      const long = escapeHtml(this.longWeekdayFormatter.format(date));
      const short = escapeHtml(this.shortWeekdayFormatter.format(date));
      html += `<span class="m3-date-picker__weekday" role="columnheader" aria-label="${long}"><abbr title="${long}">${short}</abbr></span>`;
    }
    row.innerHTML = html;
  }

  /**
   * Reconstruye la retícula del mes visible. V1 (alto dinámico): pinta solo
   * las semanas necesarias (4, 5 o 6) respetando el primer día del locale.
   */
  _buildMonth() {
    const weekdayRow = this.grid.querySelector(
      "[data-date-picker-weekdays], [role='row']",
    );
    for (const child of [...this.grid.children]) {
      if (child !== weekdayRow) child.remove();
    }
    const first = new Date(this.viewYear, this.viewMonth, 1, 12);
    const offset = (first.getDay() - this.weekStart + 7) % 7;
    const start = addDays(first, -offset);
    const weeks = Math.ceil(
      (offset + daysInMonth(this.viewYear, this.viewMonth)) / 7,
    );
    const todayIso = toISO(this.today);
    const valueIso = this.value ? toISO(this.value) : null;
    let html = "";
    for (let week = 0; week < weeks; week += 1) {
      html += '<div class="m3-date-picker__row" role="row">';
      for (let day = 0; day < 7; day += 1) {
        const date = addDays(start, week * 7 + day);
        const iso = toISO(date);
        const classes = ["m3-date-picker__day"];
        if (iso === todayIso) classes.push("m3-date-picker__day--today");
        if (iso === valueIso) classes.push("m3-date-picker__day--selected");
        if (date.getMonth() !== this.viewMonth) {
          classes.push("m3-date-picker__day--outside");
        }
        html += `<button class="${classes.join(" ")}" type="button" role="gridcell" data-date="${iso}" aria-label="${escapeHtml(this.fullFormatter.format(date))}" aria-selected="${iso === valueIso}"${iso === todayIso ? ' aria-current="date"' : ""} tabindex="-1">${this.numberFormatter.format(date.getDate())}</button>`;
      }
      html += "</div>";
    }
    this.grid.insertAdjacentHTML("beforeend", html);
  }

  _isoInView(iso) {
    const date = parseISO(iso);
    if (!date) return false;
    return (
      date.getFullYear() === this.viewYear &&
      date.getMonth() === this.viewMonth
    );
  }

  _initialFocusIso() {
    if (this.value && this._isoInView(toISO(this.value))) {
      return toISO(this.value);
    }
    if (this._isoInView(toISO(this.today))) {
      return toISO(this.today);
    }
    return toISO(new Date(this.viewYear, this.viewMonth, 1, 12));
  }

  _setRoving(iso) {
    if (!iso) return;
    const cells = this.grid.querySelectorAll("[data-date]");
    let target = null;
    for (const cell of cells) {
      const active = cell.dataset.date === iso;
      cell.tabIndex = active ? 0 : -1;
      if (active) target = cell;
    }
    if (target) this._rovingIso = iso;
  }

  _focusCell(iso) {
    const cell = this.grid.querySelector(`[data-date="${iso}"]`);
    if (!cell) return;
    this._setRoving(iso);
    focusWhenReady(this, cell);
  }

  _onGridClick(event) {
    const target = event.target;
    if (!(target instanceof Element)) return;
    const cell = target.closest("[data-date]");
    if (!cell || !this.grid.contains(cell)) return;

    const date = parseISO(cell.dataset.date);
    if (!date) return;
    this.select(date, { focus: true, source: "pointer" });
  }

  _onGridFocusIn(event) {
    const target = event.target;
    if (!(target instanceof Element)) return;
    const cell = target.closest("[data-date]");
    if (!cell) return;

    for (const item of this.grid.querySelectorAll("[data-date]")) {
      item.tabIndex = item === cell ? 0 : -1;
    }
    this._rovingIso = cell.dataset.date;
  }

  /**
   * Teclado de la rejilla: flechas por día/semana (invertidas en RTL),
   * Inicio/Fin a extremos de semana, Re/Av Pág por mes y Mayús+Año,
   * Enter/Espacio seleccionan; Enter además confirma y cierra en modal.
   */
  _onGridKeyDown(event) {
    if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
    const target = event.target;
    if (!(target instanceof Element)) return;
    const cell = target.closest("[data-date]");
    const date = cell ? parseISO(cell.dataset.date) : null;
    if (!date) return;
    const key = event.key;
    if (key === "Enter" || key === " ") {
      event.preventDefault();
      this.select(date, { focus: true, source: "keyboard" });
      if (key === "Enter" && this.isModal && this.isOpen) this.confirm();
      return;
    }
    const rtl = isRTL(this.grid);
    const offset = (date.getDay() - this.weekStart + 7) % 7;
    let next;
    if (key === "ArrowLeft") next = addDays(date, rtl ? 1 : -1);
    else if (key === "ArrowRight") next = addDays(date, rtl ? -1 : 1);
    else if (key === "ArrowUp") next = addDays(date, -7);
    else if (key === "ArrowDown") next = addDays(date, 7);
    else if (key === "Home") next = addDays(date, -offset);
    else if (key === "End") next = addDays(date, 6 - offset);
    else if (key === "PageUp" || key === "PageDown") {
      next = addMonths(date, (key === "PageUp" ? -1 : 1) * (event.shiftKey ? 12 : 1));
    } else return;
    event.preventDefault();
    this._focusDate(next);
  }

  _focusDate(date) {
    const iso = toISO(date);
    if (date.getFullYear() !== this.viewYear || date.getMonth() !== this.viewMonth) {
      this._setView(date);
      this._render({ focusIso: iso, focus: true });
    } else this._focusCell(iso);
  }

  _onPrevClick(event) {
    this._goToMonth(event.shiftKey ? -12 : -1);
  }

  _onNextClick(event) {
    this._goToMonth(event.shiftKey ? 12 : 1);
  }

  /**
   * Navega cuatro o doce meses y anima la entrada de filas solo si no hay
   * una ráfaga en curso (la clase se retira a los 420 ms).
   */
  _goToMonth(offset) {
    const next = addMonths(new Date(this.viewYear, this.viewMonth, 1, 12), offset);
    if (this._monthBurst) this.root.classList.remove(MONTH_CHANGE_CLASS);
    else {
      this.root.classList.add(MONTH_CHANGE_CLASS);
      this._monthBurst = true;
    }
    clearTimeout(this._monthTimer);
    this._monthTimer = setTimeout(() => {
      this.root.classList.remove(MONTH_CHANGE_CLASS);
      this._monthBurst = false;
    }, 420);
    this._setView(next);
    const month = { year: this.viewYear, month: this.viewMonth + 1 };
    if (this.viewMode !== "day") {
      this._render();
      this._renderMenu(this.viewMode);
      this._emit("date-picker:month", month);
      return;
    }
    const preferred =
      parseISO(this._rovingIso || "") ||
      this.value ||
      new Date(this.viewYear, this.viewMonth, 1, 12);
    const day = Math.min(preferred.getDate(), daysInMonth(this.viewYear, this.viewMonth));
    const target = new Date(this.viewYear, this.viewMonth, day, 12);
    this._render({ focusIso: toISO(target), focus: false });
    this._emit("date-picker:month", month);
  }

  /* --- Selectores de mes/año, listas y gestos ----------------------------- */

  /**
   * Convierte el periodo estático en dos menu buttons (mes/año) con sus
   * atajos y menú asociado; deja el periodo original como región viva oculta.
   */
  _enhanceSelectors() {
    const toolbar = this.root.querySelector(".m3-date-picker__toolbar");
    if (!toolbar) return;
    const button = (kind, key) =>
      `<button type="button" class="m3-date-picker__selector" data-date-picker-${kind} aria-haspopup="menu" aria-controls="${this.id}-menu" aria-keyshortcuts="${key}"><span class="m3-date-picker__selector-label"></span><span class="m3-icon m3-date-picker__caret" aria-hidden="true">arrow_drop_down</span></button>`;
    if (!this.monthButton || !this.yearButton) {
      const box = this.root.ownerDocument.createElement("div");
      box.className = "m3-date-picker__selectors";
      box.innerHTML = button("month", "Shift+M") + button("year", "Shift+Y");
      toolbar.insertBefore(box, this.periodEl || toolbar.firstChild);
      this._selectorBox = box;
      this.monthButton = box.querySelector("[data-date-picker-month]");
      this.yearButton = box.querySelector("[data-date-picker-year]");
    }
    this.periodEl?.classList.add("m3-date-picker__period--live-only");
    this._ensureMenu();
    this.prevButton?.setAttribute("aria-keyshortcuts", "Shift+PageUp");
    this.nextButton?.setAttribute("aria-keyshortcuts", "Shift+PageDown");
    this._syncSelectors();
  }

  /** Etiqueta, nombre accesible y estado expandido/deshabilitado de ambos. */
  _syncSelectors() {
    if (!this.monthButton || !this.yearButton) return;
    const month = this.monthFormatter.format(
      new Date(this.viewYear, this.viewMonth, 1, 12),
    );
    const year = this.numberFormatter.format(this.viewYear);
    for (const [button, text, name] of [
      [this.monthButton, month, this.strings.month],
      [this.yearButton, year, this.strings.year],
    ]) {
      button.firstElementChild.textContent = text;
      button.setAttribute("aria-label", `${name}: ${text}`);
    }
    const monthOpen = this.viewMode === "month";
    const yearOpen = this.viewMode === "year";
    this.monthButton.setAttribute("aria-expanded", String(monthOpen));
    this.yearButton.setAttribute("aria-expanded", String(yearOpen));
    this.monthButton.disabled = yearOpen;
    this.yearButton.disabled = monthOpen;
  }

  /** Menú reemplazable dentro de la tarjeta; se crea una vez y se reutiliza. */
  _ensureMenu() {
    if (this.menuEl) return this.menuEl;
    const menu = this.root.ownerDocument.createElement("div");
    menu.className = "m3-date-picker__menu";
    menu.id = `${this.id}-menu`;
    menu.setAttribute("role", "menu");
    menu.hidden = true;
    const footer = this.root.querySelector(".m3-date-picker__footer");
    if (footer) this.root.insertBefore(menu, footer);
    else this.root.append(menu);
    this.menuEl = menu;
    return menu;
  }

  /**
   * Cambia la vista del cuerpo entre calendario, lista de meses y lista/rejilla
   * de años. El menú abierto deshabilita el selector contrario en la cabecera.
   */
  _setViewMode(mode, { focus = true } = {}) {
    if (!["day", "month", "year"].includes(mode) || this.inputMode) return;
    if (mode !== "day") this._ensureMenu();
    this.viewMode = mode;
    this.root.querySelector(".m3-date-picker__calendar").hidden = mode !== "day";
    if (this.menuEl) this.menuEl.hidden = mode === "day";
    if (mode === "day") {
      this._syncSelectors();
      if (focus) this._focusCell(this._rovingIso || this._initialFocusIso());
      return;
    }
    this._menuOpener = mode === "month" ? this.monthButton : this.yearButton;
    this._renderMenu(mode);
    this._syncSelectors();
    if (focus) {
      const target =
        this.menuEl.querySelector('.m3-date-picker__menu-item[tabindex="0"]') ||
        this.menuEl.querySelector(".m3-date-picker__menu-item");
      target?.focus({ preventScroll: true });
    }
  }

  _closeMenu({ focus = true } = {}) {
    const opener = this._menuOpener;
    this._menuOpener = null;
    this._setViewMode("day", { focus: false });
    if (focus && opener && !opener.disabled) {
      opener.focus({ preventScroll: true });
    }
  }

  /**
   * Pinta meses o años. En modal los años usan rejilla 3×5 de píldoras; en
   * docked, lista vertical. Desplaza el elemento activo a la vista.
   */
  _renderMenu(mode) {
    const menu = this._ensureMenu();
    const month = mode === "month";
    menu.hidden = false;
    menu.classList.toggle("m3-date-picker__menu--years", !month && this.isModal);
    menu.setAttribute("aria-label", month ? this.strings.month : this.strings.year);
    const items = [];
    const start = month ? 0 : Math.min(1900, this.viewYear - 100);
    const end = month ? 11 : Math.max(2100, this.viewYear + 100);
    const selected = month ? this.viewMonth : this.viewYear;
    for (let value = start; value <= end; value += 1) {
      const label = month
        ? this.monthFormatter.format(new Date(this.viewYear, value, 1, 12))
        : this.numberFormatter.format(value);
      items.push(this._menuItem(mode, String(value), label, value === selected));
    }
    menu.replaceChildren(...items);
    const active =
      items.find((item) => item.getAttribute("aria-checked") === "true") || items[0];
    for (const item of items) item.tabIndex = item === active ? 0 : -1;
    if (active && menu.scrollHeight > menu.clientHeight) {
      menu.scrollTop = Math.max(0, active.offsetTop - menu.clientHeight / 2 + active.offsetHeight / 2);
    }
  }

  /**
   * Opción `menuitemradio`; el check solo aparece en lista (en la rejilla de
   * años del modal la selección se marca con la píldora rellena).
   */
  _menuItem(kind, value, label, selected) {
    const item = this.root.ownerDocument.createElement("button");
    item.type = "button";
    item.className = "m3-date-picker__menu-item";
    item.setAttribute("role", "menuitemradio");
    item.setAttribute("aria-checked", selected ? "true" : "false");
    item.dataset.datePickerMenuKind = kind;
    item.dataset.datePickerMenuValue = value;
    item.innerHTML = `<span class="m3-date-picker__menu-label"></span>${
      selected && !(kind === "year" && this.isModal)
        ? '<span class="m3-icon m3-date-picker__check" aria-hidden="true">check</span>'
        : ""
    }`;
    item.firstChild.textContent = label;
    return item;
  }

  /** Aplica la opción elegida, vuelve al calendario y conserva el día. */
  _selectMenuValue(kind, value) {
    const numeric = Number(value);
    if (kind === "month") {
      this._setView(new Date(this.viewYear, Math.min(11, Math.max(0, numeric)), 1, 12));
    } else this._setView(new Date(numeric, this.viewMonth, 1, 12));
    const preferred = parseISO(this._rovingIso || "") || this.value;
    const day = preferred
      ? Math.min(preferred.getDate(), daysInMonth(this.viewYear, this.viewMonth))
      : 1;
    this._render({
      focusIso: toISO(new Date(this.viewYear, this.viewMonth, day, 12)),
      focus: false,
    });
    this._setViewMode("day");
    this._emit("date-picker:month", { year: this.viewYear, month: this.viewMonth + 1 });
  }

  /**
   * Navegación de menú: flechas (↓/↑ saltan 3 en la rejilla de años), Inicio/
   * Fin, Escape cierra y devuelve foco, Tab cierra sin robar foco.
   */
  _onMenuKeyDown(event, target) {
    const menu = this.menuEl;
    if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      this._closeMenu();
      return;
    }
    if (event.key === "Tab") {
      this._closeMenu({ focus: false });
      /* El Tab nativo siga el orden DOM del menú ya cerrado; sin esto la
         trampa global del modal lo intercepta en la fase de burbujeo. */
      event.stopPropagation();
      return;
    }
    const items = [...menu.querySelectorAll(".m3-date-picker__menu-item")];
    const index = items.indexOf(target.closest(".m3-date-picker__menu-item"));
    const grid = menu.classList.contains("m3-date-picker__menu--years");
    const last = items.length - 1;
    const delta = {
      ArrowLeft: -1,
      ArrowRight: 1,
      ArrowUp: grid ? -3 : -1,
      ArrowDown: grid ? 3 : 1,
      Home: -Infinity,
      End: Infinity,
    }[event.key];
    if (index < 0 || delta === undefined) return;
    event.preventDefault();
    const raw = index + delta;
    const next = items[Math.min(last, Math.max(0, raw))];
    for (const item of items) item.tabIndex = item === next ? 0 : -1;
    next.focus({ preventScroll: true });
    next.scrollIntoView?.({ block: "nearest" });
  }

  /* --- Modal date input --------------------------------------------------- */

  /**
   * Prepara la entrada manual: placeholder/hint/etiqueta según locale y
   * atributos de accesibilidad (inputmode numérico, sin autocompletar).
   */
  _initInput() {
    if (this.editButton) {
      const label = this.inputMode ? this.strings.calendar : this.strings.edit;
      this.editButton.setAttribute("aria-label", label);
      this.editButton.title = label;
    }
    if (!this.inputView || !this.inputEl) return;
    const pattern = dateInputPattern(this.locale, this.dateOrder);
    this.inputEl.placeholder = this.root.dataset.datePickerPlaceholder || pattern;
    if (!this.inputEl.id) this.inputEl.id = `${this.id}-input`;
    this.inputEl.setAttribute("inputmode", "numeric");
    this.inputEl.setAttribute("autocomplete", "off");
    const hint = this.root.querySelector("[data-date-picker-input-hint]");
    if (hint) hint.textContent = `${this.strings.format}: ${pattern}`;
    const label = this.root.querySelector("[data-date-picker-input-label]");
    if (label) label.textContent = this.strings.date;
  }

  /**
   * Alterna entre calendario y entrada de fecha; intercambia icono y etiqueta
   * del botón de edición y mantiene toolbar/calendario ocultos al entrar.
   */
  _setInputMode(enabled, { focus = true } = {}) {
    if (!this.inputView || !this.inputEl || this.inputMode === enabled) return;
    if (enabled && this.viewMode !== "day") {
      this._setViewMode("day", { focus: false });
    }
    this.inputMode = enabled;
    const toolbar = this.root.querySelector(".m3-date-picker__toolbar");
    const calendar = this.root.querySelector(".m3-date-picker__calendar");
    if (toolbar) toolbar.hidden = enabled;
    if (calendar) calendar.hidden = enabled || this.viewMode !== "day";
    if (this.menuEl) this.menuEl.hidden = true;
    this.inputView.hidden = !enabled;
    if (this.editButton) {
      const icon = this.editButton.querySelector(".m3-icon");
      if (icon) icon.textContent = enabled ? "calendar_month" : "edit";
      const label = enabled ? this.strings.calendar : this.strings.edit;
      this.editButton.setAttribute("aria-label", label);
      this.editButton.title = label;
    }
    if (enabled) {
      this.inputEl.value = this.value
        ? formatDateInput(this.value, this.locale, this.dateOrder)
        : "";
      this._setInputError(null);
      if (focus) this.inputEl.focus({ preventScroll: true });
    } else {
      this._setInputError(null);
      if (focus) this._focusCell(this._rovingIso || this._initialFocusIso());
    }
  }

  /** Muestra/limpia error y `aria-invalid` del campo de fecha. */
  _setInputError(message) {
    this.inputError?.replaceChildren(message || "");
    this.inputEl?.classList.toggle(
      "m3-date-picker__input--invalid",
      Boolean(message),
    );
    if (message) this.inputEl?.setAttribute("aria-invalid", "true");
    else this.inputEl?.removeAttribute("aria-invalid");
  }

  /**
   * Normaliza lo tecleado en Enter/blur: acepta separadores flexibles,
   * formatea el campo y selecciona la fecha; si no es válida, muestra error.
   */
  _commitInput() {
    if (!this.inputEl) return true;
    const parsed = parseDateInput(
      this.inputEl.value.trim(),
      this.locale,
      this.dateOrder,
    );
    if (!parsed) {
      this._setInputError(
        `${this.strings.invalid} ${dateInputPattern(this.locale, this.dateOrder)}.`,
      );
      return false;
    }
    this._setInputError(null);
    this.inputEl.value = formatDateInput(parsed, this.locale, this.dateOrder);
    if (!this.value || toISO(this.value) !== toISO(parsed)) {
      this.select(parsed, { focus: false, source: "input" });
    }
    return true;
  }

  /** Limpia el error en cuanto lo escrito vuelve a ser una fecha válida. */
  _onRootInput(event) {
    if (this._destroyed || event.target !== this.inputEl) return;
    if (this.inputEl.getAttribute("aria-invalid") !== "true") return;
    if (parseDateInput(this.inputEl.value.trim(), this.locale, this.dateOrder)) {
      this._setInputError(null);
    }
  }

  _onRootFocusOut(event) {
    if (this._destroyed || event.target !== this.inputEl) return;
    this._commitInput();
  }

  /**
   * Atajos globales del componente: Shift+M/Y abren/cierran listas; Escape
   * cierra el menú antes que el diálogo; Enter en el campo confirma.
   */
  _onRootKeyDown(event) {
    if (this._destroyed) return;
    const target = event.target instanceof Element ? event.target : null;
    if (target === this.inputEl) {
      if (event.key === "Enter") {
        event.preventDefault();
        this._commitInput();
      }
      return;
    }
    if (target?.closest(".m3-date-picker__menu")) {
      this._onMenuKeyDown(event, target);
      return;
    }
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const key = event.key.toLowerCase();
    if (event.shiftKey && !this.inputMode && (key === "m" || key === "y")) {
      event.preventDefault();
      const mode = key === "m" ? "month" : "year";
      this.viewMode === mode ? this._closeMenu() : this._setViewMode(mode);
      return;
    }
    if (event.key === "Escape" && this.viewMode !== "day") {
      event.preventDefault();
      event.stopPropagation();
      this._closeMenu();
    }
  }

  /** Programa el refresco de “hoy” en la próxima medianoche local. */
  _scheduleTodayRefresh() {
    clearTimeout(this._todayTimer);
    this._todayTimer = setTimeout(() => {
      this._refreshToday();
      this._scheduleTodayRefresh();
    }, msUntilNextDay(new Date()));
  }

  /**
   * Si cambió el día local, actualiza `today` y repinta conservando foco;
   * en modal cerrado solo actualiza el estado para la próxima apertura.
   */
  _refreshToday() {
    const next = atNoon(new Date());
    if (toISO(next) === toISO(this.today)) return;
    this.today = next;
    if (this.isModal && !this.isOpen) return;
    const active = this.root.ownerDocument.activeElement;
    const focusInside =
      active instanceof HTMLElement && this.root.contains(active);
    const focusIso =
      active instanceof Element
        ? active.closest("[data-date]")?.dataset.date || null
        : null;
    this._render({
      focusIso: focusIso || this._rovingIso,
      focus: focusInside,
    });
  }

  /** Disparado por timer, visibilitychange, focus de ventana y focusin. */
  _onTodayChange() {
    if (!this._destroyed) this._refreshToday();
  }

  _onScrimClick() {
    if (this.isOpen) this.cancel();
  }

  _onDialogCancel(event) {
    event.preventDefault();
    if (this.isModal && this.isOpen) this.cancel();
  }

  _onDialogClose() {
    if (this._destroyed || !this.isModal || !this.isOpen) return;
    this.isOpen = false;
    popLayer(this.modal);
    this.modal.classList.remove(OPEN_CLASS);
    this._syncToggles();
    this._unlockScroll();
    this._finishClose(this.options.returnFocus);
  }

  _onModalClick(event) {
    if (!this.isOpen) return;
    if (event.target === this.modal || event.target === this.scrim) {
      this.cancel();
    }
  }

  /**
   * Delegación en document: disparadores del modal, selectores, opciones de
   * menú, editar/cerrar, cancelar y confirmar. Un click fuera cierra la lista.
   */
  _onDocumentClick(event) {
    if (this._destroyed) return;
    const target = event.target;
    if (!(target instanceof Element)) return;

    const toggle = target.closest("[data-date-picker-open]");
    if (toggle && toggle.getAttribute("data-date-picker-open") === this.id) {
      this.open(toggle);
      return;
    }

    if (this.viewMode !== "day" && !this.root.contains(target)) {
      this._closeMenu({ focus: false });
      return;
    }

    if (!this.root.contains(target)) return;

    if (target.closest("[data-date-picker-month]")) {
      this.viewMode === "month" ? this._closeMenu() : this._setViewMode("month");
      return;
    }
    if (target.closest("[data-date-picker-year]")) {
      this.viewMode === "year" ? this._closeMenu() : this._setViewMode("year");
      return;
    }
    const menuItem = target.closest("[data-date-picker-menu-value]");
    if (menuItem) {
      this._selectMenuValue(
        menuItem.dataset.datePickerMenuKind,
        menuItem.dataset.datePickerMenuValue,
      );
      return;
    }
    if (target.closest("[data-date-picker-edit]")) {
      this._setInputMode(!this.inputMode);
      return;
    }
    if (target.closest("[data-date-picker-close]")) {
      this.cancel();
      return;
    }
    if (target.closest("[data-date-picker-cancel]")) {
      this.cancel();
      return;
    }
    if (target.closest("[data-date-picker-confirm]")) {
      this.confirm();
    }
  }

  _onDocumentKeyDown(event) {
    if (
      this._destroyed ||
      !this.isModal ||
      !this.isOpen ||
      event.defaultPrevented ||
      !isTopLayer(this.modal)
    ) {
      return;
    }

    if (event.key === "Escape") {
      if (this.viewMode !== "day") {
        this._closeMenu({ focus: true });
      } else {
        this.cancel();
      }
      event.preventDefault();
      return;
    }

    if (event.key === "Tab") {
      trapTab(this.root, event, { scrollIntoView: true });
    }
  }

  /** Emite un CustomEvent burbujeante en el root con fecha e ISO actuales. */
  _emit(name, detail = {}) {
    this.root.dispatchEvent(
      new CustomEvent(name, {
        bubbles: true,
        detail: {
          picker: this,
          date: this.value ? new Date(this.value) : null,
          iso: this.value ? toISO(this.value) : null,
          ...detail,
        },
      }),
    );
  }
}

function formatterNumber(locale) {
  try {
    return new Intl.NumberFormat(locale, { useGrouping: false });
  } catch {
    return new Intl.NumberFormat("es", { useGrouping: false });
  }
}

/** Inicializa (o devuelve) el picker de un root; `null` si no hay root. */
export function initDatePicker(root, options) {
  if (!root) return null;
  const existing = REGISTRY.get(root);
  if (existing) return existing;

  const picker = new DatePicker(root, options);
  REGISTRY.set(root, picker);
  return picker;
}

/** Inicializa todos los `[data-date-picker]` del ámbito. */
export function initDatePickers(scope = document) {
  const roots = [];
  if (scope instanceof Element && scope.hasAttribute("data-date-picker")) {
    roots.push(scope);
  }
  roots.push(...scope.querySelectorAll("[data-date-picker]"));

  return roots
    .map((root) => {
      try {
        return initDatePicker(root);
      } catch (error) {

        console.error("[date-picker]", error);
        return null;
      }
    })
    .filter(Boolean);
}

if (typeof document !== "undefined" && !globalThis.__M3_MANUAL_INIT__) {
  const boot = () => initDatePickers();
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot, { once: true });
  } else {
    boot();
  }
}
