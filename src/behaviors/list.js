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
 * Las listas estándar de acción única pueden optar a roving con
 * `.m3-list--roving`: un solo tab-stop, foco inicial en el ítem seleccionado o
 * el primero y flechas/Home/End con envoltura.
 *
 * API:
 *   initList(group) → { destroy() }
 *   initLists(scope) → controladores
 *   initRovingList(group) → { destroy() }
 *   initRovingLists(scope) → controladores
 */

const GROUP_SELECTOR =
  '.m3-list--segmented[role="radiogroup"], .m3-list--segmented[role="listbox"], .m3-list--segmented[role="group"]';
const ITEM_SELECTOR = '[role="radio"], [role="option"], [role="checkbox"]';
const ROVING_SELECTOR = ".m3-list--roving";
const ROVING_ITEM_SELECTOR =
  ":scope > .m3-list__item > :is(a, button).m3-list__row";

const views = new WeakMap();
const rovingViews = new WeakMap();

function allItems(group) {
  return [...group.querySelectorAll(ITEM_SELECTOR)];
}

function isItemDisabled(item) {
  const row = item.closest(".m3-list__item");
  return (
    item.disabled === true ||
    item.hasAttribute("disabled") ||
    item.getAttribute("aria-disabled") === "true" ||
    row?.classList.contains("m3-list__item--disabled") === true ||
    row?.getAttribute("aria-disabled") === "true"
  );
}

