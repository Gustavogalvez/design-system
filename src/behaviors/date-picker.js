/**
 * Date picker — comportamiento para el calendario de Material 3 Expressive.
 *
 * El CSS dibuja la tarjeta y el calendario; este módulo resuelve lo que el
 * HTML nativo no da hecho:
 *
 * - Genera las seis filas de días del mes visible (42 celdas, con los días de
 *   los meses vecinos atenuados) y los nombres de los días de la semana según
 *   el idioma del contenedor.
 * - Roving tabindex dentro de `role="grid"`, flechas por día y por semana,
 *   `Home`/`End` a los extremos de la semana y `PageUp`/`PageDown` para mes
 *   (`Shift` para año).
 * - `Enter`/`Espacio` seleccionan; `aria-selected` y la fecha de la cabecera se
 *   actualizan; emite `date-picker:change`.
 * - En la variante modal: abre y cierra, `Esc`, clic en el scrim, foco inicial
 *   en el día elegido o en hoy, foco atrapado y devolución al disparador.
 *
 * Contrato de markup (ver docs/date-picker.md):
 *
 *   <div class="m3-date-picker" data-date-picker
 *        data-year="2026" data-month="12" data-date="2026-12-17">
 *     <div class="m3-date-picker__header">
 *       <p class="m3-date-picker__label" data-date-picker-label>…</p>
 *       <p class="m3-date-picker__selected" data-date-picker-selected>…</p>
 *     </div>
 *     <div class="m3-date-picker__toolbar">
 *       <button type="button" data-date-picker-prev aria-label="Mes anterior">…</button>
 *       <p class="m3-date-picker__period" data-date-picker-period>diciembre de 2026</p>
 *       <button type="button" data-date-picker-next aria-label="Mes siguiente">…</button>
 *     </div>
 *     <div class="m3-date-picker__calendar">
 *       <div class="m3-date-picker__grid" role="grid" data-date-picker-grid>
 *         <div class="m3-date-picker__weekdays" role="row"
 *              data-date-picker-weekdays>…</div>
 *         <div class="m3-date-picker__row" role="row">
 *           <button type="button" role="gridcell" data-date="2026-11-30"
 *                   aria-label="lunes, 30 de noviembre de 2026">30</button>
 *           …
 *         </div>
 *         …
 *       </div>
 *     </div>
 *     <div class="m3-date-picker__footer">
 *       <button type="button" data-date-picker-cancel>Cancelar</button>
 *       <button type="button" data-date-picker-confirm>Aceptar</button>
 *     </div>
 *   </div>
 *
 * Modal (nativo; un `<div>` con los mismos atributos sigue funcionando como
 * fallback con inert/aria-hidden):
 *
 *   <dialog class="m3-date-picker-modal" id="cita" data-date-picker-modal
 *           aria-labelledby="cita-label">
 *     <div class="m3-date-picker-modal__scrim" data-date-picker-scrim aria-hidden="true"></div>
 *     <div class="m3-date-picker m3-date-picker--modal"
 *          data-date-picker data-year="…" data-month="…">…</div>
 *   </dialog>
 *
 *   <button type="button" data-date-picker-open="cita">Elegir fecha</button>
 *
 * Sin dependencias, ESM. El CSS no importa este archivo.
 */

import {
  cancelFocusFrame,
  closeOthers,
  focusWhenReady,
  lockScroll,
  trapTab,
  unlockScroll,
} from "./_shared.js";

/* Map (no WeakMap): abrir un modal cierra los demás y eso exige recorrer las
   instancias vivas. destroy() las elimina, así que no se acumulan. */
const REGISTRY = new Map();
const OPEN_CLASS = "m3-date-picker-modal--open";
/* Marca la navegación de mes: la animación de las filas cuelga de esta clase,
 * no del montaje de nodos, para que abrir el modal o pintar la primera rejilla
 * no dispare decenas de animaciones ni reinicie el fundido con clics rápidos. */
