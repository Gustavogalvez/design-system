/**
 * Side sheet — comportamiento del modal (ESM, sin dependencias).
 *
 * El CSS dibuja y anima la hoja; este módulo aporta lo que el navegador no
 * resuelve para un diálogo propio: foco inicial, trampa de foco, Esc, clic en
 * el scrim, retorno del foco al disparador, bloqueo del scroll, `inert` del
 * fondo mientras está abierta e `inert` de la raíz mientras está cerrada.
 *
 * Contrato de markup (ver docs/side-sheet.md):
 *
 *   <div id="sheet" class="m3-side-sheet-container" data-side-sheet>
 *     <div class="m3-side-sheet__scrim"
 *          data-side-sheet-scrim aria-hidden="true"></div>
 *     <div class="m3-side-sheet m3-side-sheet--modal"
 *          role="dialog" aria-modal="true" aria-labelledby="…" tabindex="-1">
 *       …
 *     </div>
 *   </div>
 *
 *   <button type="button" data-side-sheet-toggle="sheet">Abrir hoja</button>
 *
 * El módulo se autoinicializa sobre los `[data-side-sheet]` que existan al
 * cargarse. También se puede instanciar a mano con `initSideSheet(root)`.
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

const OPEN_CLASS = "m3-side-sheet-container--open";
const CLOSING_CLASS = "m3-side-sheet-container--closing";
const TOGGLE_ATTR = "data-side-sheet-toggle";
/* La salida del panel dura 500 ms (`spatial-default`): hasta que termina, la
 * hoja sigue visible y debe seguir bloqueando el puntero, así que `inert` se
 * aplica con este margen. */
const EXIT_INERT_MS = 520;

const instances = new Map();

export class SideSheet {
  /**
   * @param {HTMLElement} root Contenedor con `data-side-sheet`.
   * @param {object} [options]
   * @param {string | null} [options.initialFocus] Selector del primer elemento
   *   enfocado. Por defecto, el primer elemento enfocable (el cierre).
   * @param {boolean} [options.returnFocus=true] Devuelve el foco al disparador.
   * @param {boolean} [options.lockScroll=true] Bloquea el scroll de la página.
   */
  constructor(root, options = {}) {
    if (!(root instanceof HTMLElement)) {
      throw new TypeError("SideSheet necesita un elemento raíz.");
    }

    /* Reinstanciar la misma hoja devuelve la existente: si no, se duplicarían
       los listeners globales. */
    const existing = instances.get(root);
    if (existing) return existing;

    const dialog = root.matches('[role="dialog"]')
      ? root
      : root.querySelector('[role="dialog"]');

    if (!dialog) {
      throw new Error(
        "SideSheet: falta el panel [role='dialog'] dentro del root.",
      );
    }

    this.root = root;
    this.dialog = dialog;
    this.scrim =
      root.querySelector("[data-side-sheet-scrim]") ||
      root.querySelector(".m3-side-sheet__scrim");

    if (!this.dialog.hasAttribute("tabindex")) {
      this.dialog.setAttribute("tabindex", "-1");
    }

    if (!root.id) {
      root.id = `m3-side-sheet-${instances.size + 1}`;
    }
    this.id = root.id;

    this.options = {
      initialFocus: null,
      returnFocus: true,
      lockScroll: true,
      ...options,
    };

    if (root.dataset.sideSheetLockScroll === "false") {
      this.options.lockScroll = false;
    }
    if (root.dataset.sideSheetInitialFocus) {
      this.options.initialFocus = root.dataset.sideSheetInitialFocus;
    }

    this.isOpen = root.classList.contains(OPEN_CLASS);
    this._opener = null;
    this._scrollLocked = false;
    this._focusFrame = null;
    this._inertedBackground = [];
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

    /* Una hoja que nace abierta (demo o HTML estático) también reclama el foco
       y el bloqueo de scroll, como si se hubiera abierto con la API. */
    if (this.isOpen) {
      pushLayer(this.root);
      this._inertBackground();
      this._lockScroll();
      this._moveInitialFocus();
    }

    instances.set(root, this);
  }

  /* --- API pública ------------------------------------------------------- */

  open(opener = document.activeElement) {
    if (this._destroyed || this.isOpen) return this;

    /* Solo una hoja modal abierta a la vez: abrir otra cierra la anterior sin
       devolverle el foco (la nueva lo reclamará). */
    closeOthers(instances, this);

    this._opener = opener instanceof HTMLElement ? opener : null;
    this.isOpen = true;
    this.root.classList.add(OPEN_CLASS);
    clearTimeout(this._inertTimer);
    this.root.classList.remove(CLOSING_CLASS);
    this._syncOpenState();
    this._syncToggles();
    pushLayer(this.root);
    this._inertBackground();
    this._lockScroll();

    this._moveInitialFocus();
    this._emit("side-sheet:open");
    return this;
  }

