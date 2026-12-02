/* Navigation rail: comportamiento opcional.
 *
 * El componente es CSS: un rail expandido se puede servir ya con la clase
 * `m3-navigation-rail--expanded`. Este módulo añade lo que necesita estado:
 *
 * · **Menú** (`data-navigation-rail-toggle`): alterna collapsed/expanded en el
 *   rail estático, o abre/cierra el contenedor cuando el rail es modal.
 * · **Teclado**: flechas entre destinos, Home/End, Escape para contraer y
 *   Tab atrapado dentro del panel modal.
 * · **Modal** (`data-navigation-rail-modal`): scrim, scroll bloqueado, foco
 *   inicial en el primer destino y devolución del foco al abridor.
 *
 * Contrato de markup (ver README):
 *
 *   <!-- Estático -->
 *   <nav class="m3-navigation-rail" data-navigation-rail aria-label="Principal">
 *     <div class="m3-navigation-rail__header">
 *       <button class="m3-navigation-rail__menu m3-icon-button" type="button"
 *               aria-expanded="false" aria-label="Expandir navegación"
 *               data-navigation-rail-toggle>
 *         <span class="m3-icon" aria-hidden="true">menu</span>
 *       </button>
 *     </div>
 *     <a class="m3-navigation-rail__item" href="…" aria-current="page">…</a>
 *   </nav>
 *
 *   <!-- Modal (el disparador puede vivir en la app bar) -->
 *   <div class="m3-navigation-rail-container" data-navigation-rail-modal>
 *     <div class="m3-navigation-rail__scrim" data-navigation-rail-scrim></div>
 *     <nav class="m3-navigation-rail m3-navigation-rail--expanded
 *                 m3-navigation-rail--modal" data-navigation-rail>…</nav>
 *   </div>
 *
 * Sin `data-navigation-rail`, `initNavigationRails()` inicializa cualquier
 * `.m3-navigation-rail` que tenga un `[data-navigation-rail-toggle]` y el CSS
 * basta para el resto.
 */

import { focusable, lockScroll, trapTab, unlockScroll } from "./_shared.js";

const RAIL_SELECTOR = ".m3-navigation-rail";
const TOGGLE_SELECTOR = "[data-navigation-rail-toggle]";
const ITEM_SELECTOR = ".m3-navigation-rail__item";
const MODAL_SELECTOR = "[data-navigation-rail-modal]";
const SCRIM_SELECTOR = "[data-navigation-rail-scrim]";
const EXPANDED_CLASS = "m3-navigation-rail--expanded";
const OPEN_CLASS = "m3-navigation-rail-container--open";
const CLOSING_CLASS = "m3-navigation-rail-container--closing";

const instances = new WeakMap();

/**
 * @typedef {object} NavigationRailOptions
 * @property {boolean} [collapseOnEscape=true] Escape contrae o cierra y
 *   devuelve el foco al abridor.
 * @property {boolean} [focusFirstItemOnExpand=true] Al expandir (o abrir el
 *   modal), lleva el foco al primer destino.
 */

/**
 * Inicializa un rail. Idempotente: la segunda llamada devuelve la instancia.
 *
 * @param {HTMLElement} root Elemento `.m3-navigation-rail`.
 * @param {NavigationRailOptions} [options]
 */