const MONTH_CHANGE_CLASS = "m3-date-picker--month-change";

const MONDAY_BASE = new Date(2024, 0, 1, 12); // 1 de enero de 2024, lunes.

let instanceCount = 0;

function pad2(value) {
  return String(value).padStart(2, "0");
}

/** Fecha local a medianoche del mediodía: evita saltos de DST. */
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
    Math.min(date.getDate(), daysInMonth(target.getFullYear(), target.getMonth())),
  );
  return atNoon(target);
}

function isRTL(element) {
  return getComputedStyle(element).direction === "rtl";
}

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

export class DatePicker {
  /**
   * @param {HTMLElement} root Tarjeta `[data-date-picker]`.
   * @param {object} [options]
   * @param {boolean} [options.returnFocus=true] Devuelve el foco al disparador.
   * @param {boolean} [options.lockScroll=true] Bloquea el scroll en modal.
   * @param {boolean} [options.closeOnSelect=false] Cierra al elegir un día.
   * @param {string | null} [options.initialFocus=null] Selector del foco
   *   inicial dentro del diálogo.
   */
  constructor(root, options = {}) {
    if (!(root instanceof HTMLElement)) {
      throw new TypeError("DatePicker necesita un elemento raíz.");
    }

    /* Reinstanciar el mismo calendario devuelve el existente: si no, cada
       clic dispararía dos veces por listeners duplicados. */
    const previous = REGISTRY.get(root);
    if (previous) return previous;

    this.grid =
      root.querySelector("[data-date-picker-grid]") ||
      root.querySelector('[role="grid"]');
    if (!this.grid) {
      throw new Error(
        "DatePicker: falta la rejilla [data-date-picker-grid] dentro del root.",
      );
    }

    this.root = root;
    this.modal =
      root.closest("[data-date-picker-modal]") ||
      (root.matches("[data-date-picker-modal]") ? root : null);
    this.isModal = Boolean(this.modal);
    this.nativeDialog = Boolean(
      this.modal &&
        typeof HTMLDialogElement !== "undefined" &&
        this.modal instanceof HTMLDialogElement,
    );
    this.scrim = this.modal
      ? this.modal.querySelector("[data-date-picker-scrim]")
      : null;

    this.periodEl =
      root.querySelector("[data-date-picker-period]") ||
      root.querySelector(".m3-date-picker__period");
    this.selectedEl =
      root.querySelector("[data-date-picker-selected]") ||
      root.querySelector(".m3-date-picker__selected");
    this.labelEl =
      root.querySelector("[data-date-picker-label]") ||
      root.querySelector(".m3-date-picker__label");
    this.prevButton = root.querySelector("[data-date-picker-prev]");
    this.nextButton = root.querySelector("[data-date-picker-next]");
    this.cancelButton = root.querySelector("[data-date-picker-cancel]");
    this.confirmButton = root.querySelector("[data-date-picker-confirm]");

    if (!root.id) {
      instanceCount += 1;
      root.id = `m3-date-picker-${instanceCount}`;
    }
    this.id = root.id;

    /* Nombres accesibles. El diálogo se nombra con la etiqueta de la cabecera
       y se describe con la fecha elegida; el grupo docked, igual. */
    if (this.labelEl && !this.labelEl.id) {
      this.labelEl.id = `${this.id}-label`;
    }
    if (this.selectedEl && !this.selectedEl.id) {
      this.selectedEl.id = `${this.id}-selected`;
    }
    if (this.periodEl && !this.periodEl.id) {
      this.periodEl.id = `${this.id}-period`;
    }

    if (this.isModal && this.nativeDialog) {
      if (!this.modal.hasAttribute("aria-labelledby") && this.labelEl) {
        this.modal.setAttribute("aria-labelledby", this.labelEl.id);
      }
      if (!this.modal.hasAttribute("aria-describedby") && this.selectedEl) {
        this.modal.setAttribute("aria-describedby", this.selectedEl.id);
      }
    } else if (this.isModal) {
      root.setAttribute("role", "dialog");
      root.setAttribute("aria-modal", "true");
      if (!root.hasAttribute("tabindex")) root.setAttribute("tabindex", "-1");
      if (!root.hasAttribute("aria-labelledby") && this.labelEl) {
        root.setAttribute("aria-labelledby", this.labelEl.id);
      }
      if (!root.hasAttribute("aria-describedby") && this.selectedEl) {
        root.setAttribute("aria-describedby", this.selectedEl.id);
      }
    } else {
      if (!root.hasAttribute("role")) root.setAttribute("role", "group");
      if (!root.hasAttribute("aria-labelledby") && this.labelEl) {
        root.setAttribute("aria-labelledby", this.labelEl.id);
      }
      if (!root.hasAttribute("aria-describedby") && this.selectedEl) {
        root.setAttribute("aria-describedby", this.selectedEl.id);
      }
    }

    if (!this.grid.hasAttribute("role")) {
      this.grid.setAttribute("role", "grid");
    }
    if (!this.grid.hasAttribute("aria-labelledby") && this.periodEl) {
      this.grid.setAttribute("aria-labelledby", this.periodEl.id);
    }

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
    /* La retícula es gregoriana siempre; se fija el calendario para que un
       locale como `ar-SA` (hijri por defecto) no etiquete los días con otro
       calendario. */
    const calendar = { calendar: "gregory" };
    this.fullFormatter = formatter(this.locale, {
      ...calendar,
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
    });
    this.longFormatter = formatter(this.locale, {
      ...calendar,
      day: "numeric",
      month: "long",
      year: "numeric",
    });
    this.periodFormatter = formatter(this.locale, {
      ...calendar,
      month: "long",
      year: "numeric",
    });
    this.shortWeekdayFormatter = formatter(this.locale, {
      ...calendar,
      weekday: "short",
    });
    this.longWeekdayFormatter = formatter(this.locale, {
      ...calendar,
      weekday: "long",
    });
    this.numberFormatter = formatterNumber(this.locale);

    this.today = atNoon(new Date());

    const initialIso =
      root.dataset.date ||
      root.querySelector('[aria-selected="true"][data-date]')?.dataset.date ||
      root.querySelector('[data-date="' + toISO(this.today) + '"]')?.dataset
        .date ||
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

    /* Referencias estables: destroy() retira exactamente estos listeners. */
    this._onGridClick = this._onGridClick.bind(this);
    this._onGridFocusIn = this._onGridFocusIn.bind(this);
    this._onGridKeyDown = this._onGridKeyDown.bind(this);
    this._onDocumentClick = this._onDocumentClick.bind(this);
    this._onDocumentKeyDown = this._onDocumentKeyDown.bind(this);
    this._onPrevClick = this._onPrevClick.bind(this);
    this._onNextClick = this._onNextClick.bind(this);
    this._onScrimClick = this._onScrimClick.bind(this);
    this._onModalClick = this._onModalClick.bind(this);
    this._onDialogCancel = this._onDialogCancel.bind(this);
    this._onDialogClose = this._onDialogClose.bind(this);

    this.grid.addEventListener("click", this._onGridClick);
    this.grid.addEventListener("focusin", this._onGridFocusIn);
    this.grid.addEventListener("keydown", this._onGridKeyDown);
    document.addEventListener("click", this._onDocumentClick);
    document.addEventListener("keydown", this._onDocumentKeyDown);
    this.prevButton?.addEventListener("click", this._onPrevClick);
    this.nextButton?.addEventListener("click", this._onNextClick);
    this.scrim?.addEventListener("click", this._onScrimClick);
    this.modal?.addEventListener("click", this._onModalClick);
    if (this.nativeDialog) {
      this.modal.addEventListener("cancel", this._onDialogCancel);
      this.modal.addEventListener("close", this._onDialogClose);
    }

    this._render();
    this._syncToggles();

    if (this.isModal) {
      this._syncModalState();
      if (this.isOpen) {
        this._committedSnapshot();
        this._lockScroll();
        this._focusCell(this._initialFocusIso());
      }
    }

    REGISTRY.set(root, this);
  }

