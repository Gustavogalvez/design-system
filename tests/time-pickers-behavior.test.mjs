import assert from "node:assert/strict";
import { test } from "node:test";
import { initTimePicker } from "../src/behaviors/time-picker.js";

/* Harness DOM mínimo (sin dependencias) para ejercitar los behaviors ESM en
   Node: atributos, dataset, eventos con burbuja, foco y scroll síncrono. */

class FakeClassList {
  constructor(element) {
    this.element = element;
    this.set = new Set();
  }
  syncFrom(text) {
    this.set = new Set(String(text ?? "").split(/\s+/).filter(Boolean));
  }
  add(...names) {
    for (const name of names) this.set.add(name);
  }
  remove(...names) {
    for (const name of names) this.set.delete(name);
  }
  toggle(name, force) {
    const on = force === undefined ? !this.set.has(name) : Boolean(force);
    if (on) this.set.add(name);
    else this.set.delete(name);
    return on;
  }
  contains(name) {
    return this.set.has(name);
  }
}

class FakeEvent {
  constructor(type, init = {}) {
    this.type = type;
    this.bubbles = Boolean(init.bubbles);
    this.defaultPrevented = false;
    this.key = init.key;
    this.detail = init.detail ?? 0;
    this.altKey = false;
    this.ctrlKey = false;
    this.metaKey = false;
    this._stopped = false;
  }
  preventDefault() {
    this.defaultPrevented = true;
  }
  stopPropagation() {
    this._stopped = true;
  }
}

function matchesChain(element, chain) {
  if (!matchesCompound(element, chain[chain.length - 1])) return false;
  let index = chain.length - 2;
  let current = element.parentElement;
  while (index >= 0 && current) {
    if (matchesCompound(current, chain[index])) index -= 1;
    current = current.parentElement;
  }
  return index < 0;
}

function matchesCompound(element, selector) {
  if (!selector || selector.includes(":scope") || selector.includes(":has")) {
    return false;
  }
  const tokens = selector.match(
    /[a-z0-9-]+|#[a-z0-9_-]+|\.[a-z0-9_-]+|\[[^\]]+\]/gi,
  );
  if (!tokens || tokens.join("") !== selector.replace(/\s+/g, "")) return false;
  for (const token of tokens) {
    if (token.startsWith("#")) {
      if (element.id !== token.slice(1)) return false;
    } else if (token.startsWith(".")) {
      if (!element.classList.contains(token.slice(1))) return false;
    } else if (token.startsWith("[")) {
      const match = /^\[([\w-]+)(?:="([^"]*)")?\]$/.exec(token);
      if (!match) return false;
      const [, name, value] = match;
      if (!element.hasAttribute(name)) return false;
      if (value !== undefined && element.getAttribute(name) !== value) {
        return false;
      }
    } else if (element.tagName !== token.toUpperCase()) {
      return false;
    }
  }
  return true;
}

