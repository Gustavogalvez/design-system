/**
 * Button group — selección, ancho animado y overflow (ESM, sin dependencias).
 *
 * El CSS dibuja el grupo y sus estados; este módulo aporta lo que el navegador
 * no resuelve:
 *
 * - `data-select="single|multiple"`: mantiene `aria-pressed` en los botones.
 * - `data-animate-width`: marca el botón pulsado para que el CSS lo expanda y
 *   comprima a sus vecinos.
 * - `data-overflow="auto"`: mide el grupo, oculta los ítems que no caben y los
 *   mueve a un menú de desbordamiento.
 *
 * Contrato de markup:
 *
 *   <div class="m3-button-group m3-button-group--connected"
 *        data-m3-button-group data-select="single"
 *        data-animate-width data-overflow="auto">
 *     <button class="m3-button m3-button--tonal" aria-pressed="true">Día</button>
 *     <button class="m3-button m3-button--tonal" aria-pressed="false">Semana</button>
 *   </div>
 *
 * Sin `data-m3-button-group` el CSS sigue funcionando; el behavior es opcional.
 */

import { initMenu } from "./menu.js";

const ROOT_SELECTOR = "[data-m3-button-group]";
const ITEM_SELECTOR = ":scope > .m3-button, :scope > .m3-icon-button";
const OVERFLOWED = "m3-button-group__item--overflowed";
const OVERFLOW_END = "m3-button-group__item--overflow-end";
const PRESSED = "is-pressing";
const ACTIVE = "m3-button-group--overflow-active";
const INSTANCES = new WeakMap();

let uid = 0;

/**
 * Calcula cuántos ítems caben dejando espacio para el botón de overflow.
 * @param {number[]} widths Anchos medidos de los ítems.
 * @param {number} gap Separación entre ítems.
 * @param {number} available Ancho disponible del grupo.
 * @param {number} overflowWidth Ancho del botón de overflow.
 * @returns {{visibleCount: number, overflow: boolean}}
 */
export function computeOverflow(widths, gap, available, overflowWidth) {
  if (widths.length === 0) return { visibleCount: 0, overflow: false };

  const total = widths.reduce(
    (sum, width, index) => sum + width + (index === 0 ? 0 : gap),
    0,
  );
  if (total <= available) {
    return { visibleCount: widths.length, overflow: false };
  }

  const budget = available - overflowWidth - gap;
  let used = 0;
  let visibleCount = 0;
  for (const width of widths) {
    const next = used + (visibleCount === 0 ? 0 : gap) + width;
    if (next > budget) break;
    used = next;
    visibleCount += 1;
  }
  return { visibleCount, overflow: true };
}

/**
 * Devuelve el conjunto de índices presionados tras activar uno.
 * @param {Set<number>} current
 * @param {number} index
 * @param {"single" | "multiple"} mode
 * @returns {Set<number>}
 */
export function pressedAfterClick(current, index, mode) {
  const next = new Set(current);
  if (mode === "single") {
    next.clear();
    next.add(index);
    return next;
  }
  if (next.has(index)) next.delete(index);
  else next.add(index);
  return next;
}

function directItems(root) {
  return [...root.querySelectorAll(ITEM_SELECTOR)];
}

function buttonLabel(button) {
  return (
    button.querySelector(".m3-button__label")?.textContent?.trim() ||
    button.getAttribute("aria-label") ||
    button.textContent.trim()
  );
}

function isDisabled(button) {
  return button.disabled || button.getAttribute("aria-disabled") === "true";
}

function cloneIcon(button) {
  const icon = button.querySelector(".m3-icon");
  if (!icon) return null;
  const clone = icon.cloneNode(true);
  clone.setAttribute("aria-hidden", "true");
  return clone;
}

class SelectionController {
  constructor(root, mode) {
    this.root = root;
    this.mode = mode;
    this.buttons = null;
    this.onClick = this.onClick.bind(this);
    this.init();
  }

