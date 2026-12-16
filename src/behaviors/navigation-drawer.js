/**
 * Navigation drawer — comportamiento del modal (ESM, sin dependencias).
 *
 * El CSS dibuja y anima; este módulo aporta lo que el navegador no resuelve
 * para un diálogo propio: foco inicial, trampa de foco, Esc, retorno del foco
 * al disparador, cierre por scrim o por selección de destino, `inert` cuando
 * está cerrado y flechas entre destinos.
 *
 * Contrato de markup (ver docs/navigation-drawer.md):
 *
 *   <div id="nav" class="m3-navigation-drawer-container"
 *        data-navigation-drawer>
 *     <div class="m3-navigation-drawer__scrim"
 *          data-navigation-drawer-scrim aria-hidden="true"></div>
 *     <div class="m3-navigation-drawer m3-navigation-drawer--modal"
 *          role="dialog" aria-modal="true" aria-labelledby="…" tabindex="-1">
 *       …
 *     </div>
 *   </div>
 *
 *   <button type="button" data-navigation-drawer-toggle="nav">Menú</button>
 *
 * El módulo se autoinicializa sobre los `[data-navigation-drawer]` que existan
 * al cargarse. También se puede instanciar a mano con
 * `initNavigationDrawer(root, options)`.
 */

import {
  cancelFocusFrame,
  closeOthers,
  focusWhenReady,
  focusable,
  lockScroll,
  syncToggles,
  trapTab,
  unlockScroll,
} from "./_shared.js";

const OPEN_CLASS = "m3-navigation-drawer-container--open";
const TOGGLE_ATTR = "data-navigation-drawer-toggle";

const instances = new Map();

export class NavigationDrawer {
  /**
   * @param {HTMLElement} root Contenedor con `data-navigation-drawer`.
   * @param {object} [options]
   * @param {string | null} [options.initialFocus] Selector del primer elemento
   *   enfocado. `"self"` enfoca el panel. Por defecto, el primer destino
   *   (regla de M3).
   * @param {boolean} [options.returnFocus=true] Devuelve el foco al disparador.
   * @param {boolean} [options.closeOnNavigate=true] Cierra al elegir destino.
   * @param {boolean} [options.lockScroll=true] Bloquea el scroll de la página.
   */
  constructor(root, options = {}) {
    if (!(root instanceof HTMLElement)) {
      throw new TypeError("NavigationDrawer necesita un elemento raíz.");
    }

    /* Reinstanciar el mismo panel devuelve el existente: si no, se
       duplicarían los listeners globales. */
    const existing = instances.get(root);
    if (existing) return existing;

    const dialog = root.matches('[role="dialog"]')
      ? root
      : root.querySelector('[role="dialog"]');

    if (!dialog) {
      throw new Error(
        "NavigationDrawer: falta el contenedor [role='dialog'] dentro del root.",
      );
    }

    this.root = root;
    this.dialog = dialog;
    this.scrim =
      root.querySelector("[data-navigation-drawer-scrim]") ||
      root.querySelector(".m3-navigation-drawer__scrim");

    if (!this.dialog.hasAttribute("tabindex")) {
      this.dialog.setAttribute("tabindex", "-1");
    }

    if (!root.id) {
      root.id = `m3-navigation-drawer-${instances.size + 1}`;
    }
    this.id = root.id;

    this.options = {
      initialFocus: null,
      returnFocus: true,
      closeOnNavigate: true,
      lockScroll: true,
      ...options,
    };

    if (root.dataset.navigationDrawerLockScroll === "false") {
      this.options.lockScroll = false;
    }
    if (root.dataset.navigationDrawerCloseOnNavigate === "false") {
      this.options.closeOnNavigate = false;
    }
    if (root.dataset.navigationDrawerInitialFocus) {
      this.options.initialFocus = root.dataset.navigationDrawerInitialFocus;
    }

    this.isOpen = root.classList.contains(OPEN_CLASS);
    this._opener = null;
    this._scrollLocked = false;
    this._focusFrame = null;
    this._destroyed = false;

    this._onDocumentClick = this._onDocumentClick.bind(this);
    this._onKeydown = this._onKeydown.bind(this);
    this._onDialogClick = this._onDialogClick.bind(this);
    this._onScrimClick = () => this.close();

    document.addEventListener("click", this._onDocumentClick);
    document.addEventListener("keydown", this._onKeydown);
    this.scrim?.addEventListener("click", this._onScrimClick);
    this.dialog.addEventListener("click", this._onDialogClick);

    this._syncOpenState();
    this._syncToggles();

    /* Un drawer que nace abierto (demo o HTML estático) también bloquea el
       scroll y reclama el foco inicial, como si se hubiera abierto con la API. */
    if (this.isOpen) {
      this._lockScroll();
      this._moveInitialFocus();
    }

    instances.set(root, this);
  }