class FakeElement {
  constructor(tag, document) {
    this.tagName = tag.toUpperCase();
    this.ownerDocument = document;
    this.children = [];
    this.parentElement = null;
    this.attributes = new Map();
    this.dataset = new Proxy(
      {},
      {
        set: (_, key, value) => {
          const name = `data-${String(key).replace(
            /[A-Z]/g,
            (char) => `-${char.toLowerCase()}`,
          )}`;
          this.attributes.set(name, String(value));
          return true;
        },
        get: (_, key) =>
          this.attributes.get(
            `data-${String(key).replace(
              /[A-Z]/g,
              (char) => `-${char.toLowerCase()}`,
            )}`,
          ),
      },
    );
    this.style = { setProperty: (name, value) => (this.style[name] = value) };
    this.classList = new FakeClassList(this);
    this.listeners = new Map();
    this._text = "";
    this.hidden = false;
    this.value = "";
    this.tabIndex = 0;
    this.disabled = false;
    this.scrollTop = 0;
    this.scrollLeft = 0;
    this.clientWidth = 100;
    this.clientHeight = 148;
    this.id = "";
  }
  set className(value) {
    this.setAttribute("class", value);
  }
  get className() {
    return this.getAttribute("class") ?? "";
  }
  set textContent(value) {
    this._text = String(value);
  }
  get textContent() {
    return this._text;
  }
  setAttribute(name, value) {
    value = String(value);
    this.attributes.set(name, value);
    if (name === "class") this.classList.syncFrom(value);
    if (name === "id") this.id = value;
    if (name === "value") this.value = value;
    if (name === "hidden") this.hidden = true;
    if (name === "disabled") this.disabled = true;
    if (name === "tabindex") this.tabIndex = Number(value);
  }
  getAttribute(name) {
    return this.attributes.has(name) ? this.attributes.get(name) : null;
  }
  hasAttribute(name) {
    return this.attributes.has(name);
  }
  removeAttribute(name) {
    this.attributes.delete(name);
    if (name === "hidden") this.hidden = false;
    if (name === "disabled") this.disabled = false;
  }
  append(...nodes) {
    for (const node of nodes) {
      node.parentElement = this;
      this.children.push(node);
    }
  }
  replaceChildren(...nodes) {
    this.children = [];
    this.append(...nodes);
  }
  matches(selector) {
    return selector
      .split(",")
      .some((part) => matchesCompound(this, part.trim()));
  }
  closest(selector) {
    let current = this;
    while (current) {
      if (current.matches(selector)) return current;
      current = current.parentElement;
    }
    return null;
  }
  querySelectorAll(selector) {
    const chains = selector
      .split(",")
      .map((part) => part.trim().split(/\s+/).filter(Boolean));
    const out = [];
    const walk = (node) => {
      for (const child of node.children) {
        if (chains.some((chain) => matchesChain(child, chain))) {
          out.push(child);
        }
        walk(child);
      }
    };
    walk(this);
    return out;
  }
  querySelector(selector) {
    return this.querySelectorAll(selector)[0] ?? null;
  }
  get nextElementSibling() {
    const siblings = this.parentElement?.children ?? [];
    const index = siblings.indexOf(this);
    return index >= 0 ? siblings[index + 1] ?? null : null;
  }
  addEventListener(type, handler) {
    if (!this.listeners.has(type)) this.listeners.set(type, []);
    this.listeners.get(type).push(handler);
  }
  removeEventListener(type, handler) {
    const list = this.listeners.get(type) ?? [];
    this.listeners.set(
      type,
      list.filter((item) => item !== handler),
    );
  }
  dispatchEvent(event) {
    if (!event.target) {
      try {
        Object.defineProperty(event, "target", {
          value: this,
          configurable: true,
        });
      } catch {
        /* evento nativo no extensible */
      }
    }
    for (const handler of [...(this.listeners.get(event.type) ?? [])]) {
      handler.call(this, event);
    }
    if (event.bubbles && this.parentElement && !event._stopped) {
      this.parentElement.dispatchEvent(event);
    }
    return !event.defaultPrevented;
  }
  focus() {
    this.ownerDocument.activeElement = this;
    this.dispatchEvent(new FakeEvent("focusin", { bubbles: true }));
  }
  blur() {
    if (this.ownerDocument.activeElement === this) {
      this.ownerDocument.activeElement = this.ownerDocument.body;
    }
    this.dispatchEvent(new FakeEvent("change", { bubbles: true }));
  }
  getBoundingClientRect() {
    if (this.classList.contains("m3-time-picker__scroll-option")) {
      return { left: 0, top: 0, right: 100, bottom: 52, width: 100, height: 52 };
    }
    if (this.classList.contains("m3-time-picker__scroll-field")) {
      return { left: 0, top: 0, right: 100, bottom: 148, width: 100, height: 148 };
    }
    return { left: 0, top: 0, right: 100, bottom: 30, width: 100, height: 30 };
  }
  scrollTo({ top = 0 } = {}) {
    this.scrollTop = top;
  }
}