  /* --- API pública ------------------------------------------------------- */

  /**
   * Abre la variante modal. En docked no hace nada: siempre está visible.
   * @param {HTMLElement | null} [opener] Elemento que recupera el foco.
   */
  open(opener = document.activeElement) {
    if (!this.isModal || this._destroyed || this.isOpen) return this;

    /* Solo un date picker modal abierto a la vez. */
    closeOthers(REGISTRY, this, (other) => other.isModal && other.isOpen);

    this._opener = opener instanceof HTMLElement ? opener : null;
    this.isOpen = true;

    /* La vista arranca en el mes del valor elegido (o en el de hoy). */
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
   * Cierra la variante modal.
   * @param {{ restoreFocus?: boolean, revert?: boolean }} [options]
   */
  close({ restoreFocus = this.options.returnFocus, revert = false } = {}) {
    if (!this.isModal || this._destroyed || !this.isOpen) return this;

    if (revert) this._revert();

    this.isOpen = false;
    this.modal.classList.remove(OPEN_CLASS);
    if (this.nativeDialog && this.modal.open) {
      this.modal.close();
    }
    this._syncToggles();
    this._unlockScroll();

    const opener = this._opener;
    this._opener = null;

    /* Primero el foco, después inert: al revés se expulsaría solo. */
    if (restoreFocus && opener?.isConnected) {
      opener.focus({ preventScroll: true });
    } else if (this.root.contains(document.activeElement)) {
      document.activeElement.blur();
    }

    this._syncModalState();
    this._emit("date-picker:close");
    return this;
  }

  toggle(opener = document.activeElement) {
    return this.isOpen ? this.close() : this.open(opener);
  }

  /**
   * Confirma la fecha visible: la fija como valor confirmado, emite
   * `date-picker:confirm` y, en modal, cierra.
   */
  confirm() {
    if (this._destroyed || !this.value) return this;

    this.committed = new Date(this.value);
    this._syncConfirm();
    this._emit("date-picker:confirm");

    if (this.isModal && this.isOpen) {
      this.close({ revert: false });
    }
    return this;
  }

  /**
   * Descarta los cambios sin confirmar y vuelve a la última fecha confirmada.
   * En modal además cierra.
   */
  cancel({ restoreFocus = this.options.returnFocus } = {}) {
    if (this._destroyed) return this;

    this._revert();

    if (this.isModal && this.isOpen) {
      this.close({ restoreFocus, revert: false });
    }
    return this;
  }

  /**
   * Selecciona una fecha (no confirma).
   * @param {Date | string} date Fecha u ISO `YYYY-MM-DD`.
   * @param {{ focus?: boolean, emit?: boolean, source?: string }} [options]
   */
  select(date, { focus = false, emit = true, source = "api" } = {}) {
    if (this._destroyed) return this;

    const next = typeof date === "string" ? parseISO(date) : atNoon(date);
    if (!next || Number.isNaN(next.getTime())) return this;

    const previous = this.value ? new Date(this.value) : null;
    const nextIso = toISO(next);
    if (previous && toISO(previous) === nextIso) {
      if (focus) this._focusCell(nextIso);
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

  /** @returns {Date | null} Fecha seleccionada (borrador). */
  get selectedDate() {
    return this.value ? new Date(this.value) : null;
  }

  /** @returns {Date | null} Fecha confirmada con Aceptar. */
  get confirmedDate() {
    return this.committed ? new Date(this.committed) : null;
  }

  destroy() {
    if (this._destroyed) return;
    this._destroyed = true;
    clearTimeout(this._monthTimer);
    this._monthBurst = false;
    /* Si se destruye a mitad de ráfaga, la clase se quedaría puesta y el
     * siguiente montaje pintaría el primer render a opacidad 0. */
    this.root.classList.remove(MONTH_CHANGE_CLASS);

    const opener = this._opener;
    const wasOpen = this.isOpen;

    this.grid.removeEventListener("click", this._onGridClick);
    this.grid.removeEventListener("focusin", this._onGridFocusIn);
    this.grid.removeEventListener("keydown", this._onGridKeyDown);
    document.removeEventListener("click", this._onDocumentClick);
    document.removeEventListener("keydown", this._onDocumentKeyDown);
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
    this._unlockScroll();

    this.modal?.classList.remove(OPEN_CLASS);
    this.modal?.removeAttribute("inert");
    this.modal?.removeAttribute("aria-hidden");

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

  /* --- Estado ------------------------------------------------------------ */

  _setView(date) {
    this.viewYear = date.getFullYear();
    this.viewMonth = date.getMonth();
    this.root.dataset.year = String(this.viewYear);
    this.root.dataset.month = String(this.viewMonth + 1);
  }

  _committedSnapshot() {
    this.committed = this.value ? new Date(this.value) : null;
  }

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
        : "Sin fecha";
    }
    this._syncConfirm();
  }

  _syncConfirm() {
    if (this.confirmButton) {
      this.confirmButton.disabled = !this.value;
    }
  }

  _syncToggles() {
    for (const toggle of document.querySelectorAll("[data-date-picker-open]")) {
      if (toggle.getAttribute("data-date-picker-open") !== this.id) continue;
      toggle.setAttribute("aria-controls", this.id);
      toggle.setAttribute("aria-haspopup", "dialog");
      toggle.setAttribute("aria-expanded", String(this.isOpen));
      if (this.isOpen && !this._opener && toggle instanceof HTMLElement) {
        this._opener = toggle;
      }
    }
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

  /* --- Render ------------------------------------------------------------ */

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
        : "Sin fecha";
    }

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

  _renderWeekdays() {
    const row =
      this.grid.querySelector("[data-date-picker-weekdays]") ||
      this.grid.querySelector('[role="row"]');
    if (!row) return;

    row.setAttribute("role", "row");
    row.dataset.datePickerWeekdays = "";
    row.classList.add("m3-date-picker__weekdays");
    const cells = [];
    for (let index = 0; index < 7; index += 1) {
      const date = addDays(MONDAY_BASE, index);
      const cell = document.createElement("span");
      cell.className = "m3-date-picker__weekday";
      cell.setAttribute("role", "columnheader");

      const long = this.longWeekdayFormatter.format(date);
      /* `abbr` no admite `aria-label` (ARIA lo prohíbe en ese rol); el
         nombre largo va en la celda, que ya es `columnheader`. */
      cell.setAttribute("aria-label", long);
      const abbr = document.createElement("abbr");
      abbr.textContent = this.shortWeekdayFormatter.format(date);
      abbr.title = long;
      cell.append(abbr);
      cells.push(cell);
    }
    row.replaceChildren(...cells);
  }

  _buildMonth() {
    const weekdayRow =
      this.grid.querySelector("[data-date-picker-weekdays]") ||
      this.grid.querySelector('[role="row"]');

    for (const child of [...this.grid.children]) {
      if (child !== weekdayRow) child.remove();
    }

    const first = new Date(this.viewYear, this.viewMonth, 1, 12);
    /* Semana que empieza en lunes: `getDay()` devuelve 0 para domingo. */
    const offset = (first.getDay() + 6) % 7;
    const start = addDays(first, -offset);

    const todayIso = toISO(this.today);
    const valueIso = this.value ? toISO(this.value) : null;
    const fragment = document.createDocumentFragment();

    for (let week = 0; week < 6; week += 1) {
      const row = document.createElement("div");
      row.className = "m3-date-picker__row";
      row.setAttribute("role", "row");

      for (let day = 0; day < 7; day += 1) {
        const date = addDays(start, week * 7 + day);
        const iso = toISO(date);
        const button = document.createElement("button");
        button.type = "button";
        button.className = "m3-date-picker__day";
        button.setAttribute("role", "gridcell");
        button.dataset.date = iso;
        button.textContent = this.numberFormatter.format(date.getDate());
        button.setAttribute("aria-label", this.fullFormatter.format(date));
        button.setAttribute(
          "aria-selected",
          iso === valueIso ? "true" : "false",
        );
        button.tabIndex = -1;

        if (iso === todayIso) {
          button.classList.add("m3-date-picker__day--today");
          button.setAttribute("aria-current", "date");
        }
        if (iso === valueIso) {
          button.classList.add("m3-date-picker__day--selected");
        }
        if (date.getMonth() !== this.viewMonth) {
          button.classList.add("m3-date-picker__day--outside");
        }

        row.append(button);
      }

      fragment.append(row);
    }

    this.grid.append(fragment);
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
    const cell = this._cell(iso);
    if (!cell) return;
    this._setRoving(iso);
    /* Si el navegador aún no considera visible el diálogo en el mismo frame,
       el helper reintenta en el siguiente. */
    focusWhenReady(this, cell);
  }

  _cell(iso) {
    return this.grid.querySelector('[data-date="' + iso + '"]');
  }

  /* --- Foco -------------------------------------------------------------- */

  _trapTab(event) {
    trapTab(this.root, event, { scrollIntoView: true });
  }

  /* --- Eventos ----------------------------------------------------------- */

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

  _onGridKeyDown(event) {
    if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) {
      return;
    }

    const target = event.target;
    if (!(target instanceof Element)) return;
    const cell = target.closest("[data-date]");
    if (!cell) return;

    const date = parseISO(cell.dataset.date);
    if (!date) return;

    const rtl = isRTL(this.grid);
    let next;

    switch (event.key) {
      case "ArrowLeft":
        next = addDays(date, rtl ? 1 : -1);
        break;
      case "ArrowRight":
        next = addDays(date, rtl ? -1 : 1);
        break;
      case "ArrowUp":
        next = addDays(date, -7);
        break;
      case "ArrowDown":
        next = addDays(date, 7);
        break;
      case "Home": {
        const offset = (date.getDay() + 6) % 7;
        next = addDays(date, -offset);
        break;
      }
      case "End": {
        const offset = (date.getDay() + 6) % 7;
        next = addDays(date, 6 - offset);
        break;
      }
      case "PageUp":
        next = addMonths(date, event.shiftKey ? -12 : -1);
        break;
      case "PageDown":
        next = addMonths(date, event.shiftKey ? 12 : 1);
        break;
      case "Enter":
      case " ":
        event.preventDefault();
        this.select(date, { focus: true, source: "keyboard" });
        return;
      default:
        return;
    }

    event.preventDefault();
    this._focusDate(next);
  }

  _focusDate(date) {
    const iso = toISO(date);
    const viewChanged =
      date.getFullYear() !== this.viewYear ||
      date.getMonth() !== this.viewMonth;

    if (viewChanged) {
      this._setView(date);
      this._render({ focusIso: iso, focus: true });
    } else {
      this._focusCell(iso);
    }
  }

  _onPrevClick(event) {
    /* Mayús + clic = año anterior, la misma regla que Mayús + Re Pág. */
    this._goToMonth(event.shiftKey ? -12 : -1);
  }

  _onNextClick(event) {
    this._goToMonth(event.shiftKey ? 12 : 1);
  }

  _goToMonth(offset) {
    const next = addMonths(
      new Date(this.viewYear, this.viewMonth, 1, 12),
      offset,
    );
    /* La clase va antes de reconstruir la rejilla y se retira cuando la
     * animación (350 ms) ya terminó; así el resto de renders no animan.
     * En una ráfaga no se vuelve a poner: cada reconstrucción crea nodos
     * nuevos, y con la clase puesta el fundido arrancaría de 0 en cada clic.
     * El estado de ráfaga es un flag, no la presencia de la clase: quitarla
     * para no animar hacía que el clic siguiente pareciera navegación nueva y
     * la alternancia encendía la animación en los clics impares. */
    if (this._monthBurst) {
      this.root.classList.remove(MONTH_CHANGE_CLASS);
    } else {
      this.root.classList.add(MONTH_CHANGE_CLASS);
      this._monthBurst = true;
    }
    clearTimeout(this._monthTimer);
    this._monthTimer = setTimeout(() => {
      this.root.classList.remove(MONTH_CHANGE_CLASS);
      this._monthBurst = false;
    }, 420);
    this._setView(next);

    /* Conserva el día del mes enfocado (o el elegido) en la nueva vista. No se
       suma el desplazamiento a la fecha de origen: si el foco estaba en un día
       del mes vecino, volvería a saltar un mes de más. */
    const preferredDate =
      parseISO(this._rovingIso || "") ||
      this.value ||
      new Date(this.viewYear, this.viewMonth, 1, 12);
    const day = Math.min(
      preferredDate.getDate(),
      daysInMonth(this.viewYear, this.viewMonth),
    );
    const targetDate = new Date(this.viewYear, this.viewMonth, day, 12);

    this._render({ focusIso: toISO(targetDate), focus: false });
    this._emit("date-picker:month", {
      year: this.viewYear,
      month: this.viewMonth + 1,
    });
  }

  _onScrimClick() {
    if (this.isOpen) this.cancel();
  }

  _onDialogCancel(event) {
    event.preventDefault();
    if (this.isModal && this.isOpen) this.cancel();
  }

  /* Cierre nativo externo (`dialog.close()`, form method="dialog"): sincroniza
     el estado y efectos sin volver a llamar a `close()` (que ya sería no-op). */
  _onDialogClose() {
    if (this._destroyed || !this.isModal || !this.isOpen) return;
    this.isOpen = false;
    this.modal.classList.remove(OPEN_CLASS);
    this._syncToggles();
    this._unlockScroll();
    const opener = this._opener;
    this._opener = null;
    if (this.options.returnFocus && opener?.isConnected) {
      opener.focus({ preventScroll: true });
    } else if (this.root.contains(document.activeElement)) {
      document.activeElement.blur();
    }
    this._emit("date-picker:close");
  }

  _onModalClick(event) {
    if (!this.isOpen) return;
    if (event.target === this.modal || event.target === this.scrim) {
      this.cancel();
    }
  }

  _onDocumentClick(event) {
    if (this._destroyed) return;
    const target = event.target;
    if (!(target instanceof Element)) return;

    const toggle = target.closest("[data-date-picker-open]");
    if (toggle && toggle.getAttribute("data-date-picker-open") === this.id) {
      this.open(toggle);
      return;
    }

    if (!this.root.contains(target)) return;

    if (target.closest("[data-date-picker-cancel]")) {
      this.cancel();
      return;
    }
    if (target.closest("[data-date-picker-confirm]")) {
      this.confirm();
    }
  }

  _onDocumentKeyDown(event) {
    if (this._destroyed || !this.isModal || !this.isOpen) return;

    if (event.key === "Escape") {
      event.preventDefault();
      this.cancel();
      return;
    }

    if (event.key === "Tab") {
      this._trapTab(event);
    }
  }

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

/**
 * Inicializa (o devuelve) el calendario de un root.
 * @param {HTMLElement | null} root
 * @param {ConstructorParameters<typeof DatePicker>[1]} [options]
 * @returns {DatePicker | null}
 */
export function initDatePicker(root, options) {
  if (!root) return null;
  const existing = REGISTRY.get(root);
  if (existing) return existing;

  const picker = new DatePicker(root, options);
  REGISTRY.set(root, picker);
  return picker;
}

/**
 * Inicializa todos los calendarios de un ámbito (el documento por defecto).
 * @param {ParentNode} [scope]
 * @returns {DatePicker[]}
 */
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
        /* Un calendario mal formado no impide inicializar los demás. */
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