export function initNavigationRail(root, options = {}) {
  if (!(root instanceof HTMLElement)) return null;
  const existing = instances.get(root);
  if (existing) return existing;

  const settings = {
    collapseOnEscape: options.collapseOnEscape !== false,
    focusFirstItemOnExpand: options.focusFirstItemOnExpand !== false,
  };

  const container = root.closest(MODAL_SELECTOR);
  const isModal = container instanceof HTMLElement;
  /* Puede haber varios disparadores: el de dentro del panel y los externos con
   * `aria-controls` (el patrón del rail modal, que se abre desde la app bar). */
  const toggles = new Set(root.querySelectorAll(TOGGLE_SELECTOR));
  if (isModal) {
    for (const node of container.querySelectorAll(TOGGLE_SELECTOR)) {
      toggles.add(node);
    }
    if (root.id) {
      for (const node of document.querySelectorAll(
        `[aria-controls="${root.id}"]`,
      )) {
        toggles.add(node);
      }
    }
  }
  const scrim = isModal ? container.querySelector(SCRIM_SELECTOR) : null;
  const items = () => [...root.querySelectorAll(ITEM_SELECTOR)];

  /* El rail modal es un diálogo modal de facto: se lo decimos a la tecnología
   * de asistencia (el consumidor puede añadir `role="dialog"` en el marcado). */
  if (isModal) root.setAttribute("aria-modal", "true");

  let open = isModal
    ? container.classList.contains(OPEN_CLASS)
    : root.classList.contains(EXPANDED_CLASS);
  let opener = null;
  let exitTimer = 0;
  let scrollLocked = false;

  function syncToggle() {
    for (const toggle of toggles) {
      toggle.setAttribute("aria-expanded", String(open));
      if (!toggle.dataset.navigationRailLabel) {
        toggle.setAttribute(
          "aria-label",
          open ? "Contraer navegación" : "Expandir navegación",
        );
      }
    }
  }

  /** Refleja el estado en la clase y en la accesibilidad del panel. */
  function applyState() {
    if (isModal) {
      container.classList.toggle(OPEN_CLASS, open);
      if (open) {
        container.classList.remove(CLOSING_CLASS);
        root.removeAttribute("inert");
        root.removeAttribute("aria-hidden");
      } else {
        /* Mientras se desplaza sigue visible: bloquea el puntero y no recibe
         * foco hasta que termina (el cierre programa `inert`). */
        container.classList.add(CLOSING_CLASS);
      }
    } else {
      root.classList.toggle(EXPANDED_CLASS, open);
    }
    syncToggle();
  }

  /** Duración real de la transición de salida (con reduced-motion es ~1 ms). */
  function transitionMs(element) {
    const style = getComputedStyle(element);
    const toMs = (value) => {
      const v = value.trim();
      const n = parseFloat(v);
      if (Number.isNaN(n)) return 0;
      return v.endsWith("ms") ? n : n * 1000;
    };
    const max = (list) => Math.max(0, ...list.split(",").map(toMs));
    return Math.max(
      0,
      max(style.transitionDuration) + max(style.transitionDelay),
    );
  }

  function setOpen(next, { focusFirst = false, returnFocus = false } = {}) {
    if (open === next) return;
    open = next;
    window.clearTimeout(exitTimer);

    if (isModal) {
      if (open) {
        opener = document.activeElement;
        if (!scrollLocked) {
          lockScroll(document);
          scrollLocked = true;
        }
        applyState();
        if (focusFirst || settings.focusFirstItemOnExpand) {
          items()[0]?.focus({ preventScroll: true });
        }
      } else {
        applyState();
        /* El foco sale **antes** de `inert`, y siempre a un disparador externo:
         * el menú de dentro queda inerte y `body` no es un destino útil. */
        const usable = opener instanceof HTMLElement &&
          opener !== document.body &&
          opener.isConnected &&
          !root.contains(opener);
        const external = [...toggles].find((node) => !root.contains(node));
        const target = usable ? opener : external ?? [...toggles][0];
        target?.focus({ preventScroll: true });
        /* Inerte de inmediato: quita el panel del orden de tabulación y del
         * árbol mientras se va; el puntero lo sigue bloqueando `--closing` y el
         * scrim, que cubre el contenedor. */
        root.setAttribute("inert", "");
        root.setAttribute("aria-hidden", "true");

        const exit = Math.max(transitionMs(root), 1);
        exitTimer = window.setTimeout(() => {
          if (open) return;
          container.classList.remove(CLOSING_CLASS);
          if (scrollLocked) {
            unlockScroll(document);
            scrollLocked = false;
          }
        }, exit);
      }
    } else {
      applyState();
      if (open && (focusFirst || settings.focusFirstItemOnExpand)) {
        items()[0]?.focus({ preventScroll: true });
      }
    }

    root.dispatchEvent(
      new CustomEvent("navigation-rail:toggle", {
        bubbles: true,
        detail: { expanded: open },
      }),
    );
  }

  function onToggleClick(event) {
    event.preventDefault();
    setOpen(!open);
  }

  function onScrimClick(event) {
    event.preventDefault();
    setOpen(false, { returnFocus: true });
  }

  function onDocumentKeydown(event) {
    if (!isModal || !open || !settings.collapseOnEscape) return;
    if (event.key !== "Escape") return;
    event.preventDefault();
    setOpen(false, { returnFocus: true });
  }

  function onKeydown(event) {
    if (isModal && open && event.key === "Tab") {
      trapTab(container, event);
      return;
    }

    /* En modal, Escape se escucha en el documento: el foco puede estar fuera
     * del panel justo después de abrir o al volver del scrim. */
    if (!isModal && event.key === "Escape" && open && settings.collapseOnEscape) {
      event.preventDefault();
      setOpen(false, { returnFocus: true });
      return;
    }

    const list = items();
    if (list.length === 0) return;
    const index = list.indexOf(document.activeElement);

    if (
      event.key !== "ArrowDown" &&
      event.key !== "ArrowUp" &&
      event.key !== "Home" &&
      event.key !== "End"
    ) {
      return;
    }
    event.preventDefault();
    if (index === -1) {
      list[0].focus({ preventScroll: true });
      return;
    }
    const last = list.length - 1;
    const next =
      event.key === "Home"
        ? 0
        : event.key === "End"
          ? last
          : event.key === "ArrowDown"
            ? Math.min(last, index + 1)
            : Math.max(0, index - 1);
    list[next].focus({ preventScroll: true });
  }

  for (const toggle of toggles) {
    toggle.addEventListener("click", onToggleClick);
  }
  scrim?.addEventListener("click", onScrimClick);
  document.addEventListener("keydown", onDocumentKeydown);
  root.addEventListener("keydown", onKeydown);

  /* Estado inicial coherente también sin interacción. */
  if (isModal && !open) {
    root.toggleAttribute("inert", true);
    root.setAttribute("aria-hidden", "true");
  }
  syncToggle();

  const instance = {
    root,
    get expanded() {
      return open;
    },
    expand() {
      setOpen(true);
      return instance;
    },
    collapse() {
      setOpen(false, { returnFocus: true });
      return instance;
    },
    toggle() {
      setOpen(!open);
      return instance;
    },
    destroy() {
      window.clearTimeout(exitTimer);
      for (const toggle of toggles) {
        toggle.removeEventListener("click", onToggleClick);
      }
      scrim?.removeEventListener("click", onScrimClick);
      document.removeEventListener("keydown", onDocumentKeydown);
      root.removeEventListener("keydown", onKeydown);
      if (scrollLocked) {
        unlockScroll(document);
        scrollLocked = false;
      }
      instances.delete(root);
    },
  };

  instances.set(root, instance);
  return instance;
}

/**
 * Inicializa todos los rails con menú (o modales) dentro de `root`.
 *
 * @param {ParentNode} [root=document]
 * @param {NavigationRailOptions} [options]
 */
export function initNavigationRails(root = document, options = {}) {
  const scope = root instanceof Document ? root : root.ownerDocument ?? document;
  const rails = new Set(scope.querySelectorAll(RAIL_SELECTOR));
  if (isElement(root)) rails.add(root);
  return [...rails]
    .filter(
      (rail) =>
        rail.querySelector(TOGGLE_SELECTOR) || rail.closest(MODAL_SELECTOR),
    )
    .map((rail) => initNavigationRail(rail, options));
}

/** @param {unknown} value */
function isElement(value) {
  return value instanceof Element && value.matches(RAIL_SELECTOR);
}

if (typeof document !== "undefined" && !globalThis.__M3_MANUAL_INIT__) {
  const boot = () => initNavigationRails();
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot, { once: true });
  } else {
    boot();
  }
}
