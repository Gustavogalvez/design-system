/**
 * Search — comportamiento de barra y vista (M3 Expressive).
 *
 * Resuelve abrir/cerrar la vista, `Esc`, retorno de foco, flechas por
 * sugerencias/resultados, `aria-expanded`, `search:submit` y el anuncio de
 * resultados en una región `role="status"` (opcional con `announce: false` o
 * `data-m3-search-announce="false"`). No inyecta estilos ni depende de
 * librerías; mantiene `data-m3-search-filled` para el limpiar del CSS.
 *
 * Contrato: `<div data-m3-search>` con disparadores
 * `[data-m3-search-open="id"]` y `<form class="m3-search">`; la vista es un
 * `<dialog>` (showModal: top layer, trampa de foco y backdrop) o un
 * `<section class="m3-search-view">` con `role="dialog"`/`aria-modal`.
 *
 * Eventos (burbujean): `search:open`/`search:close` en la vista y
 * `search:submit`/`search:clear` en el formulario.
 *
 * API: `initSearch(root, options)`, `initAllSearches(scope)`.
 */

import {
  cancelFocusFrame,
  focusWhenReady,
  focusable,
  isVisible,
  lockScroll,
  unlockScroll,
} from "./_shared.js";

const VIEW_SELECTOR = "[data-m3-search-view], .m3-search-view";
const TRIGGER_SELECTOR = "[data-m3-search-open]";
const INPUT_SELECTOR =
  "[data-m3-search-input], .m3-search__input, input[type='search']";
const ITEM_SELECTOR = ".m3-list__row, [data-m3-search-item]";
const CLOSE_SELECTOR = "[data-m3-search-close], .m3-search-view__close";
const CLEAR_SELECTOR = "[data-m3-search-clear], .m3-search__clear";

const VIEWS = new WeakMap();
const FORMS = new WeakMap();

let uid = 0;

/** Mensaje por defecto de la región viva de resultados. */
export function searchStatusMessage(count) {
  const total = Math.max(0, Math.round(Number(count) || 0));
  if (total === 0) return "Sin resultados";
  if (total === 1) return "1 resultado disponible";
  return `${total} resultados disponibles`;
}

function isElement(value) {
  return typeof Element !== "undefined" && value instanceof Element;
}

function viewOf(node) {
  return node ? node.closest(VIEW_SELECTOR) : null;
}

/**
 * El input de búsqueda del formulario. Prioriza el marcado explícito.
 * @param {Element} form
 * @returns {HTMLInputElement | null}
 */
function formInput(form) {
  const input = form.querySelector(INPUT_SELECTOR);
  return input instanceof HTMLInputElement ? input : null;
}

/**
 * Refleja si el campo tiene texto en el formulario. Es la señal que el CSS usa
 * para el limpiar cuando el `input` no declara `placeholder` y
 * `:placeholder-shown` no puede describir el estado vacío. Se actualiza con
 * `input` (tecleo, pegado, limpiar) y `search` (Esc en `type=search`).
 * @param {HTMLFormElement} form
 */
function syncFilled(form) {
  const input = formInput(form);
  if (!input) return;
  form.dataset.m3SearchFilled = input.value.length > 0 ? "true" : "false";
}

/* --- Formularios ---------------------------------------------------------- */

/**
 * Cablea un formulario de búsqueda: `search:submit` (con `preventDefault`, para
 * que el consumidor decida la navegación) y los botones de limpiar.
 * Idempotente y con contador de referencias.
 *
 * @param {HTMLFormElement} form
 * @returns {() => void} libera una referencia
 */