  init() {
    const buttons = directItems(this.root);
    let hasPressed = false;
    for (const button of buttons) {
      const pressed = button.getAttribute("aria-pressed") === "true";
      if (pressed && hasPressed && this.mode === "single") {
        button.setAttribute("aria-pressed", "false");
      } else if (pressed) {
        hasPressed = true;
      } else if (!button.hasAttribute("aria-pressed")) {
        button.setAttribute("aria-pressed", "false");
      }
    }
    if (this.mode === "single" && !hasPressed && buttons.length > 0) {
      buttons[0].setAttribute("aria-pressed", "true");
    }
    this.root.addEventListener("click", this.onClick);
  }

  setButtons(buttons) {
    this.buttons = buttons;
  }

  onClick(event) {
    const button = event.target.closest(".m3-button, .m3-icon-button");
    if (!button || button.parentElement !== this.root || isDisabled(button)) {
      return;
    }
    const buttons = this.buttons ?? directItems(this.root);
    const index = buttons.indexOf(button);
    if (index === -1) return;
    const current = new Set(
      buttons.flatMap((item, itemIndex) =>
        item.getAttribute("aria-pressed") === "true" ? [itemIndex] : [],
      ),
    );
    const next = pressedAfterClick(current, index, this.mode);
    for (const [itemIndex, item] of buttons.entries()) {
      item.setAttribute("aria-pressed", next.has(itemIndex) ? "true" : "false");
    }
    this.root.dispatchEvent(
      new CustomEvent("m3-button-group-change", {
        bubbles: true,
        detail: {
          value:
            button.value ||
            button.getAttribute("aria-label") ||
            buttonLabel(button),
          index,
          pressed: next.has(index),
        },
      }),
    );
  }

  destroy() {
    this.root.removeEventListener("click", this.onClick);
    return true;
  }
}

class PressController {
  constructor(root) {
    this.root = root;
    this.pressedButton = null;
    this.onPointerDown = this.onPointerDown.bind(this);
    this.onPointerUp = this.onPointerUp.bind(this);
    this.onKeyDown = this.onKeyDown.bind(this);
    this.onKeyUp = this.onKeyUp.bind(this);
    this.init();
  }

  init() {
    this.root.addEventListener("pointerdown", this.onPointerDown);
    this.root.addEventListener("pointerup", this.onPointerUp);
    this.root.addEventListener("pointercancel", this.onPointerUp);
    this.root.addEventListener("pointerleave", this.onPointerUp);
    this.root.addEventListener("keydown", this.onKeyDown);
    this.root.addEventListener("keyup", this.onKeyUp);
    this.root.addEventListener("blur", this.onPointerUp, true);
  }

  onPointerDown(event) {
    if (event.button !== 0) return;
    const button = event.target.closest(".m3-button, .m3-icon-button");
    if (!button || button.parentElement !== this.root || isDisabled(button)) {
      return;
    }
    this.setPressed(button);
  }

  onKeyDown(event) {
    if (event.key !== " " && event.key !== "Enter") return;
    const button = event.target.closest(".m3-button, .m3-icon-button");
    if (!button || button.parentElement !== this.root || isDisabled(button)) {
      return;
    }
    this.setPressed(button);
  }

  setPressed(button) {
    this.clearPressed();
    this.pressedButton = button;
    button.dataset.pressed = "true";
    this.root.classList.add(PRESSED);
  }

  onPointerUp() {
    this.clearPressed();
  }

  onKeyUp(event) {
    if (event.key === " " || event.key === "Enter") this.clearPressed();
  }

  clearPressed() {
    if (!this.pressedButton) return;
    delete this.pressedButton.dataset.pressed;
    this.pressedButton = null;
    this.root.classList.remove(PRESSED);
  }