  /* --- API pública ------------------------------------------------------- */

  open(opener = document.activeElement) {
    if (this._destroyed || this.isOpen) return this;

    /* Solo un drawer modal abierto a la vez: abrir otro cierra el anterior
       sin devolverle el foco (el nuevo panel lo reclamará). */
    closeOthers(instances, this);

    this._opener = opener instanceof HTMLElement ? opener : null;
    this.isOpen = true;
    this.root.classList.add(OPEN_CLASS);
    this._syncOpenState();
    this._syncToggles();
    this._lockScroll();

    this._moveInitialFocus();
    this._emit("navigation-drawer:open");
    return this;
  }

  close({ restoreFocus = this.options.returnFocus } = {}) {
    if (this._destroyed || !this.isOpen) return this;

    this.isOpen = false;
    this.root.classList.remove(OPEN_CLASS);
    this._syncToggles();
    this._unlockScroll();

    const opener = this._opener;
    this._opener = null;

    if (restoreFocus && opener?.isConnected) {
      opener.focus({ preventScroll: true });
    } else if (this.dialog.contains(document.activeElement)) {
      document.activeElement.blur();
    }

    /* Después de mover el foco: `inert` lo expulsaría de todos modos. */
    this._syncOpenState();
    this._emit("navigation-drawer:close");
    return this;
  }

  toggle(opener = document.activeElement) {
    return this.isOpen ? this.close() : this.open(opener);
  }

  destroy() {
    if (this._destroyed) return;
    this._destroyed = true;
    this.isOpen = false;

    document.removeEventListener("click", this._onDocumentClick);
    document.removeEventListener("keydown", this._onKeydown);
    this.scrim?.removeEventListener("click", this._onScrimClick);
    this.dialog.removeEventListener("click", this._onDialogClick);

    cancelFocusFrame(this);
    this._unlockScroll();
    this.root.classList.remove(OPEN_CLASS);
    this.root.removeAttribute("inert");
    this.root.removeAttribute("aria-hidden");
    this._opener = null;
    syncToggles(TOGGLE_ATTR, this.id, false);
    instances.delete(this.root);
  }

  /* --- Estado ------------------------------------------------------------ */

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

  _syncOpenState() {
    if (this.isOpen) {
      this.root.removeAttribute("inert");
      this.root.removeAttribute("aria-hidden");
    } else {
      this.root.setAttribute("inert", "");
      this.root.setAttribute("aria-hidden", "true");
    }
  }

  _syncToggles() {
    const toggles = syncToggles(TOGGLE_ATTR, this.id, this.isOpen);
    /* Un drawer que nace abierto usa su disparador como punto de retorno. */
    if (this.isOpen && !this._opener && toggles.length > 0) {
      this._opener = toggles[0];
    }
  }

  _emit(name) {
    this.root.dispatchEvent(
      new CustomEvent(name, { bubbles: true, detail: { drawer: this } }),
    );
  }

  /* --- Foco -------------------------------------------------------------- */

  _focusable() {
    return focusable(this.dialog);
  }