function wireForm(form) {
  const existing = FORMS.get(form);
  if (existing) {
    existing.refs += 1;
    return () => releaseForm(form);
  }

  const onSubmit = (event) => {
    event.preventDefault();
    const input = formInput(form);
    const value = input ? input.value.trim() : "";
    form.dispatchEvent(
      new CustomEvent("search:submit", {
        bubbles: true,
        detail: { value, query: value, form, view: viewOf(form) },
      }),
    );
  };

  const onClick = (event) => {
    const target =
      event.target instanceof Element ? event.target : event.target.parentElement;
    const clear = target ? target.closest(CLEAR_SELECTOR) : null;
    if (!clear || !form.contains(clear)) return;

    const input = formInput(form);
    if (!input) return;

    input.value = "";
    input.focus({ preventScroll: true });
    input.dispatchEvent(new Event("input", { bubbles: true }));
    form.dispatchEvent(
      new CustomEvent("search:clear", {
        bubbles: true,
        detail: { form, value: "" },
      }),
    );
  };

  form.addEventListener("submit", onSubmit);
  form.addEventListener("click", onClick);
  /* El limpiar del CSS también depende de estas dos señales: `search` es el
     evento con el que el navegador vacía `type=search` al pulsar Esc. */
  const onFilled = () => syncFilled(form);
  form.addEventListener("input", onFilled);
  form.addEventListener("search", onFilled);
  syncFilled(form);

  FORMS.set(form, {
    refs: 1,
    cleanup() {
      form.removeEventListener("submit", onSubmit);
      form.removeEventListener("click", onClick);
      form.removeEventListener("input", onFilled);
      form.removeEventListener("search", onFilled);
    },
  });

  return () => releaseForm(form);
}

function releaseForm(form) {
  const entry = FORMS.get(form);
  if (!entry) return;
  entry.refs -= 1;
  if (entry.refs > 0) return;
  entry.cleanup();
  FORMS.delete(form);
}

/**
 * Referencia permanente para las barras sueltas: no vuelve a enganchar nada si
 * se llama más de una vez.
 * @param {HTMLFormElement} form
 */
function ensureForm(form) {
  if (FORMS.has(form)) return;
  wireForm(form);
}

/* --- Controlador ---------------------------------------------------------- */

class SearchController {
  /**
   * @param {HTMLElement} view
   * @param {{ modal?: boolean }} [options]
   */
  constructor(view, options = {}) {
    this.view = view;
    this.options = {
      modal: undefined,
      announce: undefined,
      statusMessage: undefined,
      ...options,
    };

    if (!view.id) view.id = `m3-search-${++uid}`;

    /** @type {Map<Element, { click: Function, form?: HTMLFormElement, submit?: Function, prevExpanded: string | null, addedControls: boolean, addedHasPopup: boolean }>} */
    this._triggers = new Map();
    /** @type {Set<() => void>} */
    this._releases = new Set();
    /** @type {WeakSet<HTMLFormElement>} */
    this._wiredForms = new WeakSet();

    this._opener = null;
    this._scrollLocked = false;
    this._focusFrame = null;
    this._destroyed = false;
    this._status = null;
    this._ownsStatus = false;
    this._statusObserver = null;
    this._announceTimer = 0;
    this._lastAnnounced = null;
    this._setupStatus();
    /* Un <dialog> nace cerrado salvo que tenga `open`. Una vista de bloque que
       ya está visible se considera abierta: sus botones de cierre y Esc
       funcionan desde el primer render (previews y HTML estático). */
    this.isOpen =
      view.tagName === "DIALOG" ? view.hasAttribute("open") : isVisible(view);

    this._onViewKeydown = this._onViewKeydown.bind(this);
    this._onViewClick = this._onViewClick.bind(this);
    this._onDialogCancel = this._onDialogCancel.bind(this);
    this._onDialogClose = this._onDialogClose.bind(this);

    view.addEventListener("keydown", this._onViewKeydown);
    view.addEventListener("click", this._onViewClick);
    // `cancel` es el Esc nativo del <dialog>; `close` sincroniza cierres externos.
    view.addEventListener("cancel", this._onDialogCancel);
    view.addEventListener("close", this._onDialogClose);

    for (const form of view.querySelectorAll("form")) {
      if (form.classList.contains("m3-search")) {
        this._wireForm(form);
      }
    }
  }

  /* --- Anuncio de resultados ---------------------------------------------- */