  destroy() {
    this.root.removeEventListener("pointerdown", this.onPointerDown);
    this.root.removeEventListener("pointerup", this.onPointerUp);
    this.root.removeEventListener("pointercancel", this.onPointerUp);
    this.root.removeEventListener("pointerleave", this.onPointerUp);
    this.root.removeEventListener("keydown", this.onKeyDown);
    this.root.removeEventListener("keyup", this.onKeyUp);
    this.root.removeEventListener("blur", this.onPointerUp, true);
    this.clearPressed();
    return true;
  }
}

class OverflowController {
  constructor(root) {
    this.root = root;
    this.buttons = directItems(root);
    this.visibleCount = -1;
    this.frame = null;
    this.menuController = null;
    this.scheduleMeasure = this.scheduleMeasure.bind(this);
    this.init();
  }

  init() {
    this.overflowRoot = document.createElement("div");
    this.overflowRoot.className = "m3-button-group__overflow m3-menu-anchor";
    this.overflowRoot.hidden = true;

    const trigger = document.createElement("button");
    trigger.type = "button";
    trigger.className =
      "m3-icon-button m3-icon-button--tonal m3-menu__trigger";
    trigger.setAttribute("aria-label", "Más acciones");
    trigger.setAttribute("aria-haspopup", "menu");
    trigger.setAttribute("aria-expanded", "false");
    const menuId = `m3-button-group-menu-${++uid}`;
    trigger.setAttribute("aria-controls", menuId);

    const icon = document.createElement("span");
    icon.className = "m3-icon";
    icon.setAttribute("aria-hidden", "true");
    icon.textContent = "more_horiz";
    trigger.append(icon);

    this.menu = document.createElement("div");
    this.menu.className = "m3-menu";
    this.menu.id = menuId;
    this.menu.setAttribute("role", "menu");
    this.menu.setAttribute(
      "aria-label",
      this.root.getAttribute("aria-label") || "Más acciones",
    );
    this.menu.setAttribute("popover", "manual");

    this.overflowRoot.append(trigger, this.menu);
    this.root.append(this.overflowRoot);
    this.root.classList.add(ACTIVE);
    this.menuController = initMenu(trigger);

    if (typeof ResizeObserver !== "undefined") {
      this.resizeObserver = new ResizeObserver(this.scheduleMeasure);
      this.resizeObserver.observe(this.root);
    }
    window.addEventListener("resize", this.scheduleMeasure);
    this.scheduleMeasure();
  }

  scheduleMeasure() {
    if (this.frame !== null) return;
    this.frame = requestAnimationFrame(() => {
      this.frame = null;
      this.measure();
    });
  }

  measure() {
    if (!this.root.isConnected || this.root.clientWidth === 0) return;

    for (const button of this.buttons) {
      button.classList.remove(OVERFLOWED);
    }
    this.overflowRoot.hidden = false;
    this.overflowRoot.style.visibility = "hidden";

    const styles = getComputedStyle(this.root);
    const gap = Number.parseFloat(styles.columnGap) || 0;
    const widths = this.buttons.map(
      (button) => button.getBoundingClientRect().width,
    );
    const overflowWidth = this.overflowRoot.getBoundingClientRect().width;
    const result = computeOverflow(
      widths,
      gap,
      this.root.clientWidth,
      overflowWidth,
    );

    this.overflowRoot.style.visibility = "";
    this.overflowRoot.hidden = !result.overflow;
    for (const [index, button] of this.buttons.entries()) {
      button.classList.toggle(
        OVERFLOWED,
        result.overflow && index >= result.visibleCount,
      );
      button.classList.remove(OVERFLOW_END);
    }
    this.buttons[result.visibleCount - 1]?.classList.add(OVERFLOW_END);

    if (result.visibleCount !== this.visibleCount) {
      const wasOpen = this.menuController?.isOpen;
      this.menuController?.close({ returnFocus: result.overflow });
      this.visibleCount = result.visibleCount;
      this.renderMenu();
      if (wasOpen && !result.overflow) {
        this.buttons[result.visibleCount - 1]?.focus();
      }
    }
    if (!result.overflow) this.menuController?.close({ returnFocus: false });
  }