function items(group) {
  return allItems(group).filter((item) => !isItemDisabled(item));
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

/**
 * Cambios de selección al activar `items[index]`. Radio/option seleccionan uno
 * del mismo rol; checkbox alterna. Pura para probar sin DOM.
 * @param {Array<{ role: string | null, checked: boolean }>} items
 * @param {number} index
 * @returns {Array<[number, boolean]>}
 */
export function selectionChanges(items, index) {
  const target = items[index];
  if (!target) return [];
  if (target.role === "radio" || target.role === "option") {
    return items
      .map((item, position) =>
        item.role === target.role ? [position, position === index] : null,
      )
      .filter(Boolean);
  }
  if (target.role === "checkbox") {
    return [[index, !target.checked]];
  }
  return [];
}

function rove(group, active) {
  for (const item of allItems(group)) {
    item.tabIndex =
      item === active && !isItemDisabled(item) ? 0 : -1;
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
    allItems(group).map((item) => [item, item.getAttribute("tabindex")]),
  );
  const roving =
    group.getAttribute("role") !== "group";
  const list = items(group);
  const first = roving ? list[initialIndex(
    list.map(
      (item) =>
        item.getAttribute("aria-checked") === "true" ||
        item.getAttribute("aria-selected") === "true",
    ),
  )] : null;
  if (first) rove(group, first);

  const isRtl = () =>
    rtl ?? getComputedStyle(group).direction === "rtl";

  const onKeydown = (event) => {
    if (!roving) return;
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
    if (!roving) return;
    if (items(group).includes(event.target)) {
      rove(group, event.target);
    }
  };

  const onClick = (event) => {
    const item =
      event.target instanceof Element
        ? event.target.closest(ITEM_SELECTOR)
        : null;
    if (!item || !group.contains(item)) return;
    if (!allItems(group).includes(item) || isItemDisabled(item)) {
      return;
    }
    const list = items(group);
    const changes = selectionChanges(
      list.map((node) => ({
        role: node.getAttribute("role"),
        checked:
          node.getAttribute("aria-checked") === "true" ||
          node.getAttribute("aria-selected") === "true",
      })),
      list.indexOf(item),
    );
    for (const [position, checked] of changes) {
      const node = list[position];
      const role = node.getAttribute("role");
      const attribute = role === "option" ? "aria-selected" : "aria-checked";
      node.setAttribute(attribute, String(checked));
    }
    const checkedAttr =
      item.getAttribute("aria-checked") ?? item.getAttribute("aria-selected");
    group.dispatchEvent(
      new CustomEvent("m3-list-select", {
        bubbles: true,
        detail: {
          item,
          value: (
            item.dataset.value ??
            item.querySelector(".m3-list__label")?.textContent ??
            item.getAttribute("aria-label") ??
            item.textContent ??
            ""
          ).trim(),
          checked: checkedAttr === "true",
        },
      }),
    );
  };

  group.addEventListener("keydown", onKeydown);
  group.addEventListener("focusin", onFocusIn);
  group.addEventListener("click", onClick);

  const api = {
    destroy() {
      group.removeEventListener("keydown", onKeydown);
      group.removeEventListener("focusin", onFocusIn);
      group.removeEventListener("click", onClick);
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

function rovingListItems(group) {
  return [...group.querySelectorAll(ROVING_ITEM_SELECTOR)];
}

function isRovingExcluded(item) {
  const listItem = item.closest(".m3-list__item");
  return (
    item.disabled === true ||
    item.hasAttribute("disabled") ||
    item.getAttribute("aria-disabled") === "true" ||
    listItem?.classList.contains("m3-list__item--disabled") === true ||
    listItem?.getAttribute("aria-disabled") === "true"
  );
}

function rovingItems(group) {
  return rovingListItems(group).filter((item) => !isRovingExcluded(item));
}

function isSelectedRow(item) {
  const listItem = item.closest(".m3-list__item");
  const current = item.getAttribute("aria-current");
  return (
    (current !== null && current !== "false") ||
    item.getAttribute("aria-selected") === "true" ||
    item.getAttribute("aria-pressed") === "true" ||
    listItem?.classList.contains("m3-list__item--selected") === true
  );
}

/* Un solo tab-stop entre las filas habilitadas; las deshabilitadas (propias o
 * por el `.m3-list__item` que las contiene) siempre quedan en -1. */
function roveRow(group, active) {
  for (const item of rovingListItems(group)) {
    item.tabIndex =
      item === active && !isRovingExcluded(item) ? 0 : -1;
  }
}

/**
 * Roving opt-in para listas estándar de acción única: el tab-stop inicial es
 * el ítem seleccionado (si lo hay) o el primero; las flechas y Home/End mueven
 * el foco sin interceptar Enter/Space, que activan el enlace o botón nativo.
 * @param {Element} group
 * @param {{ rtl?: boolean | null }} [options]
 * @returns {{ destroy(): void }}
 */
export function initRovingList(group, { rtl = null } = {}) {
  if (!(group instanceof HTMLElement)) {
    throw new TypeError("initRovingList necesita un elemento.");
  }
  if (rovingViews.has(group)) return rovingViews.get(group);

  const initial = new Map(
    rovingListItems(group).map((item) => [
      item,
      item.getAttribute("tabindex"),
    ]),
  );
  const list = rovingItems(group);
  const selectedIndex = initialIndex(list.map(isSelectedRow));
  const first = list[selectedIndex] ?? null;
  roveRow(group, first);

  const isRtl = () =>
    rtl ?? getComputedStyle(group).direction === "rtl";

  const onKeydown = (event) => {
    if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) {
      return;
    }
    const items = rovingItems(group);
    if (items.length === 0) return;
    const index = items.indexOf(document.activeElement);
    if (index === -1) return;
    const target = nextListIndex(index, event.key, items.length, isRtl());
    if (target === null) return;
    event.preventDefault();
    roveRow(group, items[target]);
    items[target].focus();
  };

  const onFocusIn = (event) => {
    if (rovingItems(group).includes(event.target)) {
      roveRow(group, event.target);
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
      rovingViews.delete(group);
    },
  };

  rovingViews.set(group, api);
  return api;
}

export function initRovingLists(scope = document) {
  const lists = [];
  if (
    typeof Element !== "undefined" &&
    scope instanceof Element &&
    scope.matches(ROVING_SELECTOR)
  ) {
    lists.push(scope);
  }
  lists.push(...scope.querySelectorAll(ROVING_SELECTOR));
  return lists.map((group) => initRovingList(group));
}

if (typeof document !== "undefined" && !globalThis.__M3_MANUAL_INIT__) {
  const boot = () => {
    if (document.querySelector(GROUP_SELECTOR)) initLists();
    if (document.querySelector(ROVING_SELECTOR)) initRovingLists();
  };
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot, { once: true });
  } else {
    boot();
  }
}

export { initList, initLists };
