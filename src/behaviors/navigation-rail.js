/* Navigation rail: comportamiento opcional.
 *
 * El componente es CSS: un rail expandido se puede servir ya con la clase
 * `m3-navigation-rail--expanded`. Este módulo añade lo que necesita estado:
 * el botón de menú que alterna collapsed/expanded, las flechas entre destinos
 * y Escape para contraer devolviendo el foco.
 *
 * Contrato de markup (ver README):
 *
 *   <nav class="m3-navigation-rail" data-navigation-rail aria-label="Principal">
 *     <div class="m3-navigation-rail__header">
 *       <button class="m3-navigation-rail__menu m3-icon-button"
 *               type="button" aria-expanded="false" aria-label="Expandir navegación"
 *               data-navigation-rail-toggle>
 *         <span class="m3-icon" aria-hidden="true">menu</span>
 *       </button>
 *     </div>
 *     <a class="m3-navigation-rail__item" href="…" aria-current="page">…</a>
 *   </nav>
 *
 * Sin `data-navigation-rail`, `initNavigationRails()` inicializa cualquier
 * `.m3-navigation-rail` que tenga un `[data-navigation-rail-toggle]`.
 */

const RAIL_SELECTOR = ".m3-navigation-rail";
const TOGGLE_SELECTOR = "[data-navigation-rail-toggle]";
const ITEM_SELECTOR = ".m3-navigation-rail__item";
const EXPANDED_CLASS = "m3-navigation-rail--expanded";

const instances = new WeakMap();

/**
 * @typedef {object} NavigationRailOptions
 * @property {boolean} [collapseOnEscape=true] Escape contrae y devuelve el foco al menú.
 * @property {boolean} [focusFirstItemOnExpand=false] Al expandir, lleva el foco al
 *   primer destino (útil en el rail modal).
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
    focusFirstItemOnExpand: options.focusFirstItemOnExpand === true,
  };

  const toggle = root.querySelector(TOGGLE_SELECTOR);
  const list = () => [...root.querySelectorAll(ITEM_SELECTOR)];

  let expanded = root.classList.contains(EXPANDED_CLASS);

  function syncToggle() {
    if (!toggle) return;
    toggle.setAttribute("aria-expanded", String(expanded));
    const label = expanded ? "Contraer navegación" : "Expandir navegación";
    /* Solo se toca la etiqueta si el consumidor no puso una propia fija. */
    if (!toggle.dataset.navigationRailLabel) {
      toggle.setAttribute("aria-label", label);
    }
  }

  function setExpanded(next, { focusFirstItem = false } = {}) {
    if (expanded === next) return;
    expanded = next;
    root.classList.toggle(EXPANDED_CLASS, expanded);
    syncToggle();
    if (expanded && (focusFirstItem || settings.focusFirstItemOnExpand)) {
      list()[0]?.focus({ preventScroll: true });
    }
    root.dispatchEvent(
      new CustomEvent("navigation-rail:toggle", {
        bubbles: true,
        detail: { expanded },
      }),
    );
  }

  function onToggleClick() {
    setExpanded(!expanded);
  }

  /** Flechas, Home y End entre destinos; Tab sigue siendo nativo. */
  function onKeydown(event) {
    const items = list();
    if (items.length === 0) return;
    const index = items.indexOf(document.activeElement);

    if (event.key === "Escape" && expanded && settings.collapseOnEscape) {
      event.preventDefault();
      setExpanded(false);
      toggle?.focus({ preventScroll: true });
      return;
    }

    const isArrow =
      event.key === "ArrowDown" ||
      event.key === "ArrowUp" ||
      event.key === "Home" ||
      event.key === "End";
    if (!isArrow) return;
    /* Si el foco está en el menú, la flecha entra en los destinos. */
    if (index === -1) {
      event.preventDefault();
      items[0].focus({ preventScroll: true });
      return;
    }
    event.preventDefault();
    const last = items.length - 1;
    const next =
      event.key === "Home"
        ? 0
        : event.key === "End"
          ? last
          : event.key === "ArrowDown"
            ? Math.min(last, index + 1)
            : Math.max(0, index - 1);
    items[next].focus({ preventScroll: true });
  }

  toggle?.addEventListener("click", onToggleClick);
  root.addEventListener("keydown", onKeydown);
  syncToggle();

  const instance = {
    root,
    get expanded() {
      return expanded;
    },
    expand() {
      setExpanded(true);
      return instance;
    },
    collapse() {
      setExpanded(false);
      return instance;
    },
    toggle() {
      setExpanded(!expanded);
      return instance;
    },
    destroy() {
      toggle?.removeEventListener("click", onToggleClick);
      root.removeEventListener("keydown", onKeydown);
      instances.delete(root);
    },
  };

  instances.set(root, instance);
  return instance;
}

/**
 * Inicializa todos los rails con menú dentro de `root`.
 *
 * @param {ParentNode} [root=document]
 * @param {NavigationRailOptions} [options]
 */
export function initNavigationRails(root = document, options = {}) {
  const scope = root instanceof Document ? root : root.ownerDocument ?? document;
  return [...scope.querySelectorAll(RAIL_SELECTOR)]
    .filter((rail) => rail.querySelector(TOGGLE_SELECTOR))
    .map((rail) => initNavigationRail(rail, options));
}

if (typeof document !== "undefined" && !globalThis.__M3_MANUAL_INIT__) {
  const boot = () => initNavigationRails();
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot, { once: true });
  } else {
    boot();
  }
}