  /* Región `role="status"` que anuncia cambios de sugerencias/resultados. */
  _setupStatus() {
    if (
      this.options.announce === false ||
      this.view.dataset.m3SearchAnnounce === "false"
    ) {
      return;
    }
    let status = this.view.querySelector("[data-m3-search-status]");
    if (!status) {
      status = this.view.ownerDocument.createElement("p");
      status.className = "visually-hidden m3-search-view__status";
      status.setAttribute("data-m3-search-status", "");
      status.setAttribute("role", "status");
      status.setAttribute("aria-live", "polite");
      status.setAttribute("aria-atomic", "true");
      this.view.append(status);
      this._ownsStatus = true;
    }
    this._status = status;
    if (typeof MutationObserver === "function") {
      this._statusObserver = new MutationObserver((records) => {
        if (this._destroyed || !this.isOpen) return;
        /* El propio `view` al mostrarse/ocultarse no es un cambio de
           resultados: al abrir con 0 ítems el contrato es status vacío. */
        const onlyViewVisibility = records.every(
          (record) =>
            record.type === "attributes" &&
            record.target === this.view &&
            ["hidden", "aria-hidden", "style", "class"].includes(
              record.attributeName,
            ),
        );
        if (onlyViewVisibility) return;
        const onlyStatus = records.every((record) => {
          const target = record.target;
          return (
            target === status ||
            (target instanceof Node && status.contains(target))
          );
        });
        if (!onlyStatus) this._queueAnnounce();
      });
      this._statusObserver.observe(this.view, {
        childList: true,
        subtree: true,
        characterData: true,
        attributes: true,
        attributeFilter: ["hidden", "style", "class", "aria-hidden", "disabled"],
      });
    }
  }

  _queueAnnounce() {
    if (this._destroyed || !this._status) return;
    clearTimeout(this._announceTimer);
    this._announceTimer = setTimeout(() => {
      this._announceTimer = 0;
      this._announceResults();
    }, 0);
  }

  _clearStatus() {
    clearTimeout(this._announceTimer);
    this._announceTimer = 0;
    this._lastAnnounced = null;
    if (this._status && this._status.textContent !== "") {
      this._status.textContent = "";
    }
  }

  _announceResults(initial = false) {
    if (this._destroyed || !this._status || !this.isOpen) return;
    const count = this._items().length;
    if (initial && count === 0) return;
    if (count === this._lastAnnounced) return;
    this._lastAnnounced = count;
    const message =
      typeof this.options.statusMessage === "function"
        ? this.options.statusMessage(count)
        : searchStatusMessage(count);
    this._status.textContent = message;
  }

  /**
   * Cablea un formulario una sola vez por controlador. `releaseForm` mantiene
   * el contador para que dos controladores puedan compartirlo.
   * @param {HTMLFormElement} form
   */
  _wireForm(form) {
    if (this._wiredForms.has(form)) return;
    this._wiredForms.add(form);
    this._releases.add(wireForm(form));
  }

  /* --- API pública ------------------------------------------------------- */

  /**
   * Añade disparadores y formularios nuevos dentro de `scope`.
   * @param {ParentNode | Element} [scope]
   */
  refresh(scope = document) {
    if (this._destroyed) return;
    for (const trigger of this._findTriggers(scope)) {
      this._addTrigger(trigger);
    }

    const container = this.view.closest("[data-m3-search]");
    if (container) {
      for (const form of container.querySelectorAll("form.m3-search")) {
        if (form.closest(VIEW_SELECTOR)) continue;
        if (!form.hasAttribute("data-m3-search-open")) {
          this._wireForm(form);
        }
      }
    }
  }

  /**
   * @param {HTMLElement} [opener]
   * @returns {SearchController}
   */
  open(opener = document.activeElement) {
    if (this._destroyed || this.isOpen) return this;

    this._opener = opener instanceof HTMLElement ? opener : null;
    this.isOpen = true;
    this._clearStatus();

    if (this.view.tagName === "DIALOG") {
      if (!this.view.hasAttribute("open")) {
        try {
          if (this._isModal()) this.view.showModal();
          else this.view.show();
        } catch {
          // `showModal()` lanza si el diálogo no está conectado o ya está abierto.
          this.view.setAttribute("open", "");
        }
      }
    } else {
      this.view.hidden = false;
    }

    this._syncTriggers();
    this._lockScroll();

    // Copia el texto de la barra de entrada a la vista si existe.
    const openerInput =
      this._opener instanceof HTMLFormElement
        ? formInput(this._opener)
        : this._opener?.querySelector?.(INPUT_SELECTOR);
    const viewInput = this.view.querySelector(INPUT_SELECTOR);
    if (
      openerInput instanceof HTMLInputElement &&
      viewInput &&
      openerInput !== viewInput &&
      openerInput.value
    ) {
      viewInput.value = openerInput.value;
    }
    /* El valor copiado no emite eventos: se refresca la señal del limpiar. */
    if (viewInput instanceof HTMLInputElement) {
      const viewForm = viewInput.closest("form");
      if (viewForm instanceof HTMLFormElement) syncFilled(viewForm);
    }

    this._focusInitial();
    this._announceResults(true);
    this._emit("search:open");
    return this;
  }

