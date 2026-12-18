import { initMenu } from "./menu.js";
import {
  availableWidth,
  computeOverflow,
  itemCost,
} from "./_overflow.js";

/**
 * Toolbar: navegación por flechas con un solo tab-stop.
 *
 * Un `role="toolbar"` promete que las flechas mueven el foco entre controles y
 * que `Tab` no recorre uno a uno. Este módulo aplica roving tabindex sin tocar
 * el markup: el primer control habilitado queda tabulable y el resto a −1.
 *
 * Uso:
 *   import { initToolbars } from "./src/behaviors/toolbar.js";
 *   initToolbars();            // todas las [role="toolbar"] del documento
 *   initToolbar(el);           // una sola, devuelve { destroy() }
 */

const SELECTOR = '[role="toolbar"]';
const FOCUSABLE =
  'button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';
const OVERFLOW_ATTR = "data-m3-toolbar-overflow";
const ACTION_SELECTOR =
  ":scope > .m3-toolbar__action, :scope > .m3-icon-button, :scope > .m3-button";
const OVERFLOWED = "m3-toolbar__action--overflowed";
const OVERFLOW = "m3-toolbar__overflow";
/* El indicador de overflow es un icon button de caja 40 con el mismo margen
 * de 4 px por lado que una acción (ver `.m3-toolbar__overflow`), así que su
 * coste real en la fila es 48: reservar solo 40 desbordaba la píldora 8 px. */
const OVERFLOW_BOX = 40;
const ACTION_MARGIN = 4;
const OVERFLOW_TRIGGER = itemCost(
  OVERFLOW_BOX,
  ACTION_MARGIN,
  ACTION_MARGIN,
);

const views = new WeakMap();

function items(toolbar) {
  return [...toolbar.querySelectorAll(FOCUSABLE)].filter(
    (el) =>
      !el.hidden &&
      !el.closest("[hidden]") &&
      !el.closest(".m3-menu") &&
      el.getAttribute("aria-disabled") !== "true",
  );
}

function actions(toolbar) {
  return [...toolbar.querySelectorAll(ACTION_SELECTOR)].filter(
    (el) => !el.closest(`.${OVERFLOW}`),
  );
}

/** Deja un único control en el orden de tabulación. */
function rove(toolbar, active) {
  for (const item of items(toolbar)) {
    item.tabIndex = item === active ? 0 : -1;
  }
}

