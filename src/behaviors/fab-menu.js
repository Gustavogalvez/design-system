/**
 * FAB menu — comportamiento del menú (ESM, sin dependencias).
 *
 * El CSS dibuja el disparador y la lista; este módulo aporta lo que el
 * navegador no resuelve: abrir y cerrar con clic, Esc y clic fuera, foco al
 * primer ítem al abrir, flechas ↑/↓ (más Home/End), cierre al elegir un ítem y
 * retorno del foco al disparador. También mantiene `aria-expanded`,
 * `aria-controls` y `aria-haspopup` sincronizados.
 *
 * Contrato de markup (ver docs/fab-menu.md):
 *
 *   <div class="m3-fab-menu" data-fab-menu>
 *     <div class="m3-fab-menu__list" id="compartir-menu" role="menu">
 *       <button class="m3-fab-menu__item" type="button" role="menuitem">
 *         <span class="m3-icon m3-fab-menu__item-icon" aria-hidden="true">link</span>
 *         <span class="m3-fab-menu__label">Copiar enlace</span>
 *       </button>
 *     </div>
 *     <button class="m3-fab-menu__trigger" type="button" aria-label="Compartir"
 *             aria-haspopup="menu" aria-expanded="false">
 *       <span class="m3-icon m3-fab-menu__trigger-icon" aria-hidden="true">add</span>
 *     </button>
 *   </div>
 *
 * El módulo se autoinicializa sobre los `[data-fab-menu]` que existan al
 * cargarse. También se puede instanciar a mano con
 * `initFabMenu(root, options)`.
 */

import {
  cancelFocusFrame,
  closeOthers,
  focusWhenReady,
  isVisible,
} from "./_shared.js";

const OPEN_CLASS = "m3-fab-menu--open";
const BELOW_CLASS = "m3-fab-menu--below";
const PLACING_CLASS = "m3-fab-menu--placing";
const TRIGGER_SELECTOR = "[data-fab-menu-trigger], .m3-fab-menu__trigger";
const LIST_SELECTOR = "[data-fab-menu-list], .m3-fab-menu__list, [role='menu']";
const ITEM_SELECTOR = "[data-fab-menu-item], .m3-fab-menu__item";

const instances = new Map();
let idCounter = 0;

function isDisabled(item) {
  return item.disabled || item.getAttribute("aria-disabled") === "true";
}

export class FabMenu {
  /**
   * @param {HTMLElement} root Contenedor con `data-fab-menu`.
   * @param {object} [options]
   * @param {boolean} [options.returnFocus=true] Devuelve el foco al disparador
   *   al cerrar con Esc, clic fuera o selección.
   * @param {boolean} [options.closeOnSelect=true] Cierra al activar un ítem.
   */
  constructor(root, options = {}) {
    if (!(root instanceof HTMLElement)) {
      throw new TypeError("FabMenu necesita un elemento raíz.");
    }

    /* Reinstanciar la misma raíz devuelve la instancia existente: si no, se
       duplicarían los listeners globales. */
    const existing = instances.get(root);
    if (existing) return existing;

    const trigger = root.querySelector(TRIGGER_SELECTOR);
    const list = root.querySelector(LIST_SELECTOR);

    if (!trigger) {
      throw new Error(
        "FabMenu: falta el disparador .m3-fab-menu__trigger dentro del root.",
      );
    }
    if (!list) {
      throw new Error(
        "FabMenu: falta la lista .m3-fab-menu__list dentro del root.",
      );
    }

    this.root = root;
    this.trigger = trigger;
    this.list = list;

    if (!list.id) {
      list.id = `m3-fab-menu-${++idCounter}`;
    }
    this.id = list.id;

    /* El menú toma su nombre del disparador si el consumidor no dio otro:
       M3 pide que la etiqueta del FAB describa el menú que abre. */
    if (
      !list.hasAttribute("aria-label") &&
      !list.hasAttribute("aria-labelledby")
    ) {
      if (!trigger.id) trigger.id = `${this.id}-trigger`;
      list.setAttribute("aria-labelledby", trigger.id);
    }

    this.options = {
      returnFocus: true,
      closeOnSelect: true,
      ...options,
    };

    if (root.dataset.fabMenuReturnFocus === "false") {
      this.options.returnFocus = false;
    }
    if (root.dataset.fabMenuCloseOnSelect === "false") {
      this.options.closeOnSelect = false;
    }

    /* La clase es la fuente de verdad, pero un HTML estático puede nacer con
       `aria-expanded="true"`; se adopta para no cerrarlo en silencio. */
    this.isOpen =
      root.classList.contains(OPEN_CLASS) ||
      trigger.getAttribute("aria-expanded") === "true";
    if (this.isOpen) root.classList.add(OPEN_CLASS);

    this._opener = this.isOpen ? trigger : null;
    this._focusFrame = null;
    this._destroyed = false;

    this._onClick = this._onClick.bind(this);
    this._onKeydown = this._onKeydown.bind(this);
    this._onDocumentClick = this._onDocumentClick.bind(this);

    root.addEventListener("click", this._onClick);
    document.addEventListener("keydown", this._onKeydown);
    document.addEventListener("click", this._onDocumentClick);

    this._sync();
    instances.set(root, this);
  }

