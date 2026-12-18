/**
 * Bottom sheet — comportamiento del modal (ESM, sin dependencias).
 *
 * El CSS dibuja y anima; este módulo resuelve lo que el navegador no da hecho
 * para una hoja modal: abrir y cerrar, cierre por scrim, Esc y por el botón de
 * cierre, foco inicial, trampa de foco, devolución del foco al disparador,
 * bloqueo del scroll de la página, `inert` del fondo y de la capa cerrada, y
 * la alternancia de altura desde el handle (alternativa de un solo puntero a
 * arrastrar). Desde la posición replegada, arrastrar el handle hacia abajo
 * también cierra la hoja (swipe-to-dismiss).
 *
 * Contrato de markup (ver docs/bottom-sheet.md):
 *
 *   <div class="m3-bottom-sheet-container" id="hoja" data-bottom-sheet>
 *     <div class="m3-bottom-sheet__scrim"
 *          data-bottom-sheet-scrim aria-hidden="true"></div>
 *     <div class="m3-bottom-sheet m3-bottom-sheet--modal"
 *          role="dialog" aria-modal="true"
 *          aria-labelledby="hoja-titulo" tabindex="-1">
 *       <button class="m3-bottom-sheet__handle" type="button"
 *               data-bottom-sheet-handle aria-label="Cambiar altura">
 *         <span class="m3-bottom-sheet__handle-bar"></span>
 *       </button>
 *       <div class="m3-bottom-sheet__header">
 *         <h2 class="m3-bottom-sheet__headline" id="hoja-titulo">…</h2>
 *         <button class="m3-bottom-sheet__close" type="button"
 *                 data-bottom-sheet-close aria-label="Cerrar">…</button>
 *       </div>
 *       <div class="m3-bottom-sheet__content">…</div>
 *     </div>
 *   </div>
 *
 *   <button type="button" data-bottom-sheet-toggle="hoja">Abrir</button>
 *
 * `data-bottom-sheet-close` cierra desde cualquier descendiente de la hoja.
 * El módulo se autoinicializa sobre los `[data-bottom-sheet]` que existan al
 * cargarse; también se puede instanciar a mano con `initBottomSheet(root)`.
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

const OPEN_CLASS = "m3-bottom-sheet-container--open";
const EXPANDED_CLASS = "m3-bottom-sheet--expanded";
const DRAGGING_CLASS = "m3-bottom-sheet--dragging";
const TOGGLE_ATTR = "data-bottom-sheet-toggle";
/* Margen sobre la salida de 500 ms (`--md-sys-motion-duration-long`) para
   limpiar la altura inline que conserva el swipe-to-dismiss al salir. */
const EXIT_CLEANUP_MS = 520;

const instances = new Map();

function hasAccessibleName(element) {
  if (!element) return false;
  return Boolean(
    element.getAttribute("aria-label") ||
      element.getAttribute("aria-labelledby") ||
      element.textContent.trim(),
  );
}