  /**
   * @param {{ restoreFocus?: boolean }} [options]
   * @returns {SearchController}
   */
  close({ restoreFocus = true } = {}) {
    if (this._destroyed || !this.isOpen) return this;
    this.isOpen = false;
    this._clearStatus();

    if (this.view.tagName === "DIALOG") {
      if (this.view.hasAttribute("open")) {
        try {
          this.view.close();
        } catch {
          this.view.removeAttribute("open");
        }
      }
    } else {
      this.view.hidden = true;
    }

    this._unlockScroll();
    this._syncTriggers();

    const opener = this._opener;
    this._opener = null;

    // Una barra es un <form>: el foco vuelve a su campo, no al formulario.
    const focusTarget =
      opener instanceof HTMLFormElement
        ? formInput(opener) || opener
        : opener;

    if (restoreFocus && focusTarget?.isConnected) {
      focusTarget.focus({ preventScroll: true });
    } else if (this.view.contains(this.view.ownerDocument.activeElement)) {
      this.view.ownerDocument.activeElement.blur();
    }

    this._emit("search:close", opener);
    return this;
  }

  toggle(opener = document.activeElement) {
    return this.isOpen ? this.close() : this.open(opener);
  }

  destroy() {
    if (this._destroyed) return;

    // Cerrar antes de marcar `_destroyed`: `close()` se niega a actuar después.
    if (this.isOpen) this.close({ restoreFocus: false });
    this._destroyed = true;

    this.view.removeEventListener("keydown", this._onViewKeydown);
    this.view.removeEventListener("click", this._onViewClick);
    this.view.removeEventListener("cancel", this._onDialogCancel);
    this.view.removeEventListener("close", this._onDialogClose);

    cancelFocusFrame(this);
    this._clearStatus();
    this._statusObserver?.disconnect();
    this._statusObserver = null;
    if (this._ownsStatus) this._status?.remove();
    this._status = null;

    for (const [trigger, meta] of this._triggers) {
      trigger.removeEventListener("click", meta.click);
      if (meta.form && meta.submit) {
        meta.form.removeEventListener("submit", meta.submit);
      }
      if (meta.addedControls) trigger.removeAttribute("aria-controls");
      if (meta.addedHasPopup) trigger.removeAttribute("aria-haspopup");
      if (meta.prevExpanded === null) trigger.removeAttribute("aria-expanded");
      else trigger.setAttribute("aria-expanded", meta.prevExpanded);
    }
    this._triggers.clear();

    for (const release of this._releases) release();
    this._releases.clear();

    this._unlockScroll();
    VIEWS.delete(this.view);
  }

  /* --- Disparadores ------------------------------------------------------ */

  _findTriggers(scope) {
    const candidates = [];
    if (isElement(scope) && scope.matches(TRIGGER_SELECTOR)) {
      candidates.push(scope);
    }
    if (scope && typeof scope.querySelectorAll === "function") {
      candidates.push(...scope.querySelectorAll(TRIGGER_SELECTOR));
    }

    const container = this.view.closest("[data-m3-search]");
    return candidates.filter((trigger) => {
      if (trigger.closest(VIEW_SELECTOR)) return false;
      const target = trigger.getAttribute("data-m3-search-open");
      if (target) return target === this.view.id;
      const controls = trigger.getAttribute("aria-controls");
      if (controls) return controls === this.view.id;
      return Boolean(container) && trigger.closest("[data-m3-search]") === container;
    });
  }

