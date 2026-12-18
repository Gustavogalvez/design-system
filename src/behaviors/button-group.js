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
 *   mueve a un menú de desbordamiento (los ítems de selección se exponen como
 *   `menuitemcheckbox` con `aria-checked` sincronizado).
 * - `data-auto-lines`: recalcula con ResizeObserver las clases de extremo de
 *   línea (`--line-start` / `--line-end`) cuando el grupo connected envuelve.
 *
 * Teclado (siempre en grupos inicializados): roving `tabindex` (una parada de
 * tabulación), flechas izquierda/derecha con espejado RTL, Home y End. Mueven
 * el foco; Espacio/Enter activan el botón nativo.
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
import { computeOverflow } from "./_overflow.js";

const ROOT_SELECTOR = "[data-m3-button-group]";
const ITEM_SELECTOR = ":scope > .m3-button, :scope > .m3-icon-button";
const OVERFLOWED = "m3-button-group__item--overflowed";
const OVERFLOW_END = "m3-button-group__item--overflow-end";
const LINE_START = "m3-button-group__item--line-start";
const LINE_END = "m3-button-group__item--line-end";
const PRESSED = "is-pressing";
const ACTIVE = "m3-button-group--overflow-active";
const INSTANCES = new WeakMap();

let uid = 0;

export { computeOverflow };

/**
 * Agrupa posiciones verticales (p. ej. el centro de cada botón) en líneas y
 * devuelve, para cada ítem, si es el primero y/o el último de su línea. La
 * tolerancia absorbe diferencias subpíxel del layout.
 * @param {number[]} positions
 * @param {number} [tolerance=1]
 * @returns {{ lineStart: boolean, lineEnd: boolean }[]}
 */
export function computeLineExtents(positions, tolerance = 1) {
  const extents = positions.map(() => ({ lineStart: false, lineEnd: false }));
  if (positions.length === 0) return extents;
  let rowStart = 0;
  for (let index = 1; index <= positions.length; index += 1) {
    const endOfRow =
      index === positions.length ||
      Math.abs(positions[index] - positions[rowStart]) > tolerance;
    if (!endOfRow) continue;
    extents[rowStart].lineStart = true;
    extents[index - 1].lineEnd = true;
    rowStart = index;
  }
  return extents;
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

function isRtl(element) {
  return getComputedStyle(element).direction === "rtl";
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
    this.menuEntries = [];
    this.scheduleMeasure = this.scheduleMeasure.bind(this);
    this.syncSelection = this.syncSelection.bind(this);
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
    this.menuTrigger = trigger;
    this.root.addEventListener("m3-button-group-change", this.syncSelection);
    trigger.addEventListener("click", this.syncSelection);
    this.menuController = initMenu(trigger);

    /* La selección puede mantenerla el consumidor sin `data-select` o cambiar
     * fuera de un click; el observer mantiene el menú sincronizado. */
    this.attributeObserver = new MutationObserver((mutations) => {
      if (mutations.some((mutation) => this.buttons.includes(mutation.target))) {
        this.syncSelection();
      }
    });
    for (const button of this.buttons) {
      this.attributeObserver.observe(button, {
        attributes: true,
        attributeFilter: ["aria-pressed", "disabled", "aria-disabled"],
      });
    }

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
    /* Mide anchos intrínsecos: sin `flex-shrink: 0` el contenedor nowrap
       encogía los botones (y partía etiquetas en dos líneas) en vez de enviar
       los sobrantes al menú. Se restaura el `flex` inline de cada botón. */
    const previousFlex = this.buttons.map((button) => ({
      value: button.style.getPropertyValue("flex"),
      priority: button.style.getPropertyPriority("flex"),
    }));
    for (const button of this.buttons) {
      button.style.setProperty("flex", "0 0 auto", "important");
    }
    let widths;
    let overflowWidth;
    try {
      widths = this.buttons.map(
        (button) => button.getBoundingClientRect().width,
      );
      overflowWidth = this.overflowRoot.getBoundingClientRect().width;
    } finally {
      for (const [index, button] of this.buttons.entries()) {
        const original = previousFlex[index];
        if (original.value) {
          button.style.setProperty("flex", original.value, original.priority);
        } else {
          button.style.removeProperty("flex");
        }
      }
    }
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
    this.root.dispatchEvent(new CustomEvent("m3-button-group-overflow"));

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
    this.menuEntries = [];
    for (const button of this.buttons.slice(this.visibleCount)) {
      const item = document.createElement("button");
      item.type = "button";
      item.className = "m3-menu__item";
      const icon = cloneIcon(button);
      if (icon) item.append(icon);
      const label = document.createElement("span");
      label.className = "m3-button__label";
      label.textContent = buttonLabel(button);
      item.append(label);
      item.addEventListener("click", () => {
        if (isDisabled(button)) return;
        button.click();
        this.syncSelection();
        this.menuController?.close();
      });
      this.menuEntries.push([item, button]);
      this.menu.append(item);
    }
    this.syncSelection();
  }

  /** Refleja el estado de alternancia y deshabilitado de los ítems ocultos. */
  syncSelection() {
    for (const [item, button] of this.menuEntries) {
      item.disabled = button.disabled;
      if (button.getAttribute("aria-disabled") === "true") {
        item.setAttribute("aria-disabled", "true");
      } else {
        item.removeAttribute("aria-disabled");
      }
      if (!button.hasAttribute("aria-pressed")) {
        item.setAttribute("role", "menuitem");
        item.removeAttribute("aria-checked");
        continue;
      }
      item.setAttribute("role", "menuitemcheckbox");
      item.setAttribute(
        "aria-checked",
        button.getAttribute("aria-pressed") === "true" ? "true" : "false",
      );
    }
  }

  destroy() {
    window.removeEventListener("resize", this.scheduleMeasure);
    this.root.removeEventListener("m3-button-group-change", this.syncSelection);
    this.menuTrigger?.removeEventListener("click", this.syncSelection);
    this.attributeObserver?.disconnect();
    this.resizeObserver?.disconnect();
    if (this.frame !== null) cancelAnimationFrame(this.frame);
    for (const button of this.buttons) {
      button.classList.remove(OVERFLOWED, OVERFLOW_END);
    }
    this.menuEntries = [];
    this.menuController?.destroy();
    this.overflowRoot?.remove();
    this.root.classList.remove(ACTIVE);
    this.visibleCount = -1;
    return true;
  }
}

