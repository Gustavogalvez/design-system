/**
 * List — roving tabindex para listas segmentadas seleccionables.
 *
 * Un `role="radiogroup"` o `role="listbox"` promete un solo tab-stop y flechas
 * para moverse entre opciones. Este módulo lo aplica a los ítems
 * `role="radio"`/`role="option"` de `.m3-list--segmented`; el CSS sigue
 * dibujando la selección con `aria-checked`/`aria-selected`.
 *
 * No toca la activación: los ítems son `<button>` y Space/Enter ya los activa.
 * Sin el módulo, cada ítem es un tab-stop y las flechas no funcionan.
 *
 * API:
 *   initList(group) → { destroy() }
 *   initLists(scope) → controladores
 */

const GROUP_SELECTOR =
  '.m3-list--segmented[role="radiogroup"], .m3-list--segmented[role="listbox"]';
const ITEM_SELECTOR = '[role="radio"], [role="option"]';

const views = new WeakMap();

function items(group) {
  return [...group.querySelectorAll(ITEM_SELECTOR)].filter(
    (item) =>
      !item.disabled && item.getAttribute("aria-disabled") !== "true",
  );
}

/**
 * Índice del tab-stop inicial: el primer ítem marcado o el 0.
 * @param {boolean[]} checked
 * @returns {number}
 */
export function initialIndex(checked) {
  const index = checked.indexOf(true);
  return index === -1 ? 0 : index;
}

function rove(group, active) {
  for (const item of items(group)) {
    item.tabIndex = item === active ? 0 : -1;
  }
}

/**
 * Índice al que mover el foco. Pura para probar la matriz de teclas.
 * @param {number} current
 * @param {string} key
 * @param {number} length
 * @param {boolean} [rtl]
 * @returns {number | null}
 */
export function nextListIndex(current, key, length, rtl = false) {
  if (length === 0) return null;
  const next = rtl ? -1 : 1;
  switch (key) {
    case "ArrowDown":
      return (current + 1) % length;
    case "ArrowUp":
      return (current - 1 + length) % length;
    case "ArrowRight":
      return (current + next + length) % length;
    case "ArrowLeft":
      return (current - next + length) % length;
    case "Home":
      return 0;
    case "End":
      return length - 1;
    default:
      return null;
  }
}

function initList(group, { rtl = null } = {}) {
  if (!(group instanceof HTMLElement)) {
    throw new TypeError("initList necesita un elemento.");
  }
  if (views.has(group)) return views.get(group);

  const initial = new Map(
    items(group).map((item) => [item, item.getAttribute("tabindex")]),
  );
  const list = items(group);
  const first = list[initialIndex(
    list.map(
      (item) =>
        item.getAttribute("aria-checked") === "true" ||
        item.getAttribute("aria-selected") === "true",
    ),
  )];
  if (first) rove(group, first);

  const isRtl = () =>
    rtl ?? getComputedStyle(group).direction === "rtl";

  const onKeydown = (event) => {
    if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) {
      return;
    }
    const list = items(group);
    if (list.length === 0) return;
    const index = list.indexOf(document.activeElement);
    if (index === -1) return;
    const target = nextListIndex(index, event.key, list.length, isRtl());
    if (target === null) return;
    event.preventDefault();
    rove(group, list[target]);
    list[target].focus();
  };

  const onFocusIn = (event) => {
    if (items(group).includes(event.target)) {
      rove(group, event.target);
    }
  };

  group.addEventListener("keydown", onKeydown);
  group.addEventListener("focusin", onFocusIn);

  const api = {
    destroy() {
      group.removeEventListener("keydown", onKeydown);
      group.removeEventListener("focusin", onFocusIn);
      for (const [item, value] of initial) {
        if (value === null) item.removeAttribute("tabindex");
        else item.setAttribute("tabindex", value);
      }
      views.delete(group);
    },
  };

  views.set(group, api);
  return api;
}

function initLists(scope = document) {
  const groups = [];
  if (
    typeof Element !== "undefined" &&
    scope instanceof Element &&
    scope.matches(GROUP_SELECTOR)
  ) {
    groups.push(scope);
  }
  groups.push(...scope.querySelectorAll(GROUP_SELECTOR));
  return groups.map((group) => initList(group));
}

if (typeof document !== "undefined" && !globalThis.__M3_MANUAL_INIT__) {
  const boot = () => {
    if (document.querySelector(GROUP_SELECTOR)) initLists();
  };
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot, { once: true });
  } else {
    boot();
  }
}

export { initList, initLists };
