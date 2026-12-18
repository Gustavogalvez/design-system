/**
 * Dialog — región con scroll accesible en el diálogo.
 *
 * WebKit no incluye un `.m3-dialog__body` con `overflow-y: auto` en el orden de
 * tabulación, así que `Shift+Tab` desde las acciones cae en el `<dialog>` y
 * `PageDown` no desplaza. Chromium y Firefox lo hacen de forma nativa; este
 * behavior iguala el comportamiento en todos los motores y añade el nombre
 * accesible que un `role="region"` necesita.
 *
 * Contrato de markup:
 *
 *   <dialog class="m3-dialog" aria-labelledby="titulo">
 *     <h2 id="titulo">…</h2>
 *     <div class="m3-dialog__body">…</div>
 *     <div class="m3-dialog__actions">…</div>
 *   </dialog>
 *
 * Solo actúa cuando el cuerpo desborda (`scrollHeight > clientHeight + 1`):
 * añade `tabindex="0"`, `data-m3-dialog-scroll`, `role="region"` y copia el
 * `aria-labelledby`/`aria-label` del diálogo si el cuerpo no tiene nombre.
 * Con `ResizeObserver` y `MutationObserver` retira los atributos cuando deja
 * de desbordar o el contenido cambia; al destruir restaura los originales.
 *
 * Además sincroniza `data-m3-dialog-scrolled` en el diálogo mientras el cuerpo
 * tiene `scrollTop > 0`, para que el CSS de pantalla completa aplique el color
 * on-scroll de M3 (`surface-container`) sin que el consumidor escuche `scroll`.
 *
 * API: `initDialog(dialog)` / `initAllDialogs(scope)`. Autoinicializa salvo
 * `globalThis.__M3_MANUAL_INIT__`. Sin dependencias.
 */

const REGISTRY = new WeakMap();
const DIALOG_SELECTOR = "dialog.m3-dialog, dialog[data-m3-dialog]";
const ATTRIBUTES = [
  "tabindex",
  "role",
  "aria-label",
  "aria-labelledby",
  "data-m3-dialog-scroll",
];
const SCROLLED_ATTRIBUTE = "data-m3-dialog-scrolled";

function overflows(body) {
  return body.scrollHeight > body.clientHeight + 1;
}

function hasName(element, attribute) {
  const value = element.getAttribute(attribute);
  return value !== null && value.trim() !== "";
}

function ensureName(dialog, body) {
  if (hasName(body, "aria-label") || hasName(body, "aria-labelledby")) {
    return true;
  }
  if (hasName(dialog, "aria-labelledby")) {
    body.setAttribute("aria-labelledby", dialog.getAttribute("aria-labelledby"));
    return true;
  }
  if (hasName(dialog, "aria-label")) {
    body.setAttribute("aria-label", dialog.getAttribute("aria-label"));
    return true;
  }
  return false;
}

/**
 * Conecta el cuerpo con scroll de un diálogo.
 * @param {Element} root
 * @returns {{ root: Element, body: Element, isScrollable: boolean, isScrolled: boolean, refresh: () => void, destroy: () => void } | null}
 */
export function initDialog(root) {
  if (
    !root ||
    typeof root.querySelector !== "function" ||
    typeof root.getAttribute !== "function"
  ) {
    throw new TypeError("initDialog: se esperaba un <dialog>");
  }
  if (REGISTRY.has(root)) return REGISTRY.get(root);

  const body = root.querySelector(".m3-dialog__body");
  if (!body) return null;

  const doc = root.ownerDocument;
  const previous = new Map();
  const initialScrolled = root.getAttribute(SCROLLED_ATTRIBUTE);
  let applied = false;
  let scrolled = false;
  let destroyed = false;
  let resizeObserver = null;
  let mutationObserver = null;

  const remember = () => {
    for (const name of ATTRIBUTES) {
      if (!previous.has(name)) previous.set(name, body.getAttribute(name));
    }
  };

  const restore = () => {
    if (!applied) return;
    for (const [name, value] of previous) {
      if (value === null) body.removeAttribute(name);
      else body.setAttribute(name, value);
    }
    previous.clear();
    applied = false;
  };

  const syncScrolled = () => {
    if (destroyed) return;
    const next = body.scrollTop > 0;
    if (next === scrolled) return;
    scrolled = next;
    if (next) {
      root.setAttribute(SCROLLED_ATTRIBUTE, "");
    } else if (initialScrolled === null) {
      root.removeAttribute(SCROLLED_ATTRIBUTE);
    } else {
      root.setAttribute(SCROLLED_ATTRIBUTE, initialScrolled);
    }
  };

  const apply = () => {
    if (destroyed) return;
    if (!overflows(body)) {
      restore();
    } else {
      if (!applied) {
        remember();
        applied = true;
      }
      body.setAttribute("tabindex", "0");
      body.setAttribute("data-m3-dialog-scroll", "");
      if (ensureName(root, body) && !body.hasAttribute("role")) {
        body.setAttribute("role", "region");
      }
    }
    syncScrolled();
  };

  apply();
  doc.fonts?.ready.then(() => {
    if (!destroyed) apply();
  });

  if (typeof ResizeObserver === "function") {
    resizeObserver = new ResizeObserver(apply);
    resizeObserver.observe(root);
    resizeObserver.observe(body);
  }

  if (typeof MutationObserver === "function") {
    mutationObserver = new MutationObserver(apply);
    mutationObserver.observe(body, {
      childList: true,
      subtree: true,
      characterData: true,
    });
  }

  const onScroll = () => syncScrolled();
  body.addEventListener("scroll", onScroll, { passive: true });

  const onToggle = () => apply();
  root.addEventListener("toggle", onToggle);

  const controller = {
    root,
    body,
    get isScrollable() {
      return overflows(body);
    },
    get isScrolled() {
      return body.scrollTop > 0;
    },
    refresh: apply,
    destroy() {
      destroyed = true;
      resizeObserver?.disconnect();
      mutationObserver?.disconnect();
      root.removeEventListener("toggle", onToggle);
      body.removeEventListener("scroll", onScroll);
      if (initialScrolled === null) root.removeAttribute(SCROLLED_ATTRIBUTE);
      else root.setAttribute(SCROLLED_ATTRIBUTE, initialScrolled);
      restore();
      REGISTRY.delete(root);
    },
  };

  REGISTRY.set(root, controller);
  return controller;
}

/**
 * Inicializa los diálogos `.m3-dialog` del ámbito.
 * @param {Document | ShadowRoot | Element} [scope]
 */
export function initAllDialogs(scope) {
  const root = scope ?? (typeof document !== "undefined" ? document : null);
  if (!root || typeof root.querySelectorAll !== "function") return [];
  const dialogs = [];
  if (
    typeof Element !== "undefined" &&
    root instanceof Element &&
    root.matches(DIALOG_SELECTOR)
  ) {
    dialogs.push(root);
  }
  dialogs.push(...root.querySelectorAll(DIALOG_SELECTOR));
  return dialogs.map((dialog) => initDialog(dialog)).filter(Boolean);
}

if (typeof document !== "undefined" && !globalThis.__M3_MANUAL_INIT__) {
  const boot = () => {
    for (const dialog of document.querySelectorAll(DIALOG_SELECTOR)) {
      try {
        initDialog(dialog);
      } catch (error) {
        console.error("[dialog]", error);
      }
    }
  };
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot, { once: true });
  } else {
    boot();
  }
}