  /* --- API pública ------------------------------------------------------- */

  open(opener = document.activeElement) {
    if (this._destroyed || this.isOpen) return this;

    /* Solo un FAB menu abierto a la vez. */
    closeOthers(instances, this);

    this._opener = opener instanceof HTMLElement ? opener : this.trigger;
    this.isOpen = true;
    /* Colocar antes de abrir. `--placing` desactiva las transiciones mientras
       se decide el lado: sin él, añadir `--below` ya animaba el estado cerrado
       de +8 a −8 y la entrada arrancaba desde el signo contrario. El reflow
       de `_place()` consolida la forma cerrada, y el segundo, tras quitar
       `--placing`, consolida la propiedad `transition` con esa forma. */
    this.root.classList.add(PLACING_CLASS);
    this._place();
    this.root.classList.remove(PLACING_CLASS);
    void this.root.offsetWidth;
    this.root.classList.add(OPEN_CLASS);
    this._sync();
    this._moveInitialFocus();
    this._emit("fab-menu:open");
    return this;
  }

  close({ restoreFocus = this.options.returnFocus } = {}) {
    if (this._destroyed || !this.isOpen) return this;

    this.isOpen = false;
    this.root.classList.remove(OPEN_CLASS);
    /* `--below` se queda durante la salida: quitarlo en el mismo fotograma
       cambiaba el `translateY` de los ítems y la lista saltaba 308 px (228 de
       252 fuera del viewport). `_place()` lo recalcula en la próxima apertura. */
    this._sync();

    /* El foco vuelve al punto de apertura; en el uso normal es el disparador,
       que es el ancla del menú. */
    const opener = this._opener;
    this._opener = null;

    if (restoreFocus) {
      const target =
        opener instanceof HTMLElement &&
        opener.isConnected &&
        opener !== document.body
          ? opener
          : this.trigger;
      target.focus({ preventScroll: true });
    } else if (
      this.root.contains(document.activeElement) &&
      document.activeElement !== this.trigger
    ) {
      /* Sin `restoreFocus` el foco no debe quedarse dentro de una lista que
         se cierra; el disparador es la excepción: `Tab` lo deja anclado para
         que el navegador continúe desde ahí. */
      document.activeElement.blur();
    }

    this._emit("fab-menu:close");
    return this;
  }

  toggle(opener = document.activeElement) {
    return this.isOpen ? this.close() : this.open(opener);
  }

  destroy() {
    if (this._destroyed) return;
    this._destroyed = true;
    this.isOpen = false;

    this.root.removeEventListener("click", this._onClick);
    document.removeEventListener("keydown", this._onKeydown);
    document.removeEventListener("click", this._onDocumentClick);

    cancelFocusFrame(this);
    this.root.classList.remove(OPEN_CLASS);
    this.root.classList.remove(BELOW_CLASS);
    this.list.inert = false;
    this.trigger.setAttribute("aria-expanded", "false");
    this._opener = null;
    instances.delete(this.root);
  }

  /* --- Estado ------------------------------------------------------------ */

  _sync() {
    this.trigger.setAttribute("aria-expanded", String(this.isOpen));
    this.trigger.setAttribute("aria-controls", this.id);
    if (!this.trigger.hasAttribute("aria-haspopup")) {
      this.trigger.setAttribute("aria-haspopup", "menu");
    }
    /* La lista cerrada sale del orden de tabulación y del árbol de
       accesibilidad en el mismo fotograma. `visibility` se demora lo que dura
       la salida (hasta 350 ms) y, en ese hueco, ítems ya invisibles seguían
       recibiendo `Tab`. `inert` no afecta a la pintura, así que la cascada de
       salida se sigue viendo. */
    this.list.inert = !this.isOpen;
  }

  _items() {
    return [...this.list.querySelectorAll(ITEM_SELECTOR)].filter(
      (item) => !isDisabled(item) && isVisible(item),
    );
  }

  _emit(name, item) {
    const detail = { menu: this };

    if (item) {
      detail.item = item;
      detail.value =
        item.dataset.value ?? item.textContent.trim().replace(/\s+/g, " ");
    }

    this.root.dispatchEvent(
      new CustomEvent(name, { bubbles: true, detail }),
    );
  }

  /* --- Foco -------------------------------------------------------------- */

