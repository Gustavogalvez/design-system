/**
 * Snackbar — comportamiento opcional (ESM, sin dependencias).
 *
 * El CSS dibuja y anima la barra; este módulo resuelve el ciclo de vida que
 * M3 deja al consumidor: una sola visible, cola, temporizador de 4–10 s
 * (5 s por defecto sin acción), pausa al pasar el puntero o enfocar, cierre
 * por acción o botón, reemplazo inmediato de información obsoleta y limpieza
 * al destruir.
 *
 * Teclado y foco (M3 Accessibility):
 * - `Esc` descarta la snackbar cuando el foco está dentro de ella;
 * - `Alt+G` lleva el foco a la acción de la snackbar abierta (atajo
 *   documentado en la vista previa); sin acción visible no hace nada;
 * - al salir de la snackbar con el foco dentro, este vuelve al elemento que
 *   tenía el foco cuando se mostró (si sigue en el documento).
 *
 * Contrato de markup:
 *
 *   <div class="m3-snackbar-region" data-m3-snackbar>
 *     <div class="m3-snackbar" role="status" aria-live="polite" hidden>
 *       <p class="m3-snackbar__text">
 *         <span class="m3-snackbar__message"></span>
 *       </p>
 *       <button class="m3-snackbar__action" type="button" hidden>
 *         <span class="m3-snackbar__action-label"></span>
 *       </button>
 *       <button class="m3-snackbar__close" type="button" aria-label="Cerrar" hidden>
 *         <span class="m3-icon" aria-hidden="true">close</span>
 *       </button>
 *     </div>
 *   </div>
 *
 * API:
 *   const snackbar = initSnackbar(region, { maxQueue });
 *   snackbar.show({ message, actionLabel, onAction, timeout, stacked, closeLabel, closable });
 *   snackbar.replace({ ... }); // sustituye la visible (o en salida) al instante
 *   snackbar.focus();          // enfoca la acción visible; devuelve boolean
 *   snackbar.hide(); snackbar.clear(); snackbar.destroy();
 *
 * `timeout` en ms; 0 o negativo = persistente. Sin acción el defecto es 5000;
 * con acción es 0, porque M3 no cierra sola una snackbar accionable.
 * El módulo se autoinicializa sobre los `[data-m3-snackbar]` existentes.
 */

const REGION_ATTR = "data-m3-snackbar";
const OPEN_CLASS = "m3-snackbar--open";
const STACKED_CLASS = "m3-snackbar--stacked";
const DEFAULT_TIMEOUT = 5000;
const EXIT_FALLBACK_MS = 320;

const instances = new Map();

/** @param {Element} bar */
function messageElement(bar) {
  return (
    bar.querySelector(".m3-snackbar__message") ||
    bar.querySelector(".m3-snackbar__text")
  );
}

/**
 * @param {HTMLElement} root Región `.m3-snackbar-region`.
 * @param {{ maxQueue?: number }} [options]
 */
