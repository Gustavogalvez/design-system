/**
 * Utilidades internas compartidas por los behaviors del design system.
 *
 * No forma parte de la API pública: los módulos la importan con ruta relativa
 * y el paquete no la documenta. Todo es DOM puro y nada toca `document` al
 * importarse, de modo que los módulos siguen siendo seguros en SSR.
 */

/**
 * Elementos que pueden recibir foco por tabulación. Es la misma lista en todos
 * los paneles modales: si diverge, la trampa de foco deja huecos.
 */
export const FOCUSABLE_SELECTOR = [
  "a[href]",
  "button:not([disabled])",
  "input:not([disabled])",
  "select:not([disabled])",
  "textarea:not([disabled])",
  "summary",
  "[contenteditable]:not([contenteditable='false'])",
  "[tabindex]:not([tabindex='-1'])",
].join(",");

/**
 * @param {Element} element
 * @returns {boolean} `true` si el navegador le da caja (aunque sea 0×0).
 */
export function isVisible(element) {
  return element.getClientRects().length > 0;
}

/**
 * Candidatos a foco dentro de un contenedor, en orden de documento. No filtra
 * por `tabIndex`: hay widgets con roving tabindex que lo gestionan aparte.
 * @param {ParentNode} root
 * @returns {HTMLElement[]}
 */
export function focusable(root) {
  return [...root.querySelectorAll(FOCUSABLE_SELECTOR)].filter(isVisible);
}

/* --- Fondo inertizado ----------------------------------------------------- */

/* Un contador por elemento compartido entre todos los módulos: dos overlays
 * apilados (bottom sheet + side sheet, o dos hojas del mismo tipo) no deben
 * liberar el `inert` del fondo hasta que se cierre el último. El mapa cuenta
 * también elementos que ya estaban `inert` antes de abrir el primer overlay:
 * en ese caso no se modifica el atributo al liberar. */
const inertCounts = new WeakMap();

/**
 * Retiene `inert` sobre un elemento del fondo para un overlay. Incrementa el
 * contador compartido aunque el elemento ya tuviera `inert`; solo el primer
 * overlay que lo pide sin el atributo lo añade, y solo el último lo quita.
 *
 * @param {Element | null | undefined} element
 * @returns {Element | null} El elemento retenido, para pasarlo a `releaseInert`.
 */
export function retainInert(element) {
  if (!element || element.nodeType !== 1) return null;

  let entry = inertCounts.get(element);
  if (!entry) {
    const hadInert = element.hasAttribute("inert");
    if (!hadInert) element.setAttribute("inert", "");
    entry = { count: 0, owned: !hadInert };
    inertCounts.set(element, entry);
  }
  entry.count += 1;
  return element;
}

/**
 * Libera una retención de `inert`; quita el atributo solo cuando el contador
 * compartido llega a 0 y fue este helper quien lo puso.
 *
 * @param {Element | null | undefined} element
 */
export function releaseInert(element) {
  if (!element) return;
  const entry = inertCounts.get(element);
  if (!entry) return;
  entry.count = Math.max(0, entry.count - 1);
  if (entry.count > 0) return;
  if (entry.owned) element.removeAttribute("inert");
  inertCounts.delete(element);
}

/**
 * Capas modales del sistema: al apilar overlays no se inertizan entre sí; cada
 * una mantiene su propio `inert` de raíz y el fondo común se cuenta aparte.
 */
const OVERLAY_LAYER_SELECTOR = [
  ".m3-bottom-sheet-container",
  ".m3-side-sheet-container",
  ".m3-navigation-drawer-container",
  ".m3-navigation-rail-container",
].join(", ");

/* Capas que nunca se inertizan como fondo: las de overlay las gobierna su
 * propia pila; `<dialog>`/popover nativos viven en el top layer del navegador y
 * la región de snackbar queda por encima de las hojas para poder accionarla. */
