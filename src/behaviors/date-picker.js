import {
  cancelFocusFrame,
  closeOthers,
  focusWhenReady,
  lockScroll,
  trapTab,
  unlockScroll,
} from "./_shared.js";

const REGISTRY = new Map();
const OPEN_CLASS = "m3-date-picker-modal--open";

const MONTH_CHANGE_CLASS = "m3-date-picker--month-change";

const MONDAY_BASE = new Date(2024, 0, 1, 12);

const ORDER_KEYS = new Set(["dmy", "mdy", "ymd"]);

export function dateOrderForLocale(locale = "es") {
  try {
    const order = new Intl.DateTimeFormat(locale, {
      day: "numeric",
      month: "numeric",
      year: "numeric",
      calendar: "gregory",
    })
      .formatToParts(new Date(2026, 10, 23, 12))
      .filter((p) => p.type === "day" || p.type === "month" || p.type === "year")
      .map((p) => p.type[0])
      .join("");
    if (ORDER_KEYS.has(order)) return order;
  } catch {
    /* locale inválido. */
  }
  return "dmy";
}

export function formatDateInput(date, locale = "es", order = null) {
  const sequence = ORDER_KEYS.has(order) ? order : dateOrderForLocale(locale);
  const values = {
    d: pad2(date.getDate()),
    m: pad2(date.getMonth() + 1),
    y: String(date.getFullYear()).padStart(4, "0"),
  };
  return [...sequence].map((key) => values[key]).join("/");
}

export function parseDateInput(text, locale = "es", order = null) {
  if (typeof text !== "string") return null;
  const parts = text.trim().split(/[/.\-\s]+/).filter(Boolean);
  if (parts.length !== 3 || parts.some((p) => !/^\d+$/.test(p))) return null;
  const seq = ORDER_KEYS.has(order) ? order : dateOrderForLocale(locale);
  let y;
  let m;
  let d;
  if (parts[0].length === 4) {
    [y, m, d] = parts.map(Number);
    if (parts[1].length > 2 || parts[2].length > 2) return null;
  } else {
    if (seq === "ymd" || parts[2].length !== 4) return null;
    if (parts[0].length > 2 || parts[1].length > 2) return null;
    [m, d, y] = seq === "mdy" ? parts.map(Number) : [parts[1], parts[0], parts[2]].map(Number);
  }
  if (
    !Number.isInteger(y) ||
    y < 1000 ||
    y > 9999 ||
    m < 1 ||
    m > 12 ||
    d < 1 ||
    d > daysInMonth(y, m - 1)
  ) {
    return null;
  }
  return new Date(y, m - 1, d, 12);
}

export function weekStartForLocale(locale = "es") {
  try {
    const loc = new Intl.Locale(locale);
    const info = typeof loc.getWeekInfo === "function" ? loc.getWeekInfo() : loc.weekInfo;
    if (info && Number.isInteger(info.firstDay)) return info.firstDay % 7;
  } catch {
    /* locale inválido */
  }
  return 1;
}

let instanceCount = 0;

