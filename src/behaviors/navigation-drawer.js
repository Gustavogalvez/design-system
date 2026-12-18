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
  inertBackground,
  isTopLayer,
  lockScroll,
  popLayer,
  pushLayer,
  releaseBackground,
  syncToggles,
  trapTab,
  unlockScroll,
} from "./_shared.js";

const OPEN_CLASS = "m3-navigation-drawer-container--open";
const CLOSED_CLASS = "m3-navigation-drawer--closed";
const TOGGLE_ATTR = "data-navigation-drawer-toggle";
const DISMISSIBLE_TOGGLE_ATTR = "data-navigation-drawer-dismissible-toggle";
const DISMISSIBLE_SELECTOR =
  ".m3-navigation-drawer--dismissible, [data-navigation-drawer-dismissible]";

export function shouldDismissSwipe({
  deltaX = 0,
  deltaY = 0,
  rtl = false,
  threshold = 64,
} = {}) {
  return (
    (rtl ? deltaX : -deltaX) >= threshold &&
    Math.abs(deltaX) >= Math.abs(deltaY) * 1.25
  );
}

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
    const isDismissible = !dialog && root.matches(DISMISSIBLE_SELECTOR);

    if (!dialog && !isDismissible) {
      throw new Error(
        "NavigationDrawer: falta el contenedor [role='dialog'] dentro del root.",
      );
    }

    this.root = root;
    this.isDismissible = isDismissible;
    this.dialog = dialog || root;
    this.scrim = isDismissible
      ? null
      : root.querySelector("[data-navigation-drawer-scrim]") ||
        root.querySelector(".m3-navigation-drawer__scrim");

    if (!isDismissible && !this.dialog.hasAttribute("tabindex")) {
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
      swipeToClose: true,
      isolateBackground: true,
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
    if (root.dataset.navigationDrawerSwipe === "false") {
      this.options.swipeToClose = false;
    }
    if (root.dataset.navigationDrawerIsolateBackground === "false") {
      this.options.isolateBackground = false;
    }

    this._hadClosedClass = root.classList.contains(CLOSED_CLASS);
    this.isOpen = isDismissible
      ? !this._hadClosedClass
      : root.classList.contains(OPEN_CLASS);
    if (isDismissible) root.classList.toggle(CLOSED_CLASS, !this.isOpen);
    this._opener = null;
    this._scrollLocked = false;
    this._focusFrame = null;
    this._destroyed = false;
    this._isolated = [];
    this._swipe = null;
    this._suppressClick = false;

    this._onDocumentClick = this._onDocumentClick.bind(this);
    this._onKeydown = this._onKeydown.bind(this);
    this._onDialogClick = this._onDialogClick.bind(this);
    this._onPointerDown = this._onPointerDown.bind(this);
    this._onPointerUp = this._onPointerUp.bind(this);
    this._onPointerCancel = this._onPointerCancel.bind(this);
    this._onScrimClick = () => this.close();

    document.addEventListener("click", this._onDocumentClick);
    document.addEventListener("keydown", this._onKeydown);
    this.scrim?.addEventListener("click", this._onScrimClick);
    this.dialog.addEventListener("click", this._onDialogClick);
    if (!isDismissible) {
      this.dialog.addEventListener("pointerdown", this._onPointerDown);
      this.dialog.addEventListener("pointerup", this._onPointerUp);
      this.dialog.addEventListener("pointercancel", this._onPointerCancel);
    }

    this._syncOpenState();
    this._syncToggles();
    if (this.isOpen) pushLayer(this.root);

    if (this.isOpen && !isDismissible) {
      this._lockScroll();
      this._isolateBackground();
      this._moveInitialFocus();
    }

    instances.set(root, this);
  }

  /* --- API pública ------------------------------------------------------- */

  open(opener = document.activeElement) {
    if (this._destroyed || this.isOpen) return this;

    if (!this.isDismissible) {
      closeOthers(instances, this, (o) => o.isOpen && !o.isDismissible);
    }

    this._opener = opener instanceof HTMLElement ? opener : null;
    this.isOpen = true;
    if (this.isDismissible) {
      this.root.classList.remove(CLOSED_CLASS);
    } else {
      this.root.classList.add(OPEN_CLASS);
    }
    this._syncOpenState();
    this._syncToggles();
    pushLayer(this.root);

    if (!this.isDismissible) {
      this._lockScroll();
      this._isolateBackground();
      this._moveInitialFocus();
    }

    this._emit("navigation-drawer:open");
    return this;
  }

  close({ restoreFocus = this.options.returnFocus } = {}) {
    if (this._destroyed || !this.isOpen) return this;

    this.isOpen = false;
    popLayer(this.root);
    if (this.isDismissible) {
      this.root.classList.add(CLOSED_CLASS);
    } else {
      this.root.classList.remove(OPEN_CLASS);
    }
    this._syncToggles();
    if (!this.isDismissible) this._unlockScroll();

    const opener = this._opener;
    this._opener = null;

    if (!this.isDismissible) this._releaseBackground();

    if (restoreFocus && opener?.isConnected) {
      opener.focus({ preventScroll: true });
    } else if (this.dialog.contains(document.activeElement)) {
      if (this.isDismissible && restoreFocus) {
        this._dismissibleToggles()[0]?.focus({ preventScroll: true });
      } else {
        /* Sin retorno de foco el panel queda `inert`/aria-hidden: no se deja el
           foco atrapado en un control de un contenedor cerrado. */
        document.activeElement.blur();
      }
    }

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
    popLayer(this.root);

    document.removeEventListener("click", this._onDocumentClick);
    document.removeEventListener("keydown", this._onKeydown);
    this.scrim?.removeEventListener("click", this._onScrimClick);
    this.dialog.removeEventListener("click", this._onDialogClick);
    if (!this.isDismissible) {
      this.dialog.removeEventListener("pointerdown", this._onPointerDown);
      this.dialog.removeEventListener("pointerup", this._onPointerUp);
      this.dialog.removeEventListener("pointercancel", this._onPointerCancel);
    }

    cancelFocusFrame(this);
    this._unlockScroll();
    this._releaseBackground();
    this.root.classList.remove(OPEN_CLASS);
    if (this.isDismissible) {
      this.isOpen = !this._hadClosedClass;
      this.root.classList.toggle(CLOSED_CLASS, this._hadClosedClass);
      this._syncOpenState();
    } else {
      this.isOpen = false;
      this.root.removeAttribute("inert");
      this.root.removeAttribute("aria-hidden");
    }
    this._syncToggles();
    this._opener = null;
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

  _dismissibleToggles() {
    const attr = DISMISSIBLE_TOGGLE_ATTR;
    return [...this.root.ownerDocument.querySelectorAll(`[${attr}]`)].filter(
      (toggle) => toggle.getAttribute(attr) === this.id,
    );
  }

  _syncToggles() {
    const toggles = this.isDismissible
      ? this._dismissibleToggles()
      : syncToggles(TOGGLE_ATTR, this.id, this.isOpen);
    if (this.isDismissible) {
      for (const toggle of toggles) {
        toggle.setAttribute("aria-controls", this.id);
        toggle.setAttribute("aria-expanded", String(this.isOpen));
      }
    }
    if (this.isOpen && !this._opener && toggles.length > 0) {
      this._opener = toggles[0];
    }
  }

  _isolateBackground() {
    if (this.isDismissible || !this.options.isolateBackground || this._isolated.length) return;
    this._isolated = inertBackground(this.root);
  }

  _releaseBackground() {
    releaseBackground(this._isolated);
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

    if (this.isDismissible) {
      const toggle = target.closest(`[${DISMISSIBLE_TOGGLE_ATTR}]`);
      if (toggle && toggle.getAttribute(DISMISSIBLE_TOGGLE_ATTR) === this.id) {
        this.toggle(toggle);
      }
      return;
    }

    const toggle = target.closest(`[${TOGGLE_ATTR}]`);
    if (toggle && toggle.getAttribute(TOGGLE_ATTR) === this.id) {
      this.toggle(toggle);
    }
  }

  _onDialogClick(event) {
    const target = event.target;
    if (!(target instanceof Element)) return;

    if (this._suppressClick) {
      event.preventDefault();
      event.stopPropagation();
      this._suppressClick = false;
      return;
    }

    if (target.closest("[data-navigation-drawer-close]")) {
      this.close();
      return;
    }

    if (this.isDismissible) return;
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

  _onPointerDown(event) {
    if (
      this.isDismissible ||
      !this.isOpen ||
      !this.options.swipeToClose ||
      event.pointerType === "mouse" ||
      event.isPrimary === false
    ) {
      return;
    }
    this._swipe = [event.pointerId, event.clientX, event.clientY];
  }

  _onPointerUp(event) {
    const swipe = this._swipe;
    if (!swipe || event.pointerId !== swipe[0]) return;
    this._swipe = null;
    if (!this.isOpen) return;
    const rtl = getComputedStyle(this.dialog).direction === "rtl";
    if (
      !shouldDismissSwipe({
        deltaX: event.clientX - swipe[1],
        deltaY: event.clientY - swipe[2],
        rtl,
      })
    ) {
      return;
    }
    this._suppressClick = true;
    window.setTimeout(() => (this._suppressClick = false), 0);
    this.close();
  }

  _onPointerCancel() {
    this._swipe = null;
  }

  _onKeydown(event) {
    if (!this.isOpen || this._destroyed || event.defaultPrevented) return;
    if (!isTopLayer(this.root)) return;

    if (this.isDismissible && !this.dialog.contains(document.activeElement)) {
      return;
    }

    if (event.key === "Escape") {
      if (event.altKey || event.ctrlKey || event.metaKey) return;
      event.preventDefault();
      this.close();
      return;
    }

    if (event.key === "Tab") {
      if (!this.isDismissible) this._trapTab(event);
      return;
    }

    if (
      event.key === " " &&
      !event.repeat &&
      !event.altKey &&
      !event.ctrlKey &&
      !event.metaKey
    ) {
      const active = document.activeElement;
      if (
        active instanceof HTMLElement &&
        this.dialog.contains(active) &&
        active.matches("a[href]") &&
        !(active instanceof HTMLButtonElement)
      ) {
        event.preventDefault();
        active.click();
        return;
      }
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
  const roots = [];
  if (
    typeof Element !== "undefined" &&
    scope instanceof Element &&
    scope.matches(
      "[data-navigation-drawer], .m3-navigation-drawer--dismissible",
    )
  ) {
    roots.push(scope);
  }
  roots.push(
    ...scope.querySelectorAll(
      "[data-navigation-drawer], .m3-navigation-drawer--dismissible",
    ),
  );
  return roots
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