class FakeDocument {
  constructor() {
    this.defaultView = {
      matchMedia: () => ({ matches: false }),
      getComputedStyle: () => ({ direction: "ltr" }),
      setTimeout: (fn, ms) => setTimeout(fn, ms),
      clearTimeout: (id) => clearTimeout(id),
    };
    this.documentElement = new FakeElement("html", this);
    this.body = new FakeElement("body", this);
    this.documentElement.append(this.body);
    this.activeElement = this.body;
  }
  createElement(tag) {
    return new FakeElement(tag, this);
  }
}

globalThis.Element = FakeElement;

const doc = new FakeDocument();

function el(tag, attrs = {}, children = []) {
  const node = doc.createElement(tag);
  for (const [name, value] of Object.entries(attrs)) {
    if (name === "text") node.textContent = value;
    else if (name === "hidden") node.hidden = Boolean(value);
    else if (name === "tabIndex") node.tabIndex = value;
    else node.setAttribute(name, value);
  }
  node.append(...children);
  return node;
}

function dispatch(target, type, init = {}) {
  const event = new FakeEvent(type, { bubbles: true, ...init });
  target.dispatchEvent(event);
  return event;
}

function periodGroup(attrs = {}) {
  return el(
    "div",
    { class: "m3-time-picker__period", role: "group", ...attrs },
    [
      el("button", {
        class: "m3-time-picker__period-button",
        type: "button",
        "data-m3-time-picker-period-button": "AM",
        "aria-pressed": "true",
        text: "AM",
      }),
      el("button", {
        class: "m3-time-picker__period-button",
        type: "button",
        "data-m3-time-picker-period-button": "PM",
        "aria-pressed": "false",
        text: "PM",
      }),
    ],
  );
}

function inputView(attrs = {}) {
  return el(
    "div",
    {
      class: "m3-time-picker__view m3-time-picker__view--input",
      "data-m3-time-picker-view": "input",
      hidden: true,
      ...attrs,
    },
    [
      el("div", { class: "m3-time-picker__selector" }, [
        el("input", {
          class: "m3-time-picker__input",
          type: "number",
          value: "10",
          "data-m3-time-picker-hour-input": "",
        }),
        el("input", {
          class: "m3-time-picker__input",
          type: "number",
          value: "10",
          "data-m3-time-picker-minute-input": "",
        }),
        periodGroup(),
      ]),
    ],
  );
}

function scrollField(kind, attrs = {}) {
  const isHour = kind === "hour";
  return el(
    "div",
    {
      class: "m3-time-picker__scroll-field",
      "data-m3-time-scroll-field": kind,
      "data-min": isHour ? "1" : "0",
      "data-max": isHour ? "12" : "59",
      "data-label": isHour ? "Hora" : "Minuto",
      ...attrs,
    },
    [
      el("div", {
        class: "m3-time-picker__scroll-list",
        "data-m3-time-scroll-list": "",
        role: "listbox",
        "aria-label": isHour ? "Hora" : "Minuto",
        tabindex: "0",
      }),
    ],
  );
}