  renderMenu() {
    this.menu.replaceChildren();
    for (const button of this.buttons.slice(this.visibleCount)) {
      const item = document.createElement("button");
      item.type = "button";
      item.className = "m3-menu__item";
      item.setAttribute("role", "menuitem");
      const icon = cloneIcon(button);
      if (icon) item.append(icon);
      const label = document.createElement("span");
      label.className = "m3-button__label";
      label.textContent = buttonLabel(button);
      item.append(label);
      const disabled = isDisabled(button);
      item.disabled = button.disabled;
      if (button.getAttribute("aria-disabled") === "true") {
        item.setAttribute("aria-disabled", "true");
      }
      item.addEventListener("click", () => {
        if (disabled) return;
        button.click();
        this.menuController?.close();
      });
      this.menu.append(item);
    }
  }

  destroy() {
    window.removeEventListener("resize", this.scheduleMeasure);
    this.resizeObserver?.disconnect();
    if (this.frame !== null) cancelAnimationFrame(this.frame);
    for (const button of this.buttons) {
      button.classList.remove(OVERFLOWED, OVERFLOW_END);
    }
    this.menuController?.destroy();
    this.overflowRoot?.remove();
    this.root.classList.remove(ACTIVE);
    this.visibleCount = -1;
    return true;
  }
}

export class ButtonGroup {
  /**
   * @param {HTMLElement} root Grupo con `data-m3-button-group`.
   * @param {object} [options]
   * @param {boolean} [options.overflow=true] Activa el overflow si el markup
   *   lo pide con `data-overflow="auto"`.
   */
  constructor(root, options = {}) {
    const existing = INSTANCES.get(root);
    if (existing) return existing;
    if (!(root instanceof HTMLElement)) {
      throw new TypeError("ButtonGroup necesita un elemento raíz");
    }

    this.root = root;
    const mode =
      root.dataset.select === "single"
        ? "single"
        : root.dataset.select === "multiple"
          ? "multiple"
          : null;
    this.selection = mode ? new SelectionController(root, mode) : null;
    this.press = root.hasAttribute("data-animate-width")
      ? new PressController(root)
      : null;
    this.overflow =
      options.overflow !== false && root.getAttribute("data-overflow") === "auto"
        ? new OverflowController(root)
        : null;
    this.selection?.setButtons(this.overflow?.buttons ?? null);
    INSTANCES.set(root, this);
  }

  destroy() {
    this.press?.destroy();
    this.overflow?.destroy();
    this.selection?.destroy();
    INSTANCES.delete(this.root);
    return true;
  }
}

/**
 * @param {HTMLElement} root
 * @param {object} [options]
 * @returns {ButtonGroup}
 */
export function initButtonGroup(root, options = {}) {
  const existing = INSTANCES.get(root);
  if (existing) return existing;
  const instance = new ButtonGroup(root, options);
  INSTANCES.set(root, instance);
  return instance;
}

/**
 * @param {Document | Element} [scope]
 * @returns {ButtonGroup[]}
 */
export function initButtonGroups(scope = document) {
  const roots = [];
  if (scope instanceof Element && scope.matches(ROOT_SELECTOR)) {
    roots.push(scope);
  }
  roots.push(...scope.querySelectorAll(ROOT_SELECTOR));
  return roots
    .map((root) => {
      try {
        return initButtonGroup(root);
      } catch (error) {
        console.error("[button-group]", error);
        return null;
      }
    })
    .filter(Boolean);
}

if (typeof document !== "undefined" && !globalThis.__M3_MANUAL_INIT__) {
  const boot = () => initButtonGroups();
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot, { once: true });
  } else {
    boot();
  }
}