const BACKGROUND_EXEMPT_SELECTOR = [
  OVERLAY_LAYER_SELECTOR,
  "dialog",
  "[popover]",
  ".m3-snackbar-region",
].join(", ");

/**
 * Recorre los hermanos de cada nivel desde `root` hasta `<body>` y los retiene
 * `inert`, dejando interactivo solo el subárbol de la capa modal. Devuelve la
 * lista de retenciones para liberarlas con `releaseBackground`.
 *
 * @param {Element} root
 * @returns {Element[]}
 */
export function inertBackground(root) {
  const recorded = [];
  const doc = root.ownerDocument;
  let node = root;
  while (node?.parentElement) {
    const parent = node.parentElement;
    for (const sibling of parent.children) {
      if (sibling === node) continue;
      if (sibling.matches(BACKGROUND_EXEMPT_SELECTOR)) continue;
      const retained = retainInert(sibling);
      if (retained) recorded.push(retained);
    }
    if (parent === doc.body) break;
    node = parent;
  }
  return recorded;
}

/**
 * Libera todas las retenciones devueltas por `inertBackground`.
 *
 * @param {Element[]} recorded
 */
export function releaseBackground(recorded) {
  for (const element of recorded) releaseInert(element);
  recorded.length = 0;
}

/* --- Pila de capas overlay ------------------------------------------------ */

/* Orden de apertura de las capas gestionadas por behaviors (hojas, drawers,
 * rail modal, FAB menu). Solo la superior atiende Escape/Tab y el foco. */
const LAYERS = new WeakMap();

/**
 * Registra una capa abierta; si ya estaba sube al tope.
 * @param {Element} root
 */
export function pushLayer(root) {
  if (!root || root.nodeType !== 1) return;
  const doc = root.ownerDocument;
  let stack = LAYERS.get(doc);
  if (!stack) {
    stack = [];
    LAYERS.set(doc, stack);
  }
  const index = stack.indexOf(root);
  if (index !== -1) stack.splice(index, 1);
  stack.push(root);
}

/**
 * Retira una capa de la pila.
 * @param {Element} root
 */
export function popLayer(root) {
  if (!root || root.nodeType !== 1) return;
  const stack = LAYERS.get(root.ownerDocument);
  if (!stack) return;
  const index = stack.lastIndexOf(root);
  if (index !== -1) stack.splice(index, 1);
}

/**
 * Elemento activo atravesando shadow roots abiertos (`document.activeElement`
 * solo devuelve el host cuando el foco real vive dentro de un ShadowRoot).
 * @param {Document} [doc]
 * @returns {Element | null}
 */
export function activeElementDeep(doc = document) {
  let active = doc.activeElement;
  while (active?.shadowRoot?.activeElement) {
    active = active.shadowRoot.activeElement;
  }
  return active;
}

/**
 * ¿Es `root` la capa atendible? Un `<dialog>` modal nativo o un popover abierto
 * están en el top layer del navegador por encima de las capas de los behaviors.
 * @param {Element} root
 * @returns {boolean}
 */
export function isTopLayer(root) {
  if (!root || root.nodeType !== 1) return false;
  const doc = root.ownerDocument;
  const resolvedActive = activeElementDeep(doc);
  /* Reúne los elementos en el top layer nativo. Un `<dialog>` modal o un
     popover que contiene a `root` (p. ej. un FAB menu dentro de un diálogo)
     no está por encima suyo: solo bloquea una capa superior ajena. Si el foco
     está en un top layer ancestro de `root`, los top layers desconectados son
     modales anteriores apilados por debajo. */
  let topLayers;
  try {
    topLayers = [...doc.querySelectorAll("dialog:modal, :popover-open")];
  } catch {
    topLayers = [];
    try {
      topLayers.push(...doc.querySelectorAll("dialog:modal"));
    } catch {
      /* Navegador sin :modal: las capas de behaviors se coordinan por pila. */
    }
    try {
      topLayers.push(...doc.querySelectorAll(":popover-open"));
    } catch {
      /* Navegador sin :popover-open. */
    }
  }
  const activeLayers = topLayers.filter(
    (top) =>
      top === resolvedActive ||
      (resolvedActive && top.contains(resolvedActive)),
  );
  const activeTop =
    activeLayers.sort((a, b) => {
      let depthA = 0;
      let depthB = 0;
      for (let n = a; n; n = n.parentNode) depthA += 1;
      for (let n = b; n; n = n.parentNode) depthB += 1;
      return depthB - depthA;
    })[0] ?? null;
  const activeTopContainsRoot = Boolean(
    activeTop && (activeTop === root || activeTop.contains(root)),
  );
  for (const top of topLayers) {
    if (top === root || top.contains(root)) continue;
    if (activeTopContainsRoot) continue;
    return false;
  }
  const stack = LAYERS.get(doc);
  if (!stack || stack.length === 0) return true;
  return stack[stack.length - 1] === root;
}