class RovingController {
  constructor(root) {
    this.root = root;
    this.previousTabIndex = new Map();
    this.observedButtons = new WeakSet();
    this.tabStop = null;
    this.onKeyDown = this.onKeyDown.bind(this);
    this.onFocusIn = this.onFocusIn.bind(this);
    this.onClick = this.onClick.bind(this);
    this.onOverflow = this.onOverflow.bind(this);
    this.onMutations = this.onMutations.bind(this);
    this.init();
  }

  init() {
    this.mutations = new MutationObserver(this.onMutations);
    this.mutations.observe(this.root, { childList: true });
    this.syncButtons();
    this.setTabStop(this.available()[0] ?? null);
    this.root.addEventListener("keydown", this.onKeyDown);
    this.root.addEventListener("focusin", this.onFocusIn);
    this.root.addEventListener("click", this.onClick);
    this.root.addEventListener("m3-button-group-overflow", this.onOverflow);
  }

  /** Registra los botones directos presentes y los que se añadan después. */
  syncButtons() {
    for (const button of directItems(this.root)) {
      if (this.observedButtons.has(button)) continue;
      this.observedButtons.add(button);
      this.previousTabIndex.set(button, button.getAttribute("tabindex"));
      this.mutations.observe(button, {
        attributes: true,
        attributeFilter: ["disabled", "aria-disabled", "hidden"],
      });
    }
  }

  isUnavailable(button) {
    return (
      isDisabled(button) ||
      button.hidden ||
      button.classList.contains(OVERFLOWED) ||
      button.parentElement !== this.root
    );
  }

  available() {
    return directItems(this.root).filter(
      (button) => !this.isUnavailable(button),
    );
  }

  setTabStop(target) {
    this.tabStop = target;
    for (const button of directItems(this.root)) {
      const unavailable = this.isUnavailable(button);
      button.tabIndex = button === target && !unavailable ? 0 : -1;
    }
  }

  ensureTabStop() {
    if (this.tabStop && !this.isUnavailable(this.tabStop)) {
      this.setTabStop(this.tabStop);
      return;
    }
    this.setTabStop(this.available()[0] ?? null);
  }

  onMutations() {
    this.syncButtons();
    this.ensureTabStop();
  }