function makePicker({
  withScroll = false,
  withInput = true,
  withDial = !withScroll,
  view = withScroll ? "scroll" : "dial",
  value = "10:10",
  toggle = true,
  error = true,
  scrollAttrs = {},
} = {}) {
  const root = el("div", {
    class: "m3-time-picker",
    "data-m3-time-picker": "",
    "data-value": value,
    "data-view": view,
    role: "group",
  });
  root.append(
    el("p", {
      class: "m3-time-picker__label",
      text: "Hora",
    }),
    el("p", {
      class: "visually-hidden",
      role: "status",
      "data-m3-time-picker-status": "",
      text: "10:10 AM",
    }),
  );

  if (withDial) {
    const numbers = [];
    for (let index = 0; index < 12; index += 1) {
      const display = index === 0 ? 12 : index;
      numbers.push(
        el("div", { class: "m3-time-picker__tick" }, [
          el("button", {
            class: "m3-time-picker__number",
            type: "button",
            "data-m3-time-picker-number": "",
            "aria-label": `Hora ${display}`,
            "aria-pressed": "false",
            text: String(display),
          }),
        ]),
      );
    }
    root.append(
      el(
        "div",
        {
          class: "m3-time-picker__view m3-time-picker__view--dial",
          "data-m3-time-picker-view": "dial",
        },
        [
          el("div", { class: "m3-time-picker__selector" }, [
            el("button", {
              class: "m3-time-picker__time",
              type: "button",
              "data-m3-time-picker-field": "hour",
              "aria-pressed": "true",
              text: "10",
            }),
            el("span", { class: "m3-time-picker__separator", text: ":" }),
            el("button", {
              class: "m3-time-picker__time",
              type: "button",
              "data-m3-time-picker-field": "minute",
              "aria-pressed": "false",
              text: "10",
            }),
            periodGroup(),
          ]),
          el(
            "div",
            {
              class: "m3-time-picker__dial",
              role: "group",
              "data-m3-time-picker-dial": "",
            },
            numbers,
          ),
        ],
      ),
    );
  }

  if (withScroll) {
    root.append(
      el(
        "div",
        {
          class: "m3-time-picker__view m3-time-picker__view--scroll",
          "data-m3-time-picker-view": "scroll",
        },
        [
          el("div", { class: "m3-time-picker__scroll", "data-m3-time-scroll": "" }, [
            scrollField("hour", scrollAttrs.hour),
            el("span", { class: "m3-time-picker__scroll-separator", text: ":" }),
            scrollField("minute", scrollAttrs.minute),
            periodGroup(),
          ]),
        ],
      ),
    );
  }

  if (withInput) root.append(inputView());

  if (error) {
    root.append(
      el("p", {
        class: "m3-time-picker__error",
        id: "tp-error",
        "data-m3-time-picker-error": "",
        hidden: true,
        text: "Hora no válida",
      }),
    );
  }

  const actions = el("div", { class: "m3-time-picker__actions" });
  if (toggle) {
    actions.append(
      el("button", {
        class: "m3-time-picker__icon-button",
        type: "button",
        "data-m3-time-picker-toggle": "",
        "aria-label": "Cambiar a entrada de texto",
      }, [
        el("span", {
          class: "m3-icon",
          "aria-hidden": "true",
          "data-m3-time-picker-toggle-icon": "",
          text: "keyboard",
        }),
      ]),
    );
  }
  root.append(actions);
  return { root, doc };
}

test("scroll-only fuerza scroll con data-view/options/setView input y conserva valor y foco", () => {
  for (const config of [
    { view: "input" },
    { view: "scroll", options: { view: "input" } },
    { view: "scroll" },
  ]) {
    const { root, doc } = makePicker({
      withScroll: true,
      withInput: false,
      withDial: false,
      view: config.view,
      value: "14:35",
    });
    const picker = initTimePicker(root, config.options);
    assert.equal(picker.view, "scroll");
    assert.equal(picker.value, "14:35");
    const scrollView = root.querySelector(
      '[data-m3-time-picker-view="scroll"]',
    );
    assert.equal(scrollView.hidden, false);
    const list = scrollView.querySelector("[data-m3-time-scroll-list]");
    picker.setView("input");
    assert.equal(picker.view, "scroll");
    assert.equal(picker.value, "14:35");
    picker.setView("input", { focus: true });
    assert.equal(doc.activeElement, list);
    const toggle = root.querySelector("[data-m3-time-picker-toggle]");
    dispatch(toggle, "click");
    assert.equal(picker.view, "scroll");
    assert.equal(picker.value, "14:35");
    picker.destroy();
  }
});