function initToolbar(toolbar, { rtl = null } = {}) {
  if (!(toolbar instanceof HTMLElement)) {
    throw new TypeError("initToolbar necesita un elemento.");
  }
  if (views.has(toolbar)) return views.get(toolbar);

  const doc = toolbar.ownerDocument;
  const isRtl = () =>
    rtl ?? getComputedStyle(toolbar).direction === "rtl";
  const isVertical = () =>
    toolbar.getAttribute("aria-orientation") === "vertical" ||
    getComputedStyle(toolbar).flexDirection === "column";

  const onKeydown = (event) => {
    if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) {
      return;
    }
    /* El menú de overflow vive dentro de la toolbar: sus flechas, Home y End
     * son suyos y no deben mover el foco de la barra. */
    if (event.target instanceof Element && event.target.closest(".m3-menu")) return;

    const list = items(toolbar);
    if (list.length === 0) return;

    const index = list.indexOf(doc.activeElement);
    const step = isRtl() ? -1 : 1;
    let next;

    if (isVertical()) {
      switch (event.key) {
        case "ArrowDown":
          next = list[(index + 1) % list.length];
          break;
        case "ArrowUp":
          next = list[(index - 1 + list.length) % list.length];
          break;
        case "Home":
          next = list[0];
          break;
        case "End":
          next = list[list.length - 1];
          break;
        default:
          return;
      }
    } else {
      switch (event.key) {
        case "ArrowRight":
          next = list[(index + step + list.length) % list.length];
          break;
        case "ArrowLeft":
          next = list[(index - step + list.length) % list.length];
          break;
        case "Home":
          next = list[0];
          break;
        case "End":
          next = list[list.length - 1];
          break;
        default:
          return;
      }
    }

    event.preventDefault();
    rove(toolbar, next);
    next.focus();
  };

  /* Al enfocar con el ratón, el control tocado pasa a ser el tabulable. */
  const onFocusIn = (event) => {
    if (items(toolbar).includes(event.target)) {
      rove(toolbar, event.target);
    }
  };

  function initOverflow() {
    const initial = new Map(
      actions(toolbar).map((item) => [
        item,
        { hidden: item.hidden, tabIndex: item.getAttribute("tabindex") },
      ]),
    );
    let anchor = null;
    let trigger = null;
    let menu = null;
    let menuController = null;
    let signature = "";
    let frame = 0;
    let observer = null;

    function labelOf(item) {
      const label = item.getAttribute("aria-label");
      if (label) return label.trim();
      const clone = item.cloneNode(true);
      clone.querySelectorAll(".m3-icon").forEach((node) => node.remove());
      return clone.textContent.replace(/\s+/g, " ").trim() || "Acción";
    }

    function glyphOf(item) {
      return item.querySelector(".m3-icon")?.textContent.trim() ?? "";
    }

    function buildMenu(overflowed) {
      const nextSignature = overflowed
        .map((item) => `${labelOf(item)}:${item.getAttribute("aria-pressed") ?? ""}`)
        .join("|");
      if (nextSignature === signature) return;
      signature = nextSignature;

      if (menuController?.isOpen) {
        menuController.close({
          returnFocus: menu.contains(doc.activeElement),
        });
      }
      menu.replaceChildren();

      for (const item of overflowed) {
        const pressed = item.getAttribute("aria-pressed");
        const menuItem = doc.createElement("button");
        menuItem.type = "button";
        menuItem.className = "m3-menu__item";
        menuItem.setAttribute(
          "role",
          pressed === null ? "menuitem" : "menuitemcheckbox",
        );
        if (pressed !== null) menuItem.setAttribute("aria-checked", pressed);
        if (item.disabled) menuItem.disabled = true;
        const ariaDisabled = item.getAttribute("aria-disabled");
        if (ariaDisabled !== null) menuItem.setAttribute("aria-disabled", ariaDisabled);

        const leading = doc.createElement("span");
        leading.className = "m3-menu__leading";
        const glyph = glyphOf(item);
        if (pressed !== null) {
          const check = doc.createElement("span");
          check.className = "m3-menu__check";
          const checkIcon = doc.createElement("span");
          checkIcon.className = "m3-icon";
          checkIcon.setAttribute("aria-hidden", "true");
          checkIcon.textContent = "check";
          check.append(checkIcon);
          leading.append(check);
        } else if (glyph) {
          const icon = doc.createElement("span");
          icon.className = "m3-icon";
          icon.setAttribute("aria-hidden", "true");
          icon.textContent = glyph;
          leading.append(icon);
        }

        const text = doc.createElement("span");
        text.className = "m3-menu__text";
        const label = doc.createElement("span");
        label.className = "m3-menu__label";
        label.textContent = labelOf(item);
        text.append(label);

        menuItem.append(leading, text);
        menuItem.addEventListener("click", () => {
          item.click();
          if (pressed !== null) {
            menuItem.setAttribute(
              "aria-checked",
              item.getAttribute("aria-pressed") ?? "false",
            );
          }
        });
        menu.append(menuItem);
      }
    }

    function ensureAnchor() {
      if (anchor) return;
      anchor = doc.createElement("div");
      anchor.className = `m3-menu-anchor ${OVERFLOW}`;

      trigger = doc.createElement("button");
      trigger.type = "button";
      trigger.className = "m3-icon-button m3-toolbar__overflow-trigger";
      trigger.setAttribute("data-m3-menu-trigger", "");
      trigger.setAttribute("aria-label", "Más acciones");
      const icon = doc.createElement("span");
      icon.className = "m3-icon";
      icon.setAttribute("aria-hidden", "true");
      icon.textContent = "more_horiz";
      trigger.append(icon);

      menu = doc.createElement("div");
      menu.className = "m3-menu";
      menu.setAttribute("role", "menu");
      menu.setAttribute("popover", "manual");
      menu.setAttribute("aria-label", "Más acciones");

      anchor.append(trigger, menu);
      toolbar.append(anchor);
      menuController = initMenu(trigger);
    }

    function removeAnchor() {
      const hadFocus = Boolean(anchor && anchor.contains(doc.activeElement));
      menuController?.destroy();
      menuController = null;
      anchor?.remove();
      anchor = null;
      trigger = null;
      menu = null;
      signature = "";
      if (hadFocus) items(toolbar)[0]?.focus();
    }

    function measure() {
      const style = getComputedStyle(toolbar);
      const paddingStart = Number.parseFloat(style.paddingLeft) || 0;
      const paddingEnd = Number.parseFloat(style.paddingRight) || 0;

      /* Los ítems que el consumidor ocultó no participan; los que ocultó este
       * módulo se restauran para medirlos otra vez. */
      const list = actions(toolbar).filter(
        (item) => !initial.get(item)?.hidden,
      );
      for (const item of list) {
        item.hidden = false;
        item.classList.remove(OVERFLOWED);
      }

      /* El ancho usado de la propia barra ya resuelve `min(100%, max-inline-size)`
         y el margen externo de 16 aunque `getComputedStyle(...).maxInlineSize`
         devuelva un `min(...)` no parseable; medir el padre sobrestimaba el
         hueco en ventanas estrechas. */
      const toolbarWidth = toolbar.getBoundingClientRect().width;
      const available = availableWidth(
        toolbarWidth,
        Number.parseFloat(style.maxInlineSize),
        paddingStart,
        paddingEnd,
      );
      const gap = Number.parseFloat(style.columnGap) || 0;

      if (available <= 0 || list.length === 0) {
        removeAnchor();
        return;
      }

      const activeBefore = doc.activeElement;
      const widths = list.map((item) => {
        const itemStyle = getComputedStyle(item);
        return itemCost(
          item.getBoundingClientRect().width || item.offsetWidth || 0,
          Number.parseFloat(itemStyle.marginLeft) || 0,
          Number.parseFloat(itemStyle.marginRight) || 0,
        );
      });
      const result = computeOverflow(widths, gap, available, OVERFLOW_TRIGGER);
      if (!result.overflow) {
        removeAnchor();
        return;
      }

      ensureAnchor();
      list.forEach((item, index) => {
        const hidden = index >= result.visibleCount;
        item.hidden = hidden;
        item.classList.toggle(OVERFLOWED, hidden);
        if (hidden) item.tabIndex = -1;
      });
      buildMenu(list.slice(result.visibleCount));

      /* Si el foco estaba en una acción que acaba de pasar al menú, se mueve
       * al primer control visible para no dejarlo en el body. */
      if (
        activeBefore &&
        list.includes(activeBefore) &&
        activeBefore.hidden
      ) {
        items(toolbar)[0]?.focus();
      }

      /* Si el tabbable actual quedó oculto, el primero visible pasa a serlo. */
      const visible = items(toolbar);
      if (!visible.some((item) => item.tabIndex === 0)) {
        if (visible[0]) rove(toolbar, visible[0]);
      }
    }

    function schedule() {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        measure();
      });
    }

    const onResize = () => schedule();
    if (typeof ResizeObserver === "function") {
      observer = new ResizeObserver(schedule);
      observer.observe(toolbar.parentElement ?? toolbar);
    }
    window.addEventListener("resize", onResize);
    measure();

    return {
      destroy() {
        observer?.disconnect();
        window.removeEventListener("resize", onResize);
        if (frame) cancelAnimationFrame(frame);
        removeAnchor();
        for (const [item, state] of initial) {
          item.hidden = state.hidden;
          item.classList.remove(OVERFLOWED);
          if (state.tabIndex === null) item.removeAttribute("tabindex");
          else item.setAttribute("tabindex", state.tabIndex);
        }
      },
    };
  }

  toolbar.addEventListener("keydown", onKeydown);
  toolbar.addEventListener("focusin", onFocusIn);

  /* El overflow es horizontal (mide anchos): en una toolbar vertical de 64 px
     ocultaría todas las acciones. En vertical se omite y quedan el roving y
     las flechas ↑/↓. */
  const overflow =
    toolbar.hasAttribute(OVERFLOW_ATTR) && !isVertical() ? initOverflow() : null;
  const initialTab = new Map(
    items(toolbar).map((item) => [item, item.getAttribute("tabindex")]),
  );
  const initial = items(toolbar)[0];
  if (initial) rove(toolbar, initial);

  const api = {
    destroy() {
      overflow?.destroy();
      toolbar.removeEventListener("keydown", onKeydown);
      toolbar.removeEventListener("focusin", onFocusIn);
      for (const [item, value] of initialTab) {
        if (value === null) item.removeAttribute("tabindex");
        else item.setAttribute("tabindex", value);
      }
      views.delete(toolbar);
    },
  };

  views.set(toolbar, api);
  return api;
}

function initToolbars(scope = document) {
  const roots = [];
  /* Igual que el resto de módulos: el propio ámbito cuenta si es una toolbar. */
  if (
    typeof Element !== "undefined" &&
    scope instanceof Element &&
    scope.matches(SELECTOR)
  ) {
    roots.push(scope);
  }
  roots.push(...scope.querySelectorAll(SELECTOR));
  return roots.map((el) => initToolbar(el));
}

if (typeof document !== "undefined" && !globalThis.__M3_MANUAL_INIT__) {
  const boot = () => {
    if (document.querySelector(SELECTOR)) initToolbars();
  };
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot, { once: true });
  } else {
    boot();
  }
}

export { initToolbar, initToolbars };
