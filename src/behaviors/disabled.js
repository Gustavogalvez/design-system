/**
 * Disabled — retira del orden de tabulación los elementos con
 * `aria-disabled="true"`.
 *
 * `aria-disabled` comunica el estado, pero no impide el foco (a diferencia de
 * `disabled` nativo). M3 exige que un componente deshabilitado no reciba foco.
 * El módulo guarda el `tabindex` previo y lo restaura si el elemento vuelve a
 * habilitarse. No usa `inert`: el elemento debe seguir visible para lectores de
 * pantalla.
 *
 * Contrato: el consumidor mantiene `aria-disabled`; el módulo solo ajusta el
 * `tabindex`. Funciona con cambios dinámicos (MutationObserver).
 *
 * API:
 *   initDisabled(element) → controlador | null
 *   initAllDisabled(scope) → controladores
 *
 * Sin dependencias, ESM. El CSS no importa este archivo.
 */

const SELECTOR = '[aria-disabled="true"]';
const REGISTRY = new WeakMap();
const OBSERVED_ROOTS = new WeakSet();
let observer = null;

function canFocus(element) {
  if (element.tabIndex >= 0) return true;
  return element.matches("a[href], button, input, select, textarea, [tabindex]");
}

function connect(element) {
  if (!(element instanceof HTMLElement)) return null;
  const existing = REGISTRY.get(element);
  if (existing) return existing.controller;
  if (!canFocus(element)) return null;
  const previous = element.getAttribute("tabindex");
  if (element.tabIndex >= 0) element.setAttribute("tabindex", "-1");
  const controller = {
    element,
    destroy() {
      disconnect(element);
    },
  };
  REGISTRY.set(element, { previous, controller });
  return controller;
}

function disconnect(element) {
  const state = REGISTRY.get(element);
  if (!state) return;
  if (state.previous === null) element.removeAttribute("tabindex");
  else element.setAttribute("tabindex", state.previous);
  REGISTRY.delete(element);
}

function scan(scope) {
  scope.querySelectorAll(SELECTOR).forEach((element) => connect(element));
}

function observeRoot(scope) {
  if (!observer || !scope) return;
  const target =
    typeof Document !== "undefined" && scope instanceof Document
      ? scope.documentElement
      : scope;
  if (!target || OBSERVED_ROOTS.has(target)) return;
  OBSERVED_ROOTS.add(target);
  observer.observe(target, {
    subtree: true,
    childList: true,
    attributes: true,
    attributeFilter: ["aria-disabled"],
  });
}

function ensureObserver(scope) {
  if (typeof MutationObserver === "undefined") return;
  if (typeof document === "undefined") return;
  if (!observer) {
    observer = new MutationObserver((records) => {
      for (const record of records) {
        if (record.type === "attributes") {
          if (record.target.getAttribute("aria-disabled") === "true") {
            connect(record.target);
          } else {
            disconnect(record.target);
          }
          continue;
        }
        for (const node of record.addedNodes) {
          if (!(node instanceof Element)) continue;
          if (node.matches(SELECTOR)) connect(node);
          scan(node);
        }
      }
    });
  }
  observeRoot(document);
  observeRoot(scope);
}

/**
 * Conecta un elemento deshabilitado. Si no es enfocable o no está deshabilitado,
 * devuelve `null`.
 * @param {Element} element
 * @returns {{ element: Element, destroy(): void } | null}
 */
function initDisabled(element) {
  if (!(element instanceof HTMLElement)) return null;
  if (element.getAttribute("aria-disabled") !== "true") return null;
  return connect(element);
}

/**
 * Conecta todos los `[aria-disabled="true"]` del ámbito y observa cambios.
 * @param {Document | ShadowRoot | Element} [scope]
 * @returns {Array<{ element: Element, destroy(): void }>}
 */
function initAllDisabled(scope) {
  const root = scope ?? (typeof document !== "undefined" ? document : null);
  if (!root) return [];
  const roots = [];
  if (root instanceof Element && root.matches(SELECTOR)) roots.push(root);
  roots.push(...root.querySelectorAll(SELECTOR));
  const controllers = roots.map((element) => connect(element)).filter(Boolean);
  ensureObserver(root);
  return controllers;
}

if (typeof document !== "undefined" && !globalThis.__M3_MANUAL_INIT__) {
  const boot = () => initAllDisabled();
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot, { once: true });
  } else {
    boot();
  }
}

export { initDisabled, initAllDisabled };