  close({ restoreFocus = this.options.returnFocus } = {}) {
    if (this._destroyed || !this.isOpen) return this;

    this.isOpen = false;
    this.root.classList.remove(OPEN_CLASS);
    popLayer(this.root);
    /* El contenedor sigue bloqueando el puntero mientras la hoja se ve. */
    this.root.classList.add(CLOSING_CLASS);
    this._syncToggles();
    this._restoreBackground();
    this._unlockScroll();

    const opener = this._opener;
    this._opener = null;

    if (restoreFocus && opener?.isConnected) {
      opener.focus({ preventScroll: true });
    } else if (this.dialog.contains(document.activeElement)) {
      document.activeElement.blur();
    }

    /* El foco ya salió. `inert` se aplica al terminar la salida: además de
       quitar el foco, bloquea el puntero, y aplicarlo ahora dejaba pasar los
       clics a través de una hoja todavía visible (medido: a los 45 ms un clic
       activaba el botón de debajo). */
    clearTimeout(this._inertTimer);
    this._inertTimer = setTimeout(() => {
      this.root.classList.remove(CLOSING_CLASS);
      if (!this.isOpen) this._syncOpenState();
    }, EXIT_INERT_MS);
    this._emit("side-sheet:close");
    return this;
  }

  toggle(opener = document.activeElement) {
    return this.isOpen ? this.close() : this.open(opener);
  }

  destroy() {
    if (this._destroyed) return;
    this._destroyed = true;
    this.isOpen = false;
    popLayer(this.root);
    clearTimeout(this._inertTimer);

    document.removeEventListener("click", this._onDocumentClick);
    document.removeEventListener("keydown", this._onKeydown);
    this.scrim?.removeEventListener("click", this._onScrimClick);
    this.dialog.removeEventListener("click", this._onDialogClick);

    cancelFocusFrame(this);
    this._restoreBackground();
    this._unlockScroll();
    this.root.classList.remove(OPEN_CLASS);
    /* Si se destruye a mitad de la salida, `--closing` dejaba el contenedor
     * bloqueando el puntero para siempre: la página dejaba de responder. */
    this.root.classList.remove(CLOSING_CLASS);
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
    /* Una hoja que nace abierta usa su disparador como punto de retorno. */
    if (this.isOpen && !this._opener && toggles.length > 0) {
      this._opener = toggles[0];
    }
  }

  /* La modal bloquea el resto de la app: además de `aria-modal` y la trampa
     de foco, los hermanos de cada nivel hasta <body> quedan `inert` mientras
     está abierta. El contador compartido en _shared permite overlays apilados
     y se restaura antes de devolver el foco al disparador. */
  _inertBackground() {
    if (this._inertedBackground.length > 0) return;
    this._inertedBackground = inertBackground(this.root);
  }

  _restoreBackground() {
    releaseBackground(this._inertedBackground);
  }

  _emit(name) {
    this.root.dispatchEvent(
      new CustomEvent(name, { bubbles: true, detail: { sheet: this } }),
    );
  }

  /* --- Foco -------------------------------------------------------------- */

  _focusable() {
    return focusable(this.dialog);
  }

  _moveInitialFocus() {
    const preferred = this.options.initialFocus
      ? this.dialog.querySelector(this.options.initialFocus)
      : null;
    const target = preferred || this._focusable()[0] || this.dialog;

    /* Si el navegador aún no considera visible el panel en el mismo frame,
       el helper reintenta en el siguiente. */
    focusWhenReady(this, target);
  }

  _trapTab(event) {
    trapTab(this.dialog, event);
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

    if (target.closest("[data-side-sheet-close]")) {
      this.close();
    }
  }

  _onKeydown(event) {
    if (!this.isOpen || this._destroyed || event.defaultPrevented) return;
    if (!isTopLayer(this.root)) return;

    if (event.key === "Escape") {
      event.preventDefault();
      this.close();
      return;
    }

    if (event.key === "Tab") {
      this._trapTab(event);
    }
  }
}

/**
 * Inicializa (o devuelve) la instancia de una hoja.
 * @param {HTMLElement | null} root
 * @param {ConstructorParameters<typeof SideSheet>[1]} [options]
 * @returns {SideSheet | null}
 */
export function initSideSheet(root, options) {
  if (!root) return null;
  const existing = instances.get(root);
  if (existing) return existing;

  return new SideSheet(root, options);
}

/**
 * Inicializa todas las hojas de un ámbito (el documento por defecto).
 * @param {ParentNode} [scope]
 * @returns {SideSheet[]}
 */
export function initSideSheets(scope = document) {
  const roots = [];
  if (
    typeof Element !== "undefined" &&
    scope instanceof Element &&
    scope.matches("[data-side-sheet]")
  ) {
    roots.push(scope);
  }
  roots.push(...scope.querySelectorAll("[data-side-sheet]"));
  return roots
    .map((root) => {
      try {
        return initSideSheet(root);
      } catch (error) {
        /* Una hoja mal formada no debe impedir que se inicialicen las demás. */
        console.error("[side-sheet]", error);
        return null;
      }
    })
    .filter(Boolean);
}

if (typeof document !== "undefined" && !globalThis.__M3_MANUAL_INIT__) {
  const boot = () => initSideSheets();
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot, { once: true });
  } else {
    boot();
  }
}