test("toggle scroll ⇄ input conserva valor, mueve foco y actualiza icono y etiqueta", () => {
  const { root, doc } = makePicker({
    withScroll: true,
    withInput: true,
    view: "scroll",
    value: "10:10",
  });
  const picker = initTimePicker(root);
  const toggle = root.querySelector("[data-m3-time-picker-toggle]");
  const icon = root.querySelector("[data-m3-time-picker-toggle-icon]");
  const hourInput = root.querySelector("[data-m3-time-picker-hour-input]");
  const scrollView = root.querySelector('[data-m3-time-picker-view="scroll"]');
  const inputView = root.querySelector('[data-m3-time-picker-view="input"]');
  assert.equal(picker.view, "scroll");
  assert.equal(icon.textContent, "keyboard");
  assert.equal(toggle.getAttribute("aria-label"), "Cambiar a entrada de texto");

  dispatch(toggle, "click");
  assert.equal(picker.view, "input");
  assert.equal(scrollView.hidden, true);
  assert.equal(inputView.hidden, false);
  assert.equal(icon.textContent, "touch_app");
  assert.equal(
    toggle.getAttribute("aria-label"),
    "Cambiar a campos de desplazamiento",
  );
  assert.equal(doc.activeElement, hourInput);
  assert.equal(picker.value, "10:10");

  hourInput.value = "23";
  dispatch(hourInput, "input");
  const minuteInput = root.querySelector(
    "[data-m3-time-picker-minute-input]",
  );
  minuteInput.value = "45";
  dispatch(minuteInput, "input");
  assert.equal(picker.value, "23:45");
  assert.equal(root.getAttribute("data-value"), "23:45");

  dispatch(toggle, "click");
  assert.equal(picker.view, "scroll");
  assert.equal(icon.textContent, "keyboard");
  assert.equal(toggle.getAttribute("aria-label"), "Cambiar a entrada de texto");
  assert.equal(doc.activeElement.matches("[data-m3-time-scroll-list]"), true);
  assert.equal(picker.value, "23:45");
  const selected = root.querySelector(
    '[data-m3-time-scroll-field="hour"] [role="option"][aria-selected="true"]',
  );
  assert.equal(selected.getAttribute("data-value"), "11");
  const list = root.querySelector(
    '[data-m3-time-scroll-field="minute"] [role="option"][aria-selected="true"]',
  );
  assert.equal(list.getAttribute("data-value"), "45");
  picker.destroy();
});

test("error: aria-invalid + aria-describedby, clamp al confirmar y periodo/scroll declarativos", () => {
  const { root, doc } = makePicker({
    withScroll: false,
    withInput: true,
    withDial: false,
    view: "input",
    error: true,
  });
  const picker = initTimePicker(root);
  const hourInput = root.querySelector("[data-m3-time-picker-hour-input]");
  const minuteInput = root.querySelector("[data-m3-time-picker-minute-input]");
  const error = root.querySelector("[data-m3-time-picker-error]");
  assert.equal(error.hidden, true);

  hourInput.value = "25";
  hourInput.focus();
  dispatch(hourInput, "input");
  assert.equal(hourInput.getAttribute("aria-invalid"), "true");
  assert.equal(hourInput.getAttribute("aria-describedby"), "tp-error");
  assert.equal(error.hidden, false);
  assert.equal(picker.value, "10:10");

  hourInput.blur();
  assert.equal(hourInput.value, "23");
  assert.equal(hourInput.getAttribute("aria-invalid"), null);
  assert.equal(hourInput.getAttribute("aria-describedby"), null);
  assert.equal(error.hidden, true);
  assert.equal(picker.value, "23:10");
  assert.equal(error.hidden, true);
  picker.destroy();

  const declarative = makePicker({
    withScroll: true,
    withInput: false,
    withDial: false,
    view: "scroll",
    error: true,
    scrollAttrs: { hour: { "data-invalid": "true" } },
  });
  const p2 = initTimePicker(declarative.root);
  const hourField = declarative.root.querySelector(
    '[data-m3-time-scroll-field="hour"]',
  );
  const error2 = declarative.root.querySelector(
    "[data-m3-time-picker-error]",
  );
  assert.equal(error2.hidden, false);
  assert.equal(hourField.getAttribute("aria-describedby"), "tp-error");
  const period = declarative.root.querySelector(".m3-time-picker__period");
  period.setAttribute("data-invalid", "true");
  p2.setValue("10:11", { emit: false });
  assert.equal(period.getAttribute("aria-describedby"), "tp-error");
  p2.destroy();
});