  /* Coloca la lista: si no cabe encima del disparador, baja. */
  _place() {
    this.root.classList.remove(BELOW_CLASS);
    const rect = this.list.getBoundingClientRect();
    const edge = 8;
    if (rect.top < edge) {
      this.root.classList.add(BELOW_CLASS);
    }
    /* Forzar el cálculo de estilo: si `--below` y `--open` entran en la misma
       tarea, el navegador no registra el `translateY` del lado nuevo y la
       entrada de `--below` arranca desde el signo contrario (medido: +8 en vez
       de −8). Leer una propiedad de layout consolida el cambio. */
    void this.root.offsetWidth;
  }

  _moveInitialFocus() {
    const item = this._items()[0];

    if (!item) {
      focusWhenReady(this, this.trigger);
      return;
    }

    /* Sin `preventScroll`: si la lista desborda en una pantalla baja, el
       navegador desplaza el contenedor para que el foco quede visible. */
    focusWhenReady(this, item, { preventScroll: false });
  }

  _moveWithArrow(event) {
    const { key } = event;
    if (
      key !== "ArrowDown" &&
      key !== "ArrowUp" &&
      key !== "Home" &&
      key !== "End"
    ) {
      return;
    }

    /* No interceptar atajos del navegador o del sistema. */
    if (event.altKey || event.ctrlKey || event.metaKey) {
      return;
    }

    const active = document.activeElement;
    if (!(active instanceof HTMLElement) || !this.list.contains(active)) {
      return;
    }

    const items = this._items();
    const index = items.indexOf(active);
    if (index === -1) return;

    let next;
    if (key === "ArrowDown") {
      next = (index + 1) % items.length;
    } else if (key === "ArrowUp") {
      next = (index - 1 + items.length) % items.length;
    } else if (key === "Home") {
      next = 0;
    } else {
      next = items.length - 1;
    }

    event.preventDefault();
    items[next]?.focus();
  }

  /* --- Eventos ----------------------------------------------------------- */

  _onClick(event) {
    const target = event.target;
    if (!(target instanceof Element)) return;

    const trigger = target.closest(TRIGGER_SELECTOR);
    if (trigger && this.root.contains(trigger)) {
      this.toggle(trigger);
      return;
    }

    const item = target.closest(ITEM_SELECTOR);
    if (!item || !this.list.contains(item) || isDisabled(item)) return;

    /* Un consumidor puede cancelar la selección antes de que llegue aquí. */
    if (event.defaultPrevented) return;

    if (this.options.closeOnSelect) {
      this.close();
    }
    this._emit("fab-menu:select", item);
  }

  _onDocumentClick(event) {
    if (!this.isOpen) return;

    const target = event.target;
    if (target instanceof Node && this.root.contains(target)) return;

    /* El clic ya movió el foco a otro sitio: no lo devolvemos al disparador. */
    this.close({ restoreFocus: false });
  }

  _onKeydown(event) {
    if (this._destroyed) return;

    if (event.key === "Escape" && this.isOpen) {
      event.preventDefault();
      this.close();
      return;
    }

    /* APG: `Tab` sale del menú y sigue el orden de tabulación. El foco se
       ancla en el disparador antes del desplazamiento por defecto: la lista
       queda `inert` al cerrar y, sin el ancla, el navegador enfocaba un ítem
       que dejaba de verse y terminaba devolviendo el foco a `body`. */
    if (event.key === "Tab" && this.isOpen) {
      this.trigger.focus({ preventScroll: true });
      this.close({ restoreFocus: false });
      return;
    }

    if (!this.isOpen) {
      /* Flechas sobre el disparador: patrón de botón de menú. */
      if (
        document.activeElement === this.trigger &&
        (event.key === "ArrowDown" || event.key === "ArrowUp")
      ) {
        event.preventDefault();
        this.open(this.trigger);
      }
      return;
    }

    this._moveWithArrow(event);
  }
}

/**
 * Inicializa (o devuelve) la instancia de un FAB menu.
 * @param {HTMLElement | null} root
 * @param {ConstructorParameters<typeof FabMenu>[1]} [options]
 * @returns {FabMenu | null}
 */
export function initFabMenu(root, options) {
  if (!root) return null;
  const existing = instances.get(root);
  if (existing) return existing;

  return new FabMenu(root, options);
}

/**
 * Inicializa todos los FAB menus de un ámbito (el documento por defecto).
 * @param {ParentNode} [scope]
 * @returns {FabMenu[]}
 */
export function initFabMenus(scope = document) {
  return [...scope.querySelectorAll("[data-fab-menu]")]
    .map((root) => {
      try {
        return initFabMenu(root);
      } catch (error) {
        /* Un menú mal formado no debe impedir que se inicialicen los demás. */
        console.error("[fab-menu]", error);
        return null;
      }
    })
    .filter(Boolean);
}

if (typeof document !== "undefined" && !globalThis.__M3_MANUAL_INIT__) {
  const boot = () => initFabMenus();
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot, { once: true });
  } else {
    boot();
  }
}