  _moveInitialFocus() {
    const { initialFocus } = this.options;
    const preferred =
      initialFocus === "self"
        ? this.dialog
        : initialFocus
          ? this.dialog.querySelector(initialFocus)
          : null;
    const target = preferred || this._focusable()[0] || this.dialog;

    /* Si el navegador aún no considera visible el panel en el mismo frame,
       el helper reintenta en el siguiente. */
    focusWhenReady(this, target);
  }

  _trapTab(event) {
    trapTab(this.dialog, event);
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
    if (!(active instanceof HTMLElement) || !this.dialog.contains(active)) {
      return;
    }

    /* No interceptar flechas dentro de un campo de texto. */
    if (
      active.matches("input, textarea, select") ||
      active.isContentEditable
    ) {
      return;
    }

    const list = this._focusable();
    const index = list.indexOf(active);
    if (index === -1) return;

    event.preventDefault();

    if (key === "Home") {
      list[0]?.focus({ preventScroll: true });
      return;
    }
    if (key === "End") {
      list[list.length - 1]?.focus({ preventScroll: true });
      return;
    }

    const delta = key === "ArrowDown" ? 1 : -1;
    const next = (index + delta + list.length) % list.length;
    list[next]?.focus({ preventScroll: true });
  }

  /* --- Eventos ----------------------------------------------------------- */

  _onDocumentClick(event) {
    const target = event.target;
    if (!(target instanceof Element)) return;

    const toggle = target.closest(`[${TOGGLE_ATTR}]`);
    if (toggle && toggle.getAttribute(TOGGLE_ATTR) === this.id) {
      this.toggle(toggle);
    }
  }

  _onDialogClick(event) {
    const target = event.target;
    if (!(target instanceof Element)) return;

    if (target.closest("[data-navigation-drawer-close]")) {
      this.close();
      return;
    }

    if (!this.options.closeOnNavigate) return;

    const link = target.closest("a[href]");
    if (!link) return;

    /* Abrir en otra pestaña, descargar o usar un modificador no selecciona el
       destino dentro de esta página: el drawer se queda abierto. */
    if (
      event.defaultPrevented ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey ||
      link.hasAttribute("download") ||
      (link.target && link.target !== "_self")
    ) {
      return;
    }

    /* Navegación real: el foco no vuelve al disparador, lo decide la página
       destino (o el router). Esc y el scrim sí lo devuelven. */
    this.close({ restoreFocus: false });
  }

  _onKeydown(event) {
    if (!this.isOpen || this._destroyed) return;

    if (event.key === "Escape") {
      event.preventDefault();
      this.close();
      return;
    }

    if (event.key === "Tab") {
      this._trapTab(event);
      return;
    }

    this._moveWithArrow(event);
  }
}

/**
 * Inicializa (o devuelve) la instancia de un drawer.
 * @param {HTMLElement | null} root
 * @param {ConstructorParameters<typeof NavigationDrawer>[1]} [options]
 * @returns {NavigationDrawer | null}
 */
export function initNavigationDrawer(root, options) {
  if (!root) return null;
  const existing = instances.get(root);
  if (existing) return existing;

  return new NavigationDrawer(root, options);
}

/**
 * Inicializa todos los drawers de un ámbito (el documento por defecto).
 * @param {ParentNode} [scope]
 * @returns {NavigationDrawer[]}
 */
export function initNavigationDrawers(scope = document) {
  return [...scope.querySelectorAll("[data-navigation-drawer]")]
    .map((root) => {
      try {
        return initNavigationDrawer(root);
      } catch (error) {
        /* Un drawer mal formado no debe impedir que se inicialicen los demás. */
        console.error("[navigation-drawer]", error);
        return null;
      }
    })
    .filter(Boolean);
}

if (typeof document !== "undefined" && !globalThis.__M3_MANUAL_INIT__) {
  const boot = () => initNavigationDrawers();
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot, { once: true });
  } else {
    boot();
  }
}