export class BottomSheet {
  /**
   * @param {HTMLElement} root Capa con `data-bottom-sheet`.
   * @param {object} [options]
   * @param {string | null} [options.initialFocus] Selector del elemento que
   *   recibe el foco al abrir. Por defecto, el primer elemento enfocable.
   * @param {boolean} [options.returnFocus=true] Devuelve el foco al disparador.
   * @param {boolean} [options.lockScroll=true] Bloquea el scroll de la página.
   * @param {boolean} [options.returnFocusOnScrim=true] Cerrar con el scrim
   *   devuelve el foco al disparador.
   */
  constructor(root, options = {}) {
    if (!(root instanceof HTMLElement)) {
      throw new TypeError("BottomSheet necesita un elemento raíz.");
    }

    /* Reinstanciar el mismo panel devuelve el existente: si no, cada clic
       abriría y cerraría a la vez por listeners duplicados. */
    const previous = instances.get(root);
    if (previous) return previous;

    const dialog = root.matches('[role="dialog"]')
      ? root
      : root.querySelector('[role="dialog"]');

    if (!dialog) {
      throw new Error(
        "BottomSheet: falta el contenedor [role='dialog'] dentro del root.",
      );
    }

    this.root = root;
    this.dialog = dialog;
    this.scrim =
      root.querySelector("[data-bottom-sheet-scrim]") ||
      root.querySelector(".m3-bottom-sheet__scrim");

    /* Un handle <div> es decorativo (hoja estática): solo un <button> tiene
       la alternativa de un solo puntero para cambiar de altura. */
    const handle =
      dialog.querySelector("[data-bottom-sheet-handle]") ||
      dialog.querySelector(".m3-bottom-sheet__handle");
    this.handle = handle instanceof HTMLButtonElement ? handle : null;

    if (!dialog.hasAttribute("tabindex")) {
      dialog.setAttribute("tabindex", "-1");
    }
    if (!dialog.hasAttribute("aria-modal")) {
      dialog.setAttribute("aria-modal", "true");
    }

    if (!root.id) {
      root.id = `m3-bottom-sheet-${instances.size + 1}`;
    }
    this.id = root.id;

    this.options = {
      initialFocus: null,
      returnFocus: true,
      lockScroll: true,
      returnFocusOnScrim: true,
      ...options,
    };

    if (root.dataset.bottomSheetLockScroll === "false") {
      this.options.lockScroll = false;
    }
    if (root.dataset.bottomSheetReturnFocus === "false") {
      this.options.returnFocus = false;
    }
    if (root.dataset.bottomSheetInitialFocus) {
      this.options.initialFocus = root.dataset.bottomSheetInitialFocus;
    }

    this.isOpen = root.classList.contains(OPEN_CLASS);
    this._opener = null;
    this._scrollLocked = false;
    this._focusFrame = null;
    this._drag = null;
    this._dragInlineBlockSize = "";
    this._dragInlineMaxBlockSize = "";
    this._dragExitTimer = null;
    this._suppressHandleClick = false;
    this._inertedBackground = [];
    this._destroyed = false;

    if (!hasAccessibleName(dialog)) {
      console.warn(
        "[bottom-sheet] La hoja modal necesita nombre accesible: aria-labelledby al título o aria-label.",
      );
    }
    if (this.handle && !hasAccessibleName(this.handle)) {
      console.warn(
        "[bottom-sheet] El handle es un botón y necesita aria-label (por ejemplo «Cambiar altura»).",
      );
    }

    this._onDocumentClick = this._onDocumentClick.bind(this);
    this._onKeydown = this._onKeydown.bind(this);
    this._onScrimClick = this._onScrimClick.bind(this);
    this._onDialogClick = this._onDialogClick.bind(this);
    this._onHandleClick = this._onHandleClick.bind(this);
    this._onHandlePointerDown = this._onHandlePointerDown.bind(this);
    this._onHandlePointerMove = this._onHandlePointerMove.bind(this);
    this._onHandlePointerUp = this._onHandlePointerUp.bind(this);
    this._onHandlePointerCancel = this._onHandlePointerCancel.bind(this);
    this._onLostPointerCapture = this._onLostPointerCapture.bind(this);

    document.addEventListener("click", this._onDocumentClick);
    document.addEventListener("keydown", this._onKeydown);
    this.scrim?.addEventListener("click", this._onScrimClick);
    this.dialog.addEventListener("click", this._onDialogClick);
    this.handle?.addEventListener("click", this._onHandleClick);
    this.handle?.addEventListener("pointerdown", this._onHandlePointerDown);
    this.handle?.addEventListener("pointermove", this._onHandlePointerMove);
    this.handle?.addEventListener("pointerup", this._onHandlePointerUp);
    this.handle?.addEventListener("pointercancel", this._onHandlePointerCancel);
    this.handle?.addEventListener("lostpointercapture", this._onLostPointerCapture);

    this._syncOpenState();
    this._syncToggles();
    this._syncHandle();

    if (this.isOpen) {
      pushLayer(this.root);
      this._inertBackground();
      this._lockScroll();
      this._moveInitialFocus();
    }

    instances.set(root, this);
  }

  /* --- API pública ------------------------------------------------------- */

  /**
   * Abre la hoja. Solo una puede estar abierta a la vez.
   * @param {HTMLElement | null} [opener] Elemento que recupera el foco al
   *   cerrar. Por defecto, el elemento activo.
   */
  open(opener = document.activeElement) {
    if (this._destroyed || this.isOpen) return this;

    closeOthers(instances, this);

    this._opener = opener instanceof HTMLElement ? opener : null;
    this.isOpen = true;
    this._suppressHandleClick = false;
    /* Si se reabre antes de terminar la salida de un swipe, la altura inline
       conservada del gesto se descarta para no arrancar recortada. */
    if (this._dragExitTimer !== null) this._clearDragInlineSize();
    this.root.classList.add(OPEN_CLASS);
    /* La posición inicial es la replegada: M3 limita la hoja modal al 50 %
       del alto de la ventana hasta que la persona la expande. */
    this._setExpanded(false);
    this._syncOpenState();
    this._syncToggles();
    pushLayer(this.root);
    this._inertBackground();
    this._lockScroll();
    this._moveInitialFocus();
    this._emit("bottom-sheet:open");
    return this;
  }