function pad2(value) {
  return String(value).padStart(2, "0");
}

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
  
  constructor(root, options = {}) {
    if (!(root instanceof HTMLElement)) {
      throw new TypeError("DatePicker necesita un elemento raíz.");
    }

    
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
    this.editButton = root.querySelector("[data-date-picker-edit]");
    this.inputView = root.querySelector("[data-date-picker-input-view]");
    this.inputEl = root.querySelector("[data-date-picker-input]");
    this.inputError = root.querySelector("[data-date-picker-input-error]");
    this.menuEl = null;
    this._menuOpener = null;

    if (!root.id) {
      instanceCount += 1;
      root.id = `m3-date-picker-${instanceCount}`;
    }
    this.id = root.id;

    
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
    this.monthFormatter = formatter(this.locale, {
      ...calendar,
      month: "long",
    });
    this.numberFormatter = formatterNumber(this.locale);
    this.dateOrder = ORDER_KEYS.has(root.dataset.datePickerInputFormat)
      ? root.dataset.datePickerInputFormat
      : dateOrderForLocale(this.locale);
    this.weekStart = weekStartForLocale(this.locale);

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
    this._onRootKeyDown = this._onRootKeyDown.bind(this);
    this._onRootFocusOut = this._onRootFocusOut.bind(this);

    this.grid.addEventListener("click", this._onGridClick);
    this.grid.addEventListener("focusin", this._onGridFocusIn);
    this.grid.addEventListener("keydown", this._onGridKeyDown);
    root.addEventListener("keydown", this._onRootKeyDown);
    root.addEventListener("focusout", this._onRootFocusOut);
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

    this._enhanceSelectors();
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

  

  
  open(opener = document.activeElement) {
    if (!this.isModal || this._destroyed || this.isOpen) return this;

    
    closeOthers(REGISTRY, this, (other) => other.isModal && other.isOpen);

    this._opener = opener instanceof HTMLElement ? opener : null;
    this.isOpen = true;
    this.today = atNoon(new Date());

    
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
    this._syncConfirm();
    this._emit("date-picker:confirm");

    if (this.isModal && this.isOpen) {
      this.close({ revert: false });
    }
    return this;
  }

  
  cancel({ restoreFocus = this.options.returnFocus } = {}) {
    if (this._destroyed) return this;

    this._revert();

    if (this.isModal && this.isOpen) {
      this.close({ restoreFocus, revert: false });
    }
    return this;
  }

  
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

  
  get selectedDate() {
    return this.value ? new Date(this.value) : null;
  }

  
  get confirmedDate() {
    return this.committed ? new Date(this.committed) : null;
  }

  destroy() {
    if (this._destroyed) return;
    this._destroyed = true;
    clearTimeout(this._monthTimer);
    this._monthBurst = false;
    
    this.root.classList.remove(MONTH_CHANGE_CLASS);
    this.root.classList.remove(
      "m3-date-picker--view-month",
      "m3-date-picker--view-year",
      "m3-date-picker--input",
    );

    const opener = this._opener;
    const wasOpen = this.isOpen;

    this.grid.removeEventListener("click", this._onGridClick);
    this.grid.removeEventListener("focusin", this._onGridFocusIn);
    this.grid.removeEventListener("keydown", this._onGridKeyDown);
    this.root.removeEventListener("keydown", this._onRootKeyDown);
    this.root.removeEventListener("focusout", this._onRootFocusOut);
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

    if (this.menuEl) {
      this.menuEl.remove();
      this.menuEl = null;
    }
    this.periodEl?.classList.remove("m3-date-picker__period--live-only");
    const toolbar = this.root.querySelector(".m3-date-picker__toolbar");
    if (toolbar) toolbar.hidden = false;
    const calendar = this.root.querySelector(".m3-date-picker__calendar");
    if (calendar) calendar.hidden = false;
    if (this.inputView) this.inputView.hidden = true;
    if (this.editButton) {
      const icon = this.editButton.querySelector(".m3-icon");
      if (icon) icon.textContent = "edit";
      this.editButton.setAttribute("aria-label", "Introducir fecha");
    }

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
    if (this.inputMode && this.inputEl) {
      this.inputEl.value = this.value
        ? formatDateInput(this.value, this.locale, this.dateOrder)
        : "";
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

  _renderWeekdays() {
    const row =
      this.grid.querySelector("[data-date-picker-weekdays]") ||
      this.grid.querySelector('[role="row"]');
    if (!row) return;

    row.setAttribute("role", "row");
    row.dataset.datePickerWeekdays = "";
    row.classList.add("m3-date-picker__weekdays");
    const startDate = addDays(MONDAY_BASE, this.weekStart - 1);
    const cells = [];
    for (let index = 0; index < 7; index += 1) {
      const date = addDays(startDate, index);
      const cell = document.createElement("span");
      cell.className = "m3-date-picker__weekday";
      cell.setAttribute("role", "columnheader");

      const long = this.longWeekdayFormatter.format(date);
      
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
    
    const offset = (first.getDay() - this.weekStart + 7) % 7;
    const start = addDays(first, -offset);
    
    const weeks = Math.ceil(
      (offset + daysInMonth(this.viewYear, this.viewMonth)) / 7,
    );

    const todayIso = toISO(this.today);
    const valueIso = this.value ? toISO(this.value) : null;
    const fragment = document.createDocumentFragment();

    for (let week = 0; week < weeks; week += 1) {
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
    
    focusWhenReady(this, cell);
  }

  _cell(iso) {
    return this.grid.querySelector('[data-date="' + iso + '"]');
  }

  

  _trapTab(event) {
    trapTab(this.root, event, { scrollIntoView: true });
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
        const offset = (date.getDay() - this.weekStart + 7) % 7;
        next = addDays(date, -offset);
        break;
      }
      case "End": {
        const offset = (date.getDay() - this.weekStart + 7) % 7;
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
        event.preventDefault();
        this.select(date, { focus: true, source: "keyboard" });
        
        if (this.isModal && this.isOpen) this.confirm();
        return;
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

    if (this.viewMode !== "day") {
      this._render();
      this._renderMenu(this.viewMode);
      this._emit("date-picker:month", {
        year: this.viewYear,
        month: this.viewMonth + 1,
      });
      return;
    }

    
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

  

  /* --- Selectores de mes/año, listas y gestos ----------------------------- */

  _enhanceSelectors() {
    const toolbar = this.root.querySelector(".m3-date-picker__toolbar");
    if (!toolbar) return;
    if (!this.monthButton || !this.yearButton) {
      const box = this.root.ownerDocument.createElement("div");
      box.className = "m3-date-picker__selectors";
      box.innerHTML =
        `<button type="button" class="m3-date-picker__selector" data-date-picker-month aria-haspopup="menu" aria-keyshortcuts="Shift+M"><span class="m3-date-picker__selector-label"></span><span class="m3-icon m3-date-picker__caret" aria-hidden="true">arrow_drop_down</span></button>` +
        `<button type="button" class="m3-date-picker__selector" data-date-picker-year aria-haspopup="menu" aria-keyshortcuts="Shift+Y"><span class="m3-date-picker__selector-label"></span><span class="m3-icon m3-date-picker__caret" aria-hidden="true">arrow_drop_down</span></button>`;
      toolbar.insertBefore(box, this.periodEl || toolbar.firstChild);
      this.monthButton = box.querySelector("[data-date-picker-month]");
      this.yearButton = box.querySelector("[data-date-picker-year]");
    }
    this.periodEl?.classList.add("m3-date-picker__period--live-only");
    this._syncSelectors();
  }

  _syncSelectors() {
    if (!this.monthButton || !this.yearButton) return;
    const month = this.monthFormatter.format(
      new Date(this.viewYear, this.viewMonth, 1, 12),
    );
    const year = this.numberFormatter.format(this.viewYear);
    for (const [button, text, name] of [
      [this.monthButton, month, "Mes"],
      [this.yearButton, year, "Año"],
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

  _setViewMode(mode, { focus = true } = {}) {
    if (!["day", "month", "year"].includes(mode) || this.inputMode) return;
    if (mode !== "day") this._ensureMenu();
    this.viewMode = mode;
    this.root.classList.toggle("m3-date-picker--view-month", mode === "month");
    this.root.classList.toggle("m3-date-picker--view-year", mode === "year");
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

  _renderMenu(mode) {
    const menu = this._ensureMenu();
    const month = mode === "month";
    menu.hidden = false;
    menu.classList.toggle("m3-date-picker__menu--years", !month && this.isModal);
    menu.setAttribute("aria-label", month ? "Mes" : "Año");
    const items = [];
    const start = month ? 0 : Math.min(1900, this.viewYear - 100);
    const end = month ? 11 : Math.max(2100, this.viewYear + 100);
    for (let value = start; value <= end; value += 1) {
      const label = month
        ? this.monthFormatter.format(new Date(this.viewYear, value, 1, 12))
        : this.numberFormatter.format(value);
      items.push(
        this._menuItem(
          mode,
          String(value),
          label,
          value === (month ? this.viewMonth : this.viewYear),
        ),
      );
    }
    menu.replaceChildren(...items);
    const active =
      items.find((item) => item.getAttribute("aria-checked") === "true") ||
      items[0];
    for (const item of items) item.tabIndex = item === active ? 0 : -1;
    if (active && menu.scrollHeight > menu.clientHeight) {
      menu.scrollTop = Math.max(
        0,
        active.offsetTop - menu.clientHeight / 2 + active.offsetHeight / 2,
      );
    }
  }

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

  _selectMenuValue(kind, value) {
    const numeric = Number(value);
    if (kind === "month") {
      this._setView(new Date(this.viewYear, Math.min(11, Math.max(0, numeric)), 1, 12));
    } else {
      this._setView(new Date(numeric, this.viewMonth, 1, 12));
    }
    const preferred = parseISO(this._rovingIso || "") || this.value;
    const day = preferred
      ? Math.min(preferred.getDate(), daysInMonth(this.viewYear, this.viewMonth))
      : 1;
    this._render({
      focusIso: toISO(new Date(this.viewYear, this.viewMonth, day, 12)),
      focus: false,
    });
    this._setViewMode("day");
    this._emit("date-picker:month", {
      year: this.viewYear,
      month: this.viewMonth + 1,
    });
  }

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
      return;
    }
    const items = [...menu.querySelectorAll(".m3-date-picker__menu-item")];
    const index = items.indexOf(target.closest(".m3-date-picker__menu-item"));
    const step =
      event.key === "ArrowDown" || event.key === "ArrowRight"
        ? 1
        : event.key === "ArrowUp" || event.key === "ArrowLeft"
          ? -1
          : 0;
    if (index < 0 || !step) return;
    event.preventDefault();
    const next = items[Math.min(items.length - 1, Math.max(0, index + step))];
    for (const item of items) item.tabIndex = item === next ? 0 : -1;
    next.focus({ preventScroll: true });
    next.scrollIntoView?.({ block: "nearest" });
  }

  /* --- Modal date input --------------------------------------------------- */

  _setInputMode(enabled, { focus = true } = {}) {
    if (!this.inputView || !this.inputEl || this.inputMode === enabled) return;
    if (enabled && this.viewMode !== "day") {
      this._setViewMode("day", { focus: false });
    }
    this.inputMode = enabled;
    this.root.classList.toggle("m3-date-picker--input", enabled);
    const toolbar = this.root.querySelector(".m3-date-picker__toolbar");
    const calendar = this.root.querySelector(".m3-date-picker__calendar");
    if (toolbar) toolbar.hidden = enabled;
    if (calendar) calendar.hidden = enabled || this.viewMode !== "day";
    if (this.menuEl) this.menuEl.hidden = true;
    this.inputView.hidden = !enabled;
    if (this.editButton) {
      const icon = this.editButton.querySelector(".m3-icon");
      if (icon) icon.textContent = enabled ? "calendar_month" : "edit";
      const label = enabled ? "Mostrar calendario" : "Introducir fecha";
      this.editButton.setAttribute("aria-label", label);
      this.editButton.title = label;
    }
    if (enabled) {
      this.inputEl.value = this.value
        ? formatDateInput(this.value, this.locale, this.dateOrder)
        : "";
      this._err(null);
      if (focus) this.inputEl.focus({ preventScroll: true });
    } else {
      this._err(null);
      if (focus) this._focusCell(this._rovingIso || this._initialFocusIso());
    }
  }

  _err(message) {
    this.inputError?.replaceChildren(message || "");
    this.inputEl?.classList.toggle(
      "m3-date-picker__input--invalid",
      Boolean(message),
    );
    if (message) this.inputEl?.setAttribute("aria-invalid", "true");
    else this.inputEl?.removeAttribute("aria-invalid");
  }

  _commitInput() {
    if (!this.inputEl) return true;
    const parsed = parseDateInput(
      this.inputEl.value.trim(),
      this.locale,
      this.dateOrder,
    );
    if (!parsed) {
      this._err(`${"Fecha no válida"}.`);
      return false;
    }
    this._err(null);
    this.inputEl.value = formatDateInput(parsed, this.locale, this.dateOrder);
    if (!this.value || toISO(this.value) !== toISO(parsed)) {
      this.select(parsed, { focus: false, source: "input" });
    }
    return true;
  }

  _onRootFocusOut(event) {
    if (this._destroyed || event.target !== this.inputEl) return;
    this._commitInput();
  }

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
    if (this._destroyed || !this.isModal || !this.isOpen) return;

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

export function initDatePicker(root, options) {
  if (!root) return null;
  const existing = REGISTRY.get(root);
  if (existing) return existing;

  const picker = new DatePicker(root, options);
  REGISTRY.set(root, picker);
  return picker;
}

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