test("teclado del scroll: flechas, Home/End, Enter/Espacio y disabled", () => {
  const { root, doc } = makePicker({
    withScroll: true,
    withInput: true,
    withDial: false,
    view: "scroll",
    value: "10:10",
    toggle: false,
    error: false,
  });
  const picker = initTimePicker(root);
  const hourList = root.querySelector(
    '[data-m3-time-scroll-field="hour"] [data-m3-time-scroll-list]',
  );
  hourList.focus();
  dispatch(hourList, "keydown", { key: "ArrowDown" });
  assert.equal(picker.value, "11:10");
  const enter = dispatch(hourList, "keydown", { key: "Enter" });
  assert.equal(enter.defaultPrevented, true);
  const space = dispatch(hourList, "keydown", { key: " " });
  assert.equal(space.defaultPrevented, true);
  dispatch(hourList, "keydown", { key: "End" });
  assert.equal(picker.value, "00:10");
  dispatch(hourList, "keydown", { key: "Home" });
  assert.equal(picker.value, "01:10");
  picker.destroy();

  const disabled = makePicker({
    withScroll: true,
    withInput: false,
    withDial: false,
    view: "scroll",
    value: "10:10",
    toggle: false,
    error: false,
    scrollAttrs: { hour: { "aria-disabled": "true" } },
  });
  const p2 = initTimePicker(disabled.root);
  const field = disabled.root.querySelector(
    '[data-m3-time-scroll-field="hour"]',
  );
  const list = field.querySelector("[data-m3-time-scroll-list]");
  const options = field.querySelectorAll('[role="option"]');
  const selected = field.querySelector('[role="option"][aria-selected="true"]');
  assert.equal(field.getAttribute("aria-disabled"), "true");
  assert.equal(list.getAttribute("aria-disabled"), "true");
  assert.equal(list.tabIndex, -1);
  assert.equal(options.every((option) => option.disabled), true);
  dispatch(selected, "click");
  dispatch(list, "keydown", { key: "ArrowDown" });
  assert.equal(
    field
      .querySelector('[role="option"][aria-selected="true"]')
      .getAttribute("data-value"),
    "10",
  );
  assert.equal(p2.value, "10:10");
  p2.destroy();
});

test("periodo AM/PM con flechas/Home/End y autoAdvance con puntero enfoca el minuto activo", () => {
  const { root, doc } = makePicker({
    withScroll: false,
    withInput: false,
    withDial: true,
    value: "10:35",
  });
  const picker = initTimePicker(root);
  const period = root.querySelector(".m3-time-picker__period");
  const [am, pm] = period.querySelectorAll(
    "[data-m3-time-picker-period-button]",
  );
  assert.equal(picker.period, "AM");

  am.focus();
  const right = dispatch(am, "keydown", { key: "ArrowRight" });
  assert.equal(right.defaultPrevented, true);
  assert.equal(picker.period, "PM");
  assert.equal(picker.value, "22:35");
  assert.equal(doc.activeElement, pm);
  assert.equal(pm.getAttribute("aria-pressed"), "true");

  const up = dispatch(pm, "keydown", { key: "ArrowUp" });
  assert.equal(up.defaultPrevented, true);
  assert.equal(picker.period, "AM");
  assert.equal(picker.value, "10:35");
  assert.equal(doc.activeElement, am);

  dispatch(am, "keydown", { key: "End" });
  assert.equal(picker.period, "PM");
  dispatch(pm, "keydown", { key: "Home" });
  assert.equal(picker.period, "AM");
  picker.destroy();

  // Puntero sobre una hora con autoAdvance: el foco pasa al minuto activo
  // (índice 7 para 35) en vez de quedarse sobre el botón de hora reinstalado.
  const dial = makePicker({
    withScroll: false,
    withInput: false,
    withDial: true,
    value: "10:35",
  });
  const picker2 = initTimePicker(dial.root);
  const numbers = dial.root.querySelectorAll("[data-m3-time-picker-number]");
  assert.equal(picker2.field, "hour");
  dispatch(numbers[2], "click", { detail: 1 });
  assert.equal(picker2.field, "minute");
  assert.equal(picker2.value, "02:35");
  assert.equal(dial.doc.activeElement, numbers[7]);
  assert.equal(numbers[7].getAttribute("aria-pressed"), "true");
  assert.equal(numbers[7].tabIndex, 0);
  assert.equal(numbers[2].tabIndex, -1);
  picker2.destroy();
});