  /**
   * Cierra la hoja.
   * @param {{ restoreFocus?: boolean }} [options]
   */
  close({ restoreFocus = this.options.returnFocus } = {}) {
    if (this._destroyed || !this.isOpen) return this;
    if (this._drag) {
      this._suppressHandleClick = true;
      this._resetDrag();
    }

    this.isOpen = false;
    this.root.classList.remove(OPEN_CLASS);
    this._syncToggles();
    popLayer(this.root);
    this._restoreBackground();
    this._unlockScroll();

    const opener = this._opener;
    this._opener = null;

    /* Primero el foco, después `inert`: `inert` lo expulsaría de todos modos
       y aria-hidden con el foco dentro dispara un aviso en consola. */
    if (restoreFocus && opener?.isConnected) {
      opener.focus({ preventScroll: true });
    } else if (this.dialog.contains(document.activeElement)) {
      document.activeElement.blur();
    }

    this._syncOpenState();
    this._emit("bottom-sheet:close");
    return this;
  }

  toggle(opener = document.activeElement) {
    return this.isOpen ? this.close() : this.open(opener);
  }

  /** @returns {boolean} */
  get isExpanded() {
    return this.dialog.classList.contains(EXPANDED_CLASS);
  }

  /**
   * Alterna entre las dos alturas preajustadas (50 % ↔ alto disponible).
   * Es la alternativa de un solo puntero que M3 exige cuando hay handle.
   * @param {boolean} [force]
   */
  toggleExpanded(force) {
    if (!this.handle) return this;
    const expanded = typeof force === "boolean" ? force : !this.isExpanded;
    this._setExpanded(expanded);
    this._emit("bottom-sheet:expand", { expanded });
    return this;
  }

  destroy() {
    if (this._destroyed) return;
    this._destroyed = true;
    this.isOpen = false;
    popLayer(this.root);

    document.removeEventListener("click", this._onDocumentClick);
    document.removeEventListener("keydown", this._onKeydown);
    this.scrim?.removeEventListener("click", this._onScrimClick);
    this.dialog.removeEventListener("click", this._onDialogClick);
    this.handle?.removeEventListener("click", this._onHandleClick);
    this.handle?.removeEventListener("pointerdown", this._onHandlePointerDown);
    this.handle?.removeEventListener("pointermove", this._onHandlePointerMove);
    this.handle?.removeEventListener("pointerup", this._onHandlePointerUp);
    this.handle?.removeEventListener("pointercancel", this._onHandlePointerCancel);
    this.handle?.removeEventListener("lostpointercapture", this._onLostPointerCapture);
    this._resetDrag();
    if (this._dragExitTimer !== null) this._clearDragInlineSize();
    this._restoreBackground();

    cancelFocusFrame(this);
    this._unlockScroll();
    this.root.classList.remove(OPEN_CLASS);
    this.dialog.classList.remove(EXPANDED_CLASS);
    this.handle?.removeAttribute("aria-expanded");
    this.root.removeAttribute("inert");
    this.root.removeAttribute("aria-hidden");
    this._opener = null;
    syncToggles(TOGGLE_ATTR, this.id, false);
    instances.delete(this.root);
  }

  /* --- Estado ------------------------------------------------------------ */

  _setExpanded(expanded) {
    this.dialog.classList.toggle(EXPANDED_CLASS, expanded);
    this._syncHandle();
  }