export function initSnackbar(root, options = {}) {
  if (!(root instanceof Element)) {
    throw new TypeError("initSnackbar: la región no es un elemento");
  }
  if (instances.has(root)) return instances.get(root);

  const bar = root.querySelector(".m3-snackbar");
  if (!bar) {
    throw new TypeError(
      "initSnackbar: la región necesita un elemento .m3-snackbar",
    );
  }

  const message = messageElement(bar);
  if (!message) {
    throw new TypeError(
      "initSnackbar: falta .m3-snackbar__message o .m3-snackbar__text",
    );
  }

  const action = bar.querySelector(".m3-snackbar__action");
  const actionLabel = bar.querySelector(".m3-snackbar__action-label");
  const close = bar.querySelector(".m3-snackbar__close");
  const doc = root.ownerDocument;
  const view = doc.defaultView ?? globalThis;

  if (!bar.hasAttribute("role")) bar.setAttribute("role", "status");
  if (!bar.hasAttribute("aria-live")) bar.setAttribute("aria-live", "polite");
  bar.setAttribute("aria-atomic", "true");

  /**
   * Valida la entrada de `show`/`replace` y captura el foco al que hay que
   * volver si la snackbar se cierra desde dentro (elemento enfocado fuera de
   * la barra en el momento de mostrar; nunca `body`/`html`).
   *
   * @param {{
   *   message: string,
   *   actionLabel?: string,
   *   onAction?: (event: MouseEvent) => void,
   *   timeout?: number,
   *   stacked?: boolean,
   *   closeLabel?: string,
   *   closable?: boolean,
   * }} entry
   */
  function normalizeEntry(entry) {
    const text = typeof entry?.message === "string" ? entry.message.trim() : "";
    if (!text) {
      throw new TypeError("snackbar.show: message es obligatorio");
    }
    const actionLabelText =
      typeof entry.actionLabel === "string" ? entry.actionLabel.trim() : "";
    const hasAction = Boolean(actionLabelText && action);
    const requested = Number(entry.timeout);
    const timeout = Number.isFinite(requested)
      ? Math.max(0, requested)
      : hasAction
        ? 0
        : DEFAULT_TIMEOUT;
    const active = doc.activeElement;
    const returnFocus =
      active &&
      active !== doc.body &&
      active !== doc.documentElement &&
      !bar.contains(active) &&
      typeof active.focus === "function"
        ? active
        : null;

    return {
      message: text,
      actionLabel: hasAction ? actionLabelText : "",
      onAction:
        hasAction && typeof entry.onAction === "function" ? entry.onAction : null,
      timeout,
      stacked: Boolean(entry.stacked),
      closeLabel:
        typeof entry.closeLabel === "string" ? entry.closeLabel : "",
      closable: entry.closable !== false,
      returnFocus,
    };
  }

  const instance = {
    root,
    bar,
    queue: [],
    current: null,
    isOpen: false,
    isExiting: false,
    destroyed: false,
    timer: null,
    exitTimer: null,
    exitHandler: null,
    remaining: 0,
    startedAt: 0,
    pointerInside: false,
    focusInside: false,
    returnFocus: null,
    defaultCloseLabel: close?.getAttribute("aria-label") || "Cerrar",
    maxQueue: Math.max(0, options.maxQueue ?? Infinity),

    /**
     * Muestra una snackbar. Si ya hay una visible o saliendo, se encola.
     * @param {Parameters<typeof normalizeEntry>[0]} entry
     */
    show(entry) {
      if (instance.destroyed) return instance;
      const item = normalizeEntry(entry);
      if (instance.isOpen || instance.isExiting) {
        if (instance.queue.length < instance.maxQueue) {
          instance.queue.push(item);
        }
        return instance;
      }
      instance._present(item);
      return instance;
    },

    /**
     * Reemplaza de inmediato la snackbar visible (o en salida) por una nueva,
     * sin esperar la animación de salida ni tocar la cola. M3 permite que una
     * snackbar con información nueva sustituya a la obsoleta al instante.
     * @param {Parameters<typeof normalizeEntry>[0]} entry
     */
    replace(entry) {
      if (instance.destroyed) return instance;
      const item = normalizeEntry(entry);
      if (instance.isOpen || instance.isExiting) {
        /* Si el foco estaba dentro de la barra no hay un disparador nuevo que
           capturar; se conserva el que se guardó al abrirla. */
        if (!item.returnFocus) item.returnFocus = instance.returnFocus;
        instance._clearTimer();
        instance._abortExit();
      }
      instance._present(item);
      return instance;
    },

    /**
     * Enfoca la acción visible (atajo `Alt+G`). Devuelve `false` si la barra
     * no está abierta o no tiene una acción enfocable.
     */
    focus() {
      if (instance.destroyed || !instance.isOpen || instance.isExiting) {
        return false;
      }
      if (!action || action.hidden || action.disabled) return false;
      action.focus({ preventScroll: true });
      return doc.activeElement === action;
    },

    /** Cierra la snackbar visible y muestra la siguiente de la cola. */
    hide() {
      if (instance.destroyed || instance.isExiting) return instance;
      if (!instance.isOpen) return instance;
      instance._clearTimer();
      instance.isOpen = false;
      instance.isExiting = true;
      instance._restoreFocus();
      bar.classList.remove(OPEN_CLASS);

      instance._waitExit(() => {
        instance.isExiting = false;
        bar.hidden = true;
        instance.current = null;
        instance._presentNext();
      });
      return instance;
    },

    /** Vacía la cola; la visible no se toca. */
    clear() {
      instance.queue.length = 0;
      return instance;
    },

    destroy() {
      if (instance.destroyed) return;
      if (instance.isOpen) {
        instance.isOpen = false;
        instance._restoreFocus();
      }
      instance.destroyed = true;
      instance._clearTimer();
      instance._abortExit();
      instance.queue.length = 0;
      instance.current = null;
      instance.isOpen = false;
      instance.isExiting = false;
      instance.returnFocus = null;
      bar.classList.remove(OPEN_CLASS, STACKED_CLASS);
      bar.hidden = true;
      bar.removeEventListener("click", onBarClick);
      bar.removeEventListener("pointerenter", onPointerEnter);
      bar.removeEventListener("pointerleave", onPointerLeave);
      bar.removeEventListener("focusin", onFocusIn);
      bar.removeEventListener("focusout", onFocusOut);
      bar.removeEventListener("keydown", onBarKeyDown);
      doc.removeEventListener("keydown", onDocumentKeyDown);
      instances.delete(root);
    },

    _present(item) {
      instance.current = item;
      instance.isOpen = true;
      instance.isExiting = false;
      instance.remaining = item.timeout;
      instance.returnFocus = item.returnFocus ?? null;
      /* Recalibra el foco real: una pausa anterior (o un focusin sintético)
         no debe impedir que arranque el temporizador de esta snackbar. */
      const focused = doc.activeElement;
      instance.focusInside = Boolean(focused && bar.contains(focused));

      /* Fuerza una mutación aunque el texto se repita: algunos lectores no
         vuelven a anunciar un cambio que no altera el DOM. */
      if (message.textContent === item.message) message.textContent = "";
      message.textContent = item.message;
      bar.classList.toggle(STACKED_CLASS, item.stacked);

      if (action) {
        action.hidden = !item.actionLabel;
        if (actionLabel) actionLabel.textContent = item.actionLabel;
      }
      if (close) {
        close.hidden = !item.closable;
        close.setAttribute(
          "aria-label",
          item.closeLabel || instance.defaultCloseLabel,
        );
      }

      /* `hidden=false` + `--open` en el mismo frame: `@starting-style` da el
         fotograma de origen de la entrada y el nodo queda enfocable de
         inmediato (un rAF lo dejaría `display:none` para el foco). */
      bar.hidden = false;
      bar.classList.add(OPEN_CLASS);
      instance._startTimer(item.timeout);
    },

    _presentNext() {
      if (instance.destroyed || instance.isOpen || instance.isExiting) return;
      const next = instance.queue.shift();
      if (next) instance._present(next);
    },

    _startTimer(ms) {
      instance._clearTimer();
      if (!instance.isOpen || ms <= 0) return;
      /* Con el puntero o el foco dentro (p. ej. un `replace()` en curso) el
         tiempo queda guardado pero no corre; `_resume()` lo arranca al salir. */
      if (instance.pointerInside || instance.focusInside) {
        instance.remaining = ms;
        return;
      }
      instance.startedAt = performance.now();
      instance.timer = setTimeout(() => {
        instance.timer = null;
        instance.hide();
      }, ms);
    },

    _pause() {
      if (!instance.timer || !instance.isOpen) return;
      const elapsed = performance.now() - instance.startedAt;
      instance.remaining = Math.max(0, instance.remaining - elapsed);
      instance._clearTimer();
      /* Si el tiempo venció mientras el hilo estaba ocupado, la pausa llega
         tarde: se cierra en vez de quedarse pegada para siempre. */
      if (instance.remaining <= 0) instance.hide();
    },

    _resume() {
      if (instance.pointerInside || instance.focusInside) return;
      if (!instance.isOpen || instance.timer || instance.remaining <= 0) return;
      instance._startTimer(instance.remaining);
    },

    _clearTimer() {
      if (instance.timer) clearTimeout(instance.timer);
      instance.timer = null;
    },

    _abortExit() {
      if (instance.exitHandler) {
        bar.removeEventListener("transitionend", instance.exitHandler);
      }
      if (instance.exitTimer) clearTimeout(instance.exitTimer);
      instance.exitTimer = null;
      instance.exitHandler = null;
      instance.isExiting = false;
    },

    /** Devuelve el foco al disparador si el foco estaba dentro de la barra. */
    _restoreFocus() {
      const active = doc.activeElement;
      if (!bar.contains(active)) return;
      const target = instance.returnFocus;
      if (
        target &&
        target.isConnected &&
        !target.hasAttribute("disabled") &&
        target.getAttribute("aria-disabled") !== "true"
      ) {
        target.focus({ preventScroll: true });
      } else if (active && typeof active.blur === "function") {
        active.blur();
      }
      instance.returnFocus = null;
    },

    _waitExit(done) {
      if (view?.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
        done();
        return;
      }
      let finished = false;
      const finish = () => {
        if (finished) return;
        finished = true;
        bar.removeEventListener("transitionend", onEnd);
        if (instance.exitTimer) clearTimeout(instance.exitTimer);
        instance.exitTimer = null;
        instance.exitHandler = null;
        done();
      };
      const onEnd = (event) => {
        if (event.target === bar && event.propertyName === "opacity") finish();
      };
      bar.addEventListener("transitionend", onEnd);
      instance.exitHandler = onEnd;
      instance.exitTimer = setTimeout(finish, EXIT_FALLBACK_MS);
    },
  };

  function onBarClick(event) {
    if (instance.isExiting) return;
    const target = event.target;
    if (!(target instanceof Element)) return;
    if (target.closest(".m3-snackbar__close")) {
      instance.hide();
      return;
    }
    if (target.closest(".m3-snackbar__action")) {
      const callback = instance.current?.onAction;
      instance.hide();
      if (callback) callback(event);
    }
  }

  function onBarKeyDown(event) {
    if (
      event.key !== "Escape" ||
      event.defaultPrevented ||
      event.isComposing
    ) {
      return;
    }
    if (!instance.isOpen || instance.isExiting) return;
    /* El Escape pertenece a la snackbar enfocada y no debe cerrar una hoja o
       drawer que quede debajo. */
    event.stopPropagation();
    instance.hide();
  }

  function onDocumentKeyDown(event) {
    if (event.defaultPrevented || event.isComposing) return;
    if (!event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.code !== "KeyG" && event.key?.toLowerCase() !== "g") return;
    if (!instance.focus()) return;
    event.preventDefault();
  }

  function onPointerEnter() {
    instance.pointerInside = true;
    instance._pause();
  }

  function onPointerLeave() {
    instance.pointerInside = false;
    instance._resume();
  }

  function onFocusIn() {
    instance.focusInside = true;
    instance._pause();
  }

  function onFocusOut(event) {
    const next = event.relatedTarget;
    if (next instanceof Node && instance.bar.contains(next)) return;
    instance.focusInside = false;
    instance._resume();
  }

  bar.addEventListener("click", onBarClick);
  bar.addEventListener("pointerenter", onPointerEnter);
  bar.addEventListener("pointerleave", onPointerLeave);
  bar.addEventListener("focusin", onFocusIn);
  bar.addEventListener("focusout", onFocusOut);
  bar.addEventListener("keydown", onBarKeyDown);
  doc.addEventListener("keydown", onDocumentKeyDown);

  instances.set(root, instance);
  return instance;
}

/** @param {Document | Element} [scope] */
export function initAllSnackbars(scope = document) {
  const roots = [];
  if (
    typeof Element !== "undefined" &&
    scope instanceof Element &&
    scope.matches(`[${REGION_ATTR}]`)
  ) {
    roots.push(scope);
  }
  roots.push(...scope.querySelectorAll(`[${REGION_ATTR}]`));
  return roots.flatMap((region) => {
    try {
      return [initSnackbar(region)];
    } catch (error) {
      console.warn("[snackbar] Región ignorada:", error);
      return [];
    }
  });
}

if (typeof document !== "undefined" && !globalThis.__M3_MANUAL_INIT__) {
  const boot = () => initAllSnackbars(document);
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot, { once: true });
  } else {
    boot();
  }
}