test("time picker: setView scroll enfoca la columna activa y setValue actualiza el campo enfocado", () => {
  const { root, doc } = makePicker({
    withScroll: true,
    withInput: true,
    view: "scroll",
    value: "10:45",
  });
  const picker = initTimePicker(root, { field: "minute" });
  const toggle = root.querySelector("[data-m3-time-picker-toggle]");
  const minuteInput = root.querySelector(
    "[data-m3-time-picker-minute-input]",
  );
  const minuteList = root.querySelector(
    '[data-m3-time-scroll-field="minute"] [data-m3-time-scroll-list]',
  );
  dispatch(toggle, "click");
  assert.equal(picker.view, "input");
  assert.equal(doc.activeElement, minuteInput);
  dispatch(toggle, "click");
  assert.equal(picker.view, "scroll");
  assert.equal(doc.activeElement, minuteList);
  picker.destroy();

  const second = makePicker({
    withScroll: false,
    withInput: true,
    view: "input",
    value: "10:10",
  });
  const secondPicker = initTimePicker(second.root, {
    view: "input",
    field: "hour",
  });
  const hourInput = second.root.querySelector(
    "[data-m3-time-picker-hour-input]",
  );
  const secondMinuteInput = second.root.querySelector(
    "[data-m3-time-picker-minute-input]",
  );
  hourInput.focus();
  secondPicker.setValue("14:45");
  assert.equal(secondPicker.value, "14:45");
  assert.equal(hourInput.value, "14");
  assert.equal(secondMinuteInput.value, "45");
  secondPicker.destroy();
});

test("time scroll: destroy restaura atributos declarativos del markup", () => {
  const { root } = makePicker({
    withScroll: true,
    withInput: false,
    view: "scroll",
    value: "10:30",
    scrollAttrs: { hour: { "aria-disabled": "true" } },
  });
  const picker = initTimePicker(root);
  const field = root.querySelector('[data-m3-time-scroll-field="hour"]');
  const list = field.querySelector("[data-m3-time-scroll-list]");
  const original = {
    role: list.getAttribute("role"),
    label: list.getAttribute("aria-label"),
    tab: list.getAttribute("tabindex"),
    fieldDisabled: field.getAttribute("aria-disabled"),
  };
  assert.deepEqual(original, {
    role: "listbox",
    label: "Hora",
    tab: "0",
    fieldDisabled: "true",
  });
  picker.destroy();
  assert.deepEqual(
    {
      role: list.getAttribute("role"),
      label: list.getAttribute("aria-label"),
      tab: list.getAttribute("tabindex"),
      fieldDisabled: field.getAttribute("aria-disabled"),
      listDisabled: list.getAttribute("aria-disabled"),
    },
    {
      role: "listbox",
      label: "Hora",
      tab: "0",
      fieldDisabled: "true",
      listDisabled: null,
    },
  );
});