  _syncHandle() {
    if (!this.handle) return;
    this.handle.setAttribute("aria-expanded", String(this.isExpanded));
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

  /* M3 pide que la modal deshabilite el resto de la app: además de
     `aria-modal` y la trampa de foco, los hermanos de cada nivel hasta <body>
     quedan `inert` mientras está abierta (el root y sus descendientes no).
     El contador vive en _shared para convivir con otros overlays apilados. */
  _inertBackground() {
    if (this._inertedBackground.length > 0) return;
    this._inertedBackground = inertBackground(this.root);
  }

  _restoreBackground() {
    releaseBackground(this._inertedBackground);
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

  _emit(name, detail = {}) {
    this.root.dispatchEvent(
      new CustomEvent(name, {
        bubbles: true,
        detail: { sheet: this, ...detail },
      }),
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

    /* Si el navegador aún no considera visible la hoja en el mismo frame,
       el helper reintenta en el siguiente. */
    focusWhenReady(this, target);
  }

  _trapTab(event) {
    /* Al envolver, el destino tiene que quedar a la vista, no dentro de un
       contenido desplazado. */
    trapTab(this.dialog, event, { scrollIntoView: true });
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

  _onScrimClick() {
    if (!this.isOpen) return;
    this.close({ restoreFocus: this.options.returnFocusOnScrim });
  }

  _onDialogClick(event) {
    const target = event.target;
    if (!(target instanceof Element)) return;
    if (target.closest("[data-bottom-sheet-close]")) {
      this.close();
    }
  }

  _onHandleClick(event) {
    if (this._suppressHandleClick) {
      this._suppressHandleClick = false;
      /* Un clic de teclado (detail 0) no viene del gesto: debe alternar. */
      if (event.detail > 0) {
        event.preventDefault();
        return;
      }
    }
    this.toggleExpanded();
  }

  /* --- Arrastre del handle ------------------------------------------------
     El handle es un <button>: clic y Enter siguen alternando la altura. El
     arrastre añade la interacción directa de M3 con captura de puntero,
     realimentación 1:1 (amortiguada fuera de la dirección útil) y snap por
     distancia o velocidad. Un gesto que se mueve no cuenta como clic.
     ----------------------------------------------------------------------- */

  _onHandlePointerDown(event) {
    if (!this.isOpen || this._destroyed || !this.handle) return;
    if (event.pointerType === "mouse" && event.button !== 0) return;
    if (this._drag) return;

    this._suppressHandleClick = false;
    this._dragInlineBlockSize = this.dialog.style.blockSize;
    this._dragInlineMaxBlockSize = this.dialog.style.maxBlockSize;
    /* Topes configurables por hoja. Solo se aceptan px positivos: un `rem`,
       `%` o `calc()` no se resuelve en una custom property y se leería como
       px. Los tokens se congelan al iniciar el gesto; el viewport se consulta
       en cada movimiento. */
    const style = getComputedStyle(this.dialog);
    const size = (name, fallback) => {
      const raw = style.getPropertyValue(name).trim();
      if (!/^\+?\d*\.?\d+(e\d+)?px$/i.test(raw)) return fallback;
      const value = parseFloat(raw);
      return value > 0 ? value : fallback;
    };
    this._drag = {
      id: event.pointerId,
      startY: event.clientY,
      startT: performance.now(),
      startHeight: this.dialog.getBoundingClientRect().height,
      startExpanded: this.isExpanded,
      moved: false,
      gap: size("--m3-bottom-sheet-drag-max-gap", 56),
      minHeight: size("--m3-bottom-sheet-drag-min-block-size", 160),
      floor: size("--m3-bottom-sheet-drag-floor", 120),
    };
    this.dialog.classList.add(DRAGGING_CLASS);
    try {
      this.handle.setPointerCapture(event.pointerId);
    } catch {
      /* Sin captura el gesto sigue funcionando dentro del handle. */
    }
  }

  _onHandlePointerMove(event) {
    const drag = this._drag;
    if (!drag || event.pointerId !== drag.id) return;

    const delta = event.clientY - drag.startY;
    if (Math.abs(delta) > 8) drag.moved = true;

    /* La altura sigue al puntero: subir agranda y bajar encoge, con el borde
       inferior anclado (nada de translate, que despegaría la hoja del borde).
       Fuera de los topes se amortigua para dar la sensación de límite. */
    /* El viewport puede cambiar a mitad del gesto (rotación, barra del
       navegador); se consulta en cada movimiento. Si el hueco deja el máximo
       por debajo del mínimo, manda el mínimo. */
    const viewport = window.visualViewport?.height ?? window.innerHeight;
    const max = Math.max(drag.minHeight, viewport - drag.gap);
    const min = drag.minHeight;
    let height = drag.startHeight - delta;
    if (height > max) height = max + Math.min((height - max) * 0.2, 24);
    if (height < min) height = min - Math.min((min - height) * 0.2, 24);
    const size = `${Math.max(drag.floor, height)}px`;
    this.dialog.style.blockSize = size;
    /* Sin `calc-size` (Firefox) el max-block-size replegado recorta el alto
       inline; se libera también durante el gesto. */
    this.dialog.style.maxBlockSize = size;
  }

  _onHandlePointerUp(event) {
    const drag = this._drag;
    if (!drag || event.pointerId !== drag.id) return;

    const delta = event.clientY - drag.startY;
    const elapsed = Math.max(1, performance.now() - drag.startT);
    const velocity = delta / elapsed;
    const moved = drag.moved;

    /* La velocidad solo decide si el gesto ya recorrió un mínimo: un toque
       con 20 px de temblor no debe cambiar la altura. Desde la replegada, un
       arrastre hacia abajo cierra (swipe-to-dismiss); desde la expandida
       primero colapsa para no perder el contenido de un tirón. */
    const farEnough = Math.abs(delta) >= 24;
    const dismissDown = delta > 50 || (farEnough && velocity > 0.5);
    const expandUp = delta < -50 || (farEnough && velocity < -0.5);

    if (moved && !drag.startExpanded && dismissDown) {
      /* Conserva la altura que siguió al puntero mientras la hoja sale: si
         se restaurara a la replegada antes de `close()`, el primer fotograma
         de la salida volvería a estirarla. El limpiador la retira al acabar. */
      this._endDrag({ preserveSize: true });
      this._suppressHandleClick = true;
      this._scheduleDragCleanup();
      this.close();
      return;
    }

    this._resetDrag();
    if (!moved) return;
    this._suppressHandleClick = true;

    if (drag.startExpanded) {
      if (dismissDown && delta > 0) this.toggleExpanded(false);
    } else if (expandUp) {
      this.toggleExpanded(true);
    }
  }

  _onHandlePointerCancel(event) {
    if (!this._drag || event.pointerId !== this._drag.id) return;
    this._suppressHandleClick = this._drag.moved;
    this._resetDrag();
  }

  _onLostPointerCapture(event) {
    if (!this._drag || event.pointerId !== this._drag.id) return;
    this._suppressHandleClick = this._drag.moved;
    this._resetDrag();
  }

  _scheduleDragCleanup() {
    if (this._dragExitTimer !== null) {
      clearTimeout(this._dragExitTimer);
    }
    this._dragExitTimer = setTimeout(() => {
      this._dragExitTimer = null;
      this._clearDragInlineSize();
    }, EXIT_CLEANUP_MS);
  }

  _resetDrag() {
    this._endDrag();
  }

  _endDrag({ preserveSize = false } = {}) {
    if (
      !this._drag &&
      !this.dialog.classList.contains(DRAGGING_CLASS) &&
      !this._dragInlineBlockSize &&
      !this._dragInlineMaxBlockSize
    ) {
      return;
    }
    const drag = this._drag;
    this._drag = null;
    if (drag && this.handle?.hasPointerCapture?.(drag.id)) {
      try {
        this.handle.releasePointerCapture(drag.id);
      } catch {
        /* ya liberada */
      }
    }
    this.dialog.classList.remove(DRAGGING_CLASS);
    if (preserveSize) return;
    this._clearDragInlineSize();
  }

  _clearDragInlineSize() {
    if (this._dragExitTimer !== null) {
      clearTimeout(this._dragExitTimer);
      this._dragExitTimer = null;
    }
    if (this._dragInlineBlockSize) {
      this.dialog.style.blockSize = this._dragInlineBlockSize;
    } else {
      this.dialog.style.removeProperty("block-size");
    }
    if (this._dragInlineMaxBlockSize) {
      this.dialog.style.maxBlockSize = this._dragInlineMaxBlockSize;
    } else {
      this.dialog.style.removeProperty("max-block-size");
    }
    this._dragInlineBlockSize = "";
    this._dragInlineMaxBlockSize = "";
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
 * @param {ConstructorParameters<typeof BottomSheet>[1]} [options]
 * @returns {BottomSheet | null}
 */
export function initBottomSheet(root, options) {
  if (!root) return null;
  const existing = instances.get(root);
  if (existing) return existing;

  return new BottomSheet(root, options);
}

/**
 * Inicializa todas las hojas de un ámbito (el documento por defecto).
 * @param {ParentNode} [scope]
 * @returns {BottomSheet[]}
 */
export function initBottomSheets(scope = document) {
  const roots = [];
  if (
    typeof Element !== "undefined" &&
    scope instanceof Element &&
    scope.matches("[data-bottom-sheet]")
  ) {
    roots.push(scope);
  }
  roots.push(...scope.querySelectorAll("[data-bottom-sheet]"));
  return roots
    .map((root) => {
      try {
        return initBottomSheet(root);
      } catch (error) {
        /* Una hoja mal formada no debe impedir que se inicialicen las demás. */
        console.error("[bottom-sheet]", error);
        return null;
      }
    })
    .filter(Boolean);
}

if (typeof document !== "undefined" && !globalThis.__M3_MANUAL_INIT__) {
  const boot = () => initBottomSheets();
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot, { once: true });
  } else {
    boot();
  }
}
