/**
 * Snackbar — comportamiento opcional (ESM, sin dependencias).
 *
 * El CSS dibuja y anima la barra; este módulo resuelve el ciclo de vida que
 * M3 deja al consumidor: una sola visible, cola, temporizador de 4–10 s
 * (5 s por defecto sin acción), pausa al pasar el puntero o enfocar, cierre
 * por acción o botón y limpieza al destruir.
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
 *   const snackbar = initSnackbar(region);
 *   snackbar.show({ message, actionLabel, onAction, timeout, stacked });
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

/** @param {Element} element */
function messageElement(bar) {
  return (
    bar.querySelector(".m3-snackbar__message") ||
    bar.querySelector(".m3-snackbar__text")
  );
}

/**
 * @param {HTMLElement} root Región `.m3-snackbar-region`.
 * @param {{ timeout?: number, maxQueue?: number }} [options]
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

  if (!bar.hasAttribute("role")) bar.setAttribute("role", "status");
  if (!bar.hasAttribute("aria-live")) bar.setAttribute("aria-live", "polite");
  bar.setAttribute("aria-atomic", "true");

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
    frame: 0,
    remaining: 0,
    startedAt: 0,
    pointerInside: false,
    focusInside: false,
    defaultCloseLabel: close?.getAttribute("aria-label") || "Cerrar",
    maxQueue: Math.max(0, options.maxQueue ?? Infinity),

    /**
     * Muestra una snackbar. Si ya hay una visible, se encola.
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
    show(entry) {
      if (instance.destroyed) return instance;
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

      const item = {
        message: text,
        actionLabel: hasAction ? actionLabelText : "",
        onAction:
          hasAction && typeof entry.onAction === "function"
            ? entry.onAction
            : null,
        timeout,
        stacked: Boolean(entry.stacked),
        closeLabel:
          typeof entry.closeLabel === "string" ? entry.closeLabel : "",
        closable: entry.closable !== false,
      };

      if (instance.isOpen || instance.isExiting) {
        if (instance.queue.length < instance.maxQueue) {
          instance.queue.push(item);
        }
        return instance;
      }

      instance._present(item);
      return instance;
    },

    /** Cierra la snackbar visible y muestra la siguiente de la cola. */
    hide() {
      if (instance.destroyed || instance.isExiting) return instance;
      if (!instance.isOpen) return instance;
      instance._clearTimer();
      instance.isOpen = false;
      instance.isExiting = true;
      if (instance.frame) {
        cancelAnimationFrame(instance.frame);
        instance.frame = 0;
      }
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
      instance.destroyed = true;
      instance._clearTimer();
      if (instance.frame) cancelAnimationFrame(instance.frame);
      if (instance.exitTimer) clearTimeout(instance.exitTimer);
      if (instance.exitHandler) {
        bar.removeEventListener("transitionend", instance.exitHandler);
      }
      instance.frame = 0;
      instance.exitTimer = null;
      instance.exitHandler = null;
      instance.queue.length = 0;
      instance.current = null;
      instance.isOpen = false;
      instance.isExiting = false;
      bar.classList.remove(OPEN_CLASS, STACKED_CLASS);
      bar.hidden = true;
      bar.removeEventListener("click", onBarClick);
      bar.removeEventListener("pointerenter", onPointerEnter);
      bar.removeEventListener("pointerleave", onPointerLeave);
      bar.removeEventListener("focusin", onFocusIn);
      bar.removeEventListener("focusout", onFocusOut);
      instances.delete(root);
    },

    _present(item) {
      instance.current = item;
      instance.isOpen = true;
      instance.isExiting = false;
      instance.remaining = item.timeout;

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

    _waitExit(done) {
      const view = root.ownerDocument.defaultView;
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

  instances.set(root, instance);
  return instance;
}

/** @param {Document | Element} [scope] */
export function initAllSnackbars(scope = document) {
  return [...scope.querySelectorAll(`[${REGION_ATTR}]`)].flatMap((region) => {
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