/* --- Bloqueo de scroll ---------------------------------------------------- */

/* Un contador por documento: dos paneles apilados (un drawer sobre un date
 * picker, por ejemplo) no deben devolver el scroll al cerrarse el primero. */
const scrollLocks = new WeakMap();

/** @param {Document} [doc] */
export function lockScroll(doc = document) {
  const state = scrollLocks.get(doc) ?? { count: 0, overflow: "" };
  if (state.count === 0) {
    state.overflow = doc.documentElement.style.overflow;
    doc.documentElement.style.overflow = "hidden";
    scrollLocks.set(doc, state);
  }
  state.count += 1;
}

/** @param {Document} [doc] */
export function unlockScroll(doc = document) {
  const state = scrollLocks.get(doc);
  if (!state) return;
  state.count = Math.max(0, state.count - 1);
  if (state.count > 0) return;
  doc.documentElement.style.overflow = state.overflow;
  scrollLocks.delete(doc);
}

/* --- Foco ----------------------------------------------------------------- */

/**
 * Cancela el reintento de foco pendiente de una instancia.
 * @param {{ _focusFrame?: { view: Window, id: number } | null }} instance
 */
export function cancelFocusFrame(instance) {
  const frame = instance._focusFrame;
  if (!frame) return;
  instance._focusFrame = null;
  frame.view.cancelAnimationFrame?.(frame.id);
}

/**
 * Enfoca ya y, si el navegador aún no aplica el foco (panel que todavía no es
 * visible en este frame), reintenta en el siguiente. Requiere que la instancia
 * exponga `isOpen` y `_destroyed`.
 *
 * @param {{ isOpen?: boolean, _destroyed?: boolean, _focusFrame?: unknown }} instance
 * @param {HTMLElement | null} target
 * @param {{ preventScroll?: boolean, scrollIntoView?: boolean }} [options]
 */
export function focusWhenReady(
  instance,
  target,
  { preventScroll = true, scrollIntoView = false } = {},
) {
  if (!target || typeof target.focus !== "function") return;

  const apply = () => {
    if (instance._destroyed || instance.isOpen === false) return;
    if (typeof target.isConnected === "boolean" && !target.isConnected) return;
    target.focus({ preventScroll });
    if (scrollIntoView) {
      target.scrollIntoView({ block: "nearest", inline: "nearest" });
    }
  };

  /* Un reintento pendiente apunta a un destino anterior: se descarta siempre,
     no solo cuando este foco falla, para no robar el foco después. */
  cancelFocusFrame(instance);
  apply();

  const doc = target.ownerDocument;
  if (doc && doc.activeElement === target) return;

  const view = doc?.defaultView;
  if (!view || typeof view.requestAnimationFrame !== "function") return;

  const id = view.requestAnimationFrame(() => {
    instance._focusFrame = null;
    apply();
  });
  instance._focusFrame = { view, id };
}