  focusButton(target) {
    if (!target) return;
    this.setTabStop(target);
    target.focus();
  }

  directButton(event) {
    const button =
      event.target instanceof Element
        ? event.target.closest(".m3-button, .m3-icon-button")
        : null;
    if (!button || this.isUnavailable(button)) {
      return null;
    }
    return button;
  }

  onKeyDown(event) {
    if (
      event.defaultPrevented ||
      event.altKey ||
      event.ctrlKey ||
      event.metaKey ||
      (event.key !== "ArrowLeft" &&
        event.key !== "ArrowRight" &&
        event.key !== "Home" &&
        event.key !== "End")
    ) {
      return;
    }
    const current = this.directButton(event);
    if (!current) return;
    const buttons = this.available();
    const index = buttons.indexOf(current);
    if (index === -1) return;
    const rtl = isRtl(this.root);
    let next;
    switch (event.key) {
      case "ArrowRight":
        next = buttons[(index + (rtl ? -1 : 1) + buttons.length) % buttons.length];
        break;
      case "ArrowLeft":
        next = buttons[(index + (rtl ? 1 : -1) + buttons.length) % buttons.length];
        break;
      case "Home":
        next = buttons[0];
        break;
      default:
        next = buttons[buttons.length - 1];
        break;
    }
    if (!next) return;
    event.preventDefault();
    this.focusButton(next);
  }

  onFocusIn(event) {
    const button = this.directButton(event);
    if (button) this.setTabStop(button);
  }

  onClick(event) {
    const button = this.directButton(event);
    if (button) this.setTabStop(button);
  }

  onOverflow() {
    this.ensureTabStop();
  }

  destroy() {
    this.root.removeEventListener("keydown", this.onKeyDown);
    this.root.removeEventListener("focusin", this.onFocusIn);
    this.root.removeEventListener("click", this.onClick);
    this.root.removeEventListener("m3-button-group-overflow", this.onOverflow);
    this.mutations?.disconnect();
    for (const [button, value] of this.previousTabIndex) {
      if (value === null) button.removeAttribute("tabindex");
      else button.setAttribute("tabindex", value);
    }
    this.previousTabIndex.clear();
    this.tabStop = null;
  }
}

class AutoLinesController {
  constructor(root) {
    this.root = root;
    this.frame = null;
    this.previousClasses = new Map();
    this.scheduleMeasure = this.scheduleMeasure.bind(this);
    this.init();
  }

  init() {
    for (const button of directItems(this.root)) {
      this.previousClasses.set(button, {
        start: button.classList.contains(LINE_START),
        end: button.classList.contains(LINE_END),
      });
    }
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
    if (!this.root.isConnected) return;
    const buttons = directItems(this.root);
    for (const button of buttons) {
      if (!this.previousClasses.has(button)) {
        this.previousClasses.set(button, {
          start: button.classList.contains(LINE_START),
          end: button.classList.contains(LINE_END),
        });
      }
    }
    const visible = buttons.filter(
      (button) =>
        !button.classList.contains(OVERFLOWED) &&
        button.getClientRects().length > 0,
    );
    const centers = visible.map((button) => {
      const rect = button.getBoundingClientRect();
      return rect.top + rect.height / 2;
    });
    const extents = computeLineExtents(centers);
    visible.forEach((button, index) => {
      button.classList.toggle(LINE_START, extents[index].lineStart);
      button.classList.toggle(LINE_END, extents[index].lineEnd);
    });
  }

  destroy() {
    window.removeEventListener("resize", this.scheduleMeasure);
    this.resizeObserver?.disconnect();
    if (this.frame !== null) cancelAnimationFrame(this.frame);
    for (const button of directItems(this.root)) {
      const previous = this.previousClasses.get(button) ?? {
        start: false,
        end: false,
      };
      button.classList.toggle(LINE_START, previous.start);
      button.classList.toggle(LINE_END, previous.end);
    }
    this.previousClasses.clear();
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
    this.destroyed = false;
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
    this.roving = new RovingController(root);
    this.autoLines = root.hasAttribute("data-auto-lines")
      ? new AutoLinesController(root)
      : null;
    INSTANCES.set(root, this);
  }

  destroy() {
    if (this.destroyed) return true;
    this.destroyed = true;
    this.autoLines?.destroy();
    this.roving?.destroy();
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