  _addTrigger(trigger) {
    if (this._triggers.has(trigger)) return;

    const addedControls = !trigger.hasAttribute("aria-controls");
    const addedHasPopup = !trigger.hasAttribute("aria-haspopup");
    const prevExpanded = trigger.getAttribute("aria-expanded");

    if (addedControls) trigger.setAttribute("aria-controls", this.view.id);
    if (addedHasPopup) trigger.setAttribute("aria-haspopup", "dialog");
    trigger.setAttribute("aria-expanded", String(this.isOpen));

    const click = (event) => this._onTriggerClick(event, trigger);
    trigger.addEventListener("click", click);

    const form = trigger.matches("form") ? trigger : trigger.querySelector("form");
    let submit = null;
    if (form instanceof HTMLFormElement) {
      this._wireForm(form);
      submit = () => this.open(form);
      form.addEventListener("submit", submit);
    }

    this._triggers.set(trigger, {
      click,
      form,
      submit,
      prevExpanded,
      addedControls,
      addedHasPopup,
    });
  }

  _onTriggerClick(event, trigger) {
    if (this._destroyed) return;
    if (
      trigger.hasAttribute("disabled") ||
      trigger.getAttribute("aria-disabled") === "true"
    ) {
      return;
    }

    const target = event.target;
    if (!isElement(target)) return;

    const nested = target.closest(
      "button, a, input, select, textarea, [role='button']",
    );
    // Una acción interna (micrófono, avatar, limpiar) manda sobre el disparador.
    // El input de la propia barra sí abre la vista: en M3, tocar la barra entra
    // en la búsqueda enfocada.
    if (nested && nested !== trigger) {
      const isOwnInput =
        nested instanceof HTMLInputElement &&
        trigger.matches("form.m3-search, .m3-search") &&
        trigger.contains(nested);
      if (!isOwnInput) return;
    }

    event.preventDefault();
    this.open(trigger);
  }

  _syncTriggers() {
    for (const trigger of this._triggers.keys()) {
      trigger.setAttribute("aria-expanded", String(this.isOpen));
    }
  }

  /* --- Foco y teclado ---------------------------------------------------- */

  _focusable() {
    return focusable(this.view);
  }

  _focusInitial() {
    const input = this.view.querySelector(INPUT_SELECTOR);
    const target =
      input instanceof HTMLElement ? input : this._focusable()[0] || this.view;

    if (target === this.view && !this.view.hasAttribute("tabindex")) {
      this.view.tabIndex = -1;
    }

    /* En un <dialog> recién abierto el foco puede no aplicarse en el mismo
       frame; el helper reintenta en el siguiente. */
    focusWhenReady(this, target);

    if (input instanceof HTMLInputElement && input.value) {
      input.select();
    }
  }

  _items() {
    return [...this.view.querySelectorAll(ITEM_SELECTOR)].filter((item) => {
      if (!(item instanceof HTMLElement)) return false;
      if (
        item.hasAttribute("disabled") ||
        item.getAttribute("aria-disabled") === "true"
      ) {
        return false;
      }
      if (!item.matches("a[href], button, [tabindex]:not([tabindex='-1'])")) {
        return false;
      }
      return isVisible(item);
    });
  }

  _onViewKeydown(event) {
    if (this._destroyed || !this.isOpen) return;
    if (event.defaultPrevented) return;

    if (event.key === "Escape") {
      event.preventDefault();
      this.close();
      return;
    }

    if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;

    const items = this._items();
    if (items.length === 0) return;

    const active = document.activeElement;
    const activeItem =
      isElement(active) && this.view.contains(active)
        ? active.closest(ITEM_SELECTOR)
        : null;
    const index = activeItem ? items.indexOf(activeItem) : -1;

    event.preventDefault();
    if (index === -1) {
      const edge = event.key === "ArrowDown" ? items[0] : items[items.length - 1];
      edge.focus({ preventScroll: true });
      return;
    }

    const step = event.key === "ArrowDown" ? 1 : -1;
    const next = (index + step + items.length) % items.length;
    items[next].focus({ preventScroll: true });
  }

  _onViewClick(event) {
    const target = event.target;
    if (!isElement(target)) return;

    const close = target.closest(CLOSE_SELECTOR);
    if (close && this.view.contains(close)) {
      if (close.tagName === "A") event.preventDefault();
      this.close();
    }
  }

  /* --- Diálogo ----------------------------------------------------------- */