/**
 * Mantiene el foco dentro de un panel modal. Al envolver, el destino puede
 * quedar fuera de la zona visible de un contenido desplazado: `scrollIntoView`
 * lo devuelve a la vista.
 *
 * @param {HTMLElement} container
 * @param {KeyboardEvent} event
 * @param {{ scrollIntoView?: boolean }} [options]
 */
export function trapTab(container, event, { scrollIntoView = false } = {}) {
  /* Solo lo que está en el orden de tabulación real: `button[tabindex="-1"]`
     (roving, celdas de calendario) no debe ser el extremo del ciclo. */
  const list = focusable(container).filter((el) => el.tabIndex >= 0);
  const doc = container.ownerDocument;
  const active = doc ? doc.activeElement : null;

  if (list.length === 0) {
    event.preventDefault();
    container.focus({ preventScroll: true });
    return;
  }

  const first = list[0];
  const last = list[list.length - 1];
  /* Fuera del ciclo: el fondo, el propio panel (`tabindex="-1"`) o cualquier
     hijo que no sea tabulable. Sin esto, Shift+Tab escapa del panel. */
  const outside = !container.contains(active) || !list.includes(active);

  const wrap = (target) => {
    event.preventDefault();
    target.focus();
    if (scrollIntoView) {
      target.scrollIntoView({ block: "nearest", inline: "nearest" });
    }
  };

  /* La región de snackbar queda fuera del `inert` del fondo y se opera por
     encima del modal: Tab recorre sus controles (acción → cierre) y al salir
     del último entra al panel modal; Shift+Tab desde el primero va al final
     del panel. */
  const snackbar =
    active && typeof active.closest === "function"
      ? active.closest(".m3-snackbar-region")
      : null;
  if (snackbar) {
    const snackList = focusable(snackbar).filter((el) => el.tabIndex >= 0);
    const index = snackList.indexOf(active);
    if (index !== -1) {
      if (!event.shiftKey && index === snackList.length - 1) {
        wrap(first);
      } else if (event.shiftKey && index === 0) {
        wrap(last);
      }
      return;
    }
  }

  if (event.shiftKey && (active === first || outside)) {
    wrap(last);
  } else if (!event.shiftKey && (active === last || outside)) {
    wrap(first);
  }
}

/* --- Disparadores --------------------------------------------------------- */

/**
 * Sincroniza los disparadores externos de un panel: `aria-controls`,
 * `aria-expanded` y `aria-haspopup`. Devuelve los encontrados para que el
 * llamante pueda usar el primero como punto de retorno del foco cuando el
 * panel nace abierto.
 *
 * @param {string} attribute Atributo que guarda el id, sin corchetes.
 * @param {string} id
 * @param {boolean} isOpen
 * @param {Document} [doc]
 * @returns {HTMLElement[]}
 */
export function syncToggles(attribute, id, isOpen, doc = document) {
  const found = [];
  const ElementCtor = doc.defaultView?.HTMLElement ?? globalThis.HTMLElement;
  for (const toggle of doc.querySelectorAll(`[${attribute}]`)) {
    if (toggle.getAttribute(attribute) !== id) continue;

    toggle.setAttribute("aria-controls", id);
    toggle.setAttribute("aria-expanded", String(isOpen));
    if (!toggle.hasAttribute("aria-haspopup")) {
      toggle.setAttribute("aria-haspopup", "dialog");
    }
    if (ElementCtor && toggle instanceof ElementCtor) found.push(toggle);
  }
  return found;
}

/**
 * Cierra todos los paneles abiertos del registro menos el actual. Evita que dos
 * paneles modales compartan pantalla y suelte el scroll dos veces.
 *
 * @param {Map<any, any>} registry
 * @param {any} current
 * @param {(other: any) => boolean} [isOpen]
 */
export function closeOthers(
  registry,
  current,
  isOpen = (other) => other.isOpen,
) {
  for (const other of registry.values()) {
    if (other === current) continue;
    if (!isOpen(other)) continue;
    other.close({ restoreFocus: false });
  }
}