  _isModal() {
    if (this.options.modal !== undefined) return Boolean(this.options.modal);
    if (this.view.dataset.m3SearchModal === "false") return false;
    if (this.view.tagName === "DIALOG") return true;
    return this.view.getAttribute("aria-modal") === "true";
  }

  _lockScroll() {
    if (this._scrollLocked || !this._isModal()) return;
    lockScroll(this.view.ownerDocument);
    this._scrollLocked = true;
  }

  _unlockScroll() {
    if (!this._scrollLocked) return;
    unlockScroll(this.view.ownerDocument);
    this._scrollLocked = false;
  }

  _onDialogCancel(event) {
    if (!this.isOpen) return;
    event.preventDefault();
    this.close();
  }

  _onDialogClose() {
    if (!this.isOpen) return;
    // Cierre externo (p. ej. `view.close()` desde el consumidor).
    this.isOpen = false;
    this._clearStatus();
    this._unlockScroll();
    this._syncTriggers();
    this._emit("search:close");
  }

  _emit(name, trigger = this._opener) {
    this.view.dispatchEvent(
      new CustomEvent(name, {
        bubbles: true,
        detail: { view: this.view, trigger },
      }),
    );
  }
}

/* --- Inicialización ------------------------------------------------------- */

/**
 * Resuelve la vista de un ámbito o disparador.
 * @param {Element | null} root
 * @returns {HTMLElement | null}
 */
function resolveView(root) {
  if (!isElement(root)) return null;
  if (root.matches(VIEW_SELECTOR)) return root;

  const nested = root.querySelector(VIEW_SELECTOR);
  if (nested) return nested;

  const trigger = root.matches(TRIGGER_SELECTOR)
    ? root
    : root.querySelector(TRIGGER_SELECTOR);
  if (!trigger) return null;

  const id = trigger.getAttribute("data-m3-search-open");
  const byId = id ? trigger.ownerDocument.getElementById(id) : null;
  if (byId && byId.matches(VIEW_SELECTOR)) return byId;

  return root.closest("[data-m3-search]")?.querySelector(VIEW_SELECTOR) ?? null;
}

/**
 * Conecta una vista de búsqueda (o el contenedor que la contiene).
 * Si el ámbito solo tiene formularios, los cablea y devuelve `null`.
 *
 * @param {Element} root
 * @param {{ modal?: boolean }} [options]
 * @returns {SearchController | null}
 */
export function initSearch(root, options) {
  const view = resolveView(root);
  if (!view) {
    if (isElement(root)) {
      if (root.matches("form.m3-search")) ensureForm(root);
      for (const form of root.querySelectorAll("form.m3-search")) {
        ensureForm(form);
      }
    }
    return null;
  }

  const existing = VIEWS.get(view);
  if (existing) {
    existing.refresh(root);
    return existing;
  }

  const controller = new SearchController(view, options);
  VIEWS.set(view, controller);
  // Los disparadores pueden vivir fuera del ámbito: se buscan en el documento.
  controller.refresh(view.ownerDocument ?? document);
  return controller;
}

/**
 * Inicializa todas las vistas de búsqueda de un ámbito y cablea los
 * formularios sueltos (barras sin vista).
 *
 * @param {Document | ShadowRoot | Element} [scope]
 * @returns {SearchController[]}
 */
export function initAllSearches(scope = document) {
  const controllers = [];
  const views = [];

  if (isElement(scope) && scope.matches(VIEW_SELECTOR)) {
    views.push(scope);
  }
  views.push(...scope.querySelectorAll(VIEW_SELECTOR));

  for (const view of views) {
    const controller = initSearch(view);
    if (controller && !controllers.includes(controller)) {
      controllers.push(controller);
    }
  }

  // Barras sueltas: solo `search:submit` y limpiar. Idempotente.
  if (isElement(scope) && scope.matches("form.m3-search")) ensureForm(scope);
  for (const form of scope.querySelectorAll("form.m3-search")) {
    if (!form.closest(VIEW_SELECTOR)) ensureForm(form);
  }

  return controllers;
}

if (typeof document !== "undefined" && !globalThis.__M3_MANUAL_INIT__) {
  const boot = () => initAllSearches();
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot, { once: true });
  } else {
    boot();
  }
}
