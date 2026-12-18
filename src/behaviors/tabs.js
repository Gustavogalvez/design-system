/**
 * Tabs — comportamiento para `role="tablist"` de Material 3 Expressive.
 *
 * Resuelve lo que el HTML nativo no puede: roving tabindex, flechas, Home/End
 * y el cambio de `aria-selected` + `hidden` del panel. No es necesario para el
 * aspecto: sin este módulo las pestañas siguen siendo botones nativos con
 * hover, foco y pressed; solo falta el cambio de pestaña.
 *
 * Contrato de markup:
 *   <div class="m3-tabs__list" role="tablist" data-m3-tabs>
 *     <button class="m3-tabs__tab" role="tab" id="t1" aria-controls="p1"
 *             aria-selected="true" tabindex="0">…</button>
 *     …
 *   </div>
 *   <div class="m3-tabs__panel" role="tabpanel" id="p1" aria-labelledby="t1">…</div>
 *
 * API:
 *   initTabs(root, { activation, swipe }) → controlador
 *   initAllTabs(scope, options)            → controladores de [data-m3-tabs]
 *
 * `activation`:
 *   'manual'    (por defecto) las flechas mueven el foco; Enter o Espacio
 *               seleccionan. Es lo que describe M3 («Space/Enter activa»).
 *   'automatic' las flechas enfocan y seleccionan a la vez (patrón APG).
 *
 * `swipe` (por defecto `false`): gesto horizontal táctil/lápiz sobre los
 * paneles para pasar a la pestaña anterior/siguiente, sin bucle en los
 * extremos. Se desactiva por defecto para no chocar con otros deslizables del
 * contenido; al activarlo añade `m3-tabs--swipe` al contenedor `.m3-tabs`.
 *
 * Evento: `m3-tab-change` en el tablist, burbujea.
 *   detail = { tab, panel, previousTab, previousPanel }
 *
 * Sin dependencias, ESM. El CSS no importa este archivo.
 */

const REGISTRY = new WeakMap();
const SCROLL_START_CLASS = "m3-tabs--scroll-start";
const SCROLL_END_CLASS = "m3-tabs--scroll-end";
const SWIPE_CLASS = "m3-tabs--swipe";
const SWIPE_IGNORE_SELECTOR =
  "a, button, input, textarea, select, option, [role='button'], [role='tab'], [contenteditable='true'], [data-m3-swipe-ignore]";
const SWIPE_DISTANCE = 48; /* px mínimos para cambiar de pestaña */
const SWIPE_SLOP = 10; /* px para decidir si el gesto es horizontal */

function findTablist(root) {
  if (!root || typeof root.querySelector !== "function") return null;
  if (root.getAttribute?.("role") === "tablist") return root;
  return root.querySelector('[role="tablist"]');
}

/** Pestañas que pertenecen a este tablist (excluye tablists anidados). */
function ownedTabs(tablist) {
  return [...tablist.querySelectorAll('[role="tab"]')].filter(
    (tab) => tab.closest('[role="tablist"]') === tablist,
  );
}

function panelFor(tab) {
  const id = tab.getAttribute("aria-controls");
  if (!id) return null;
  const rootNode = typeof tab.getRootNode === "function" ? tab.getRootNode() : null;
  if (rootNode && typeof rootNode.getElementById === "function") {
    const scoped = rootNode.getElementById(id);
    if (scoped) return scoped;
  }
  return tab.ownerDocument?.getElementById?.(id) ?? null;
}

function enabledTabs(tablist) {
  return ownedTabs(tablist).filter(
    (tab) => !tab.disabled && tab.getAttribute("aria-disabled") !== "true",
  );
}

/** Un panel pertenece a este tablist si es el `aria-controls` de una de sus pestañas. */
function ownsPanel(tablist, panel) {
  return ownedTabs(tablist).some((tab) => panelFor(tab) === panel);
}

function isOwnedTab(tablist, tab) {
  return (
    tab instanceof Element &&
    tab.getAttribute("role") === "tab" &&
    tab.closest('[role="tablist"]') === tablist
  );
}

function isRTL(element) {
  return getComputedStyle(element).direction === "rtl";
}

/**
 * Conecta un tablist. Si ya estaba inicializado devuelve el mismo controlador.
 *
 * @param {Element} root tablist o ancestro que lo contiene
 * @param {{ activation?: "manual" | "automatic", swipe?: boolean }} [options]
 * @returns {{
 *   tablist: Element,
 *   tabs: Element[],
 *   selected: Element | null,
 *   select: (
 *     target: number | string | Element,
 *     options?: { focus?: boolean, emit?: boolean },
 *   ) => void,
 *   destroy: () => boolean,
 * }}
 */
export function initTabs(
  root,
  { activation = "manual", swipe = false } = {},
) {
  const tablist = findTablist(root);
  if (!tablist) {
    throw new TypeError("initTabs: no se encontró un elemento con role='tablist'");
  }

  const existing = REGISTRY.get(tablist);
  if (existing) return existing;

  const mode = activation === "automatic" ? "automatic" : "manual";
  const scroller =
    tablist.closest(".m3-tabs__scroller") ||
    tablist.closest(".m3-tabs")?.querySelector(".m3-tabs__scroller") ||
    null;
  const swipeRoot = swipe ? tablist.closest(".m3-tabs") : null;
  /* `sync()` convierte las pestañas en una sola parada roving con tabIndex
     propio; destroy() devuelve el tabindex declarado si existía o lo retira
     para que todas vuelvan a ser alcanzables sin el behavior. */
  const initialTabIndexes = new Map();
  for (const tab of ownedTabs(tablist)) {
    initialTabIndexes.set(tab, tab.getAttribute("tabindex"));
  }

  /* Fade en el borde con contenido pendiente. Sin scroller (tabs fijas) no
     hay nada que marcar. */
  let affordanceFrame = 0;

  function updateScrollAffordance() {
    if (!scroller) return;
    const max = scroller.scrollWidth - scroller.clientWidth;
    const overflows = max > 1;
    /* En RTL `scrollLeft` va de 0 a -max: se normaliza a distancia lógica
       desde el inicio para que start/end signifiquen lo mismo en ambos
       sentidos. */
    const rtl = getComputedStyle(scroller).direction === "rtl";
    const offset = rtl ? -scroller.scrollLeft : scroller.scrollLeft;
    scroller.classList.toggle(SCROLL_START_CLASS, overflows && offset > 1);
    scroller.classList.toggle(
      SCROLL_END_CLASS,
      overflows && offset < max - 1,
    );
  }

  function scheduleScrollAffordance() {
    if (affordanceFrame) cancelAnimationFrame(affordanceFrame);
    affordanceFrame = requestAnimationFrame(() => {
      affordanceFrame = 0;
      updateScrollAffordance();
    });
  }

  let resizeObserver = null;
  const refreshVisible = () => {
    const current =
      enabledTabs(tablist).find(
        (tab) => tab.getAttribute("aria-selected") === "true",
      ) ?? null;
    if (current) ensureVisible(current);
    updateScrollAffordance();
  };
  if (scroller && typeof ResizeObserver !== "undefined") {
    resizeObserver = new ResizeObserver(refreshVisible);
    resizeObserver.observe(scroller);
    resizeObserver.observe(tablist);
    /* Un zoom de texto cambia la caja de las pestañas sin cambiar el ancho del
       scroller: observar la raíz detecta ese cambio de altura/tipografía. */
    resizeObserver.observe(tablist.ownerDocument.documentElement);
  }

  /** Aplica selección, roving tabindex y visibilidad de paneles. */
  function sync(selectedTab) {
    for (const tab of ownedTabs(tablist)) {
      const selected = tab === selectedTab;
      tab.setAttribute("aria-selected", selected ? "true" : "false");
      tab.tabIndex = selected ? 0 : -1;

      const panel = panelFor(tab);
      if (!panel) continue;
      panel.hidden = !selected;
      if (!panel.hasAttribute("aria-labelledby") && tab.id) {
        panel.setAttribute("aria-labelledby", tab.id);
      }
    }
  }

  /** Deja el foco en la pestaña y sincroniza el roving tabindex. */
  function focusTab(tab) {
    for (const item of enabledTabs(tablist)) {
      item.tabIndex = item === tab ? 0 : -1;
    }
    tab.focus();
  }

  function select(tab, { focus = false, emit = true } = {}) {
    if (!tab || tab.disabled || tab.getAttribute("aria-disabled") === "true") {
      return;
    }
    if (!isOwnedTab(tablist, tab)) return;

    const tabs = enabledTabs(tablist);
    const previousTab =
      tabs.find((item) => item.getAttribute("aria-selected") === "true") ?? null;

    if (previousTab === tab) {
      if (focus) tab.focus();
      return;
    }

    const previousPanel = previousTab ? panelFor(previousTab) : null;
    sync(tab);
    if (focus) tab.focus();
    else ensureVisible(tab);

    if (emit) {
      tablist.dispatchEvent(
        new CustomEvent("m3-tab-change", {
          bubbles: true,
          detail: {
            tab,
            panel: panelFor(tab),
            previousTab,
            previousPanel,
          },
        }),
      );
    }
  }

  /** Mantiene visible la pestaña enfocada dentro del contenedor desplazable. */
  function ensureVisible(tab) {
    const scroller = tab.closest(".m3-tabs__scroller");
    if (!scroller || scroller.scrollWidth <= scroller.clientWidth + 1) return;
    const view = scroller.getBoundingClientRect();
    const box = tab.getBoundingClientRect();
    /* Solo se desplaza el scroller horizontal: `scrollIntoView` también movía
       el documento entero al inicializar o al cambiar el tamaño del texto.
       `instant` evita que el zoom de texto deje la pestaña a medio desplazar. */
    let target = scroller.scrollLeft;
    if (box.left < view.left) {
      target += box.left - view.left;
    } else if (box.right > view.right) {
      target += box.right - view.right;
    } else {
      return;
    }
    scroller.scrollTo({ left: target, behavior: "instant" });
    scheduleScrollAffordance();
  }

  function onClick(event) {
    const target = event.target;
    const tab = target instanceof Element ? target.closest('[role="tab"]') : null;
    if (!isOwnedTab(tablist, tab)) return;
    select(tab);
  }

  function onFocusIn(event) {
    const target = event.target;
    const tab = target instanceof Element ? target.closest('[role="tab"]') : null;
    if (!isOwnedTab(tablist, tab)) return;
    for (const item of enabledTabs(tablist)) {
      item.tabIndex = item === tab ? 0 : -1;
    }
    ensureVisible(tab);
  }

  function onKeyDown(event) {
    if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) {
      return;
    }

    const target = event.target;
    const tab = target instanceof Element ? target.closest('[role="tab"]') : null;
    if (!isOwnedTab(tablist, tab)) return;

    const tabs = enabledTabs(tablist);
    const index = tabs.indexOf(tab);
    if (index === -1 || tabs.length === 0) return;

    const rtl = isRTL(tablist);
    let next;

    switch (event.key) {
      case "ArrowRight":
        next = index + (rtl ? -1 : 1);
        break;
      case "ArrowLeft":
        next = index + (rtl ? 1 : -1);
        break;
      case "Home":
        next = 0;
        break;
      case "End":
        next = tabs.length - 1;
        break;
      default:
        return;
    }

    event.preventDefault();
    const nextTab = tabs[(next + tabs.length) % tabs.length];

    if (mode === "automatic") {
      select(nextTab, { focus: true });
    } else {
      focusTab(nextTab);
    }
  }

  // Estado inicial: la pestaña marcada en el markup o la primera disponible.
  const initial =
    enabledTabs(tablist).find(
      (tab) => tab.getAttribute("aria-selected") === "true",
    ) ?? enabledTabs(tablist)[0];

  if (initial) {
    sync(initial);
    ensureVisible(initial);
  } else {
    for (const tab of ownedTabs(tablist)) {
      tab.tabIndex = -1;
      const panel = panelFor(tab);
      if (panel) panel.hidden = true;
    }
  }

  /* Swipe opt-in sobre los paneles: un gesto horizontal cambia a la pestaña
     anterior/siguiente sin dar la vuelta en los extremos. En RTL el sentido
     se invierte porque el siguiente destino visual queda a la izquierda. */
  let gesture = null;

  function isSwipeIgnored(target, panel) {
    if (!(target instanceof Element)) return true;
    const interactive = target.closest(SWIPE_IGNORE_SELECTOR);
    if (interactive && panel.contains(interactive)) return true;
    for (let node = target; node && node !== panel; node = node.parentElement) {
      if (node.scrollWidth > node.clientWidth + 1) {
        const overflowX = getComputedStyle(node).overflowX;
        if (overflowX === "auto" || overflowX === "scroll") return true;
      }
    }
    return false;
  }

  function onPointerDown(event) {
    if (event.pointerType === "mouse" || !event.isPrimary) return;
    const target = event.target;
    if (!(target instanceof Element)) return;
    const panel = target.closest('[role="tabpanel"]');
    if (!panel || !swipeRoot || !ownsPanel(tablist, panel)) return;
    if (isSwipeIgnored(target, panel)) return;
    gesture = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      horizontal: false,
      cancelled: false,
    };
  }

  function onPointerMove(event) {
    if (!gesture || event.pointerId !== gesture.pointerId) return;
    if (gesture.cancelled) return;
    const dx = event.clientX - gesture.startX;
    const dy = event.clientY - gesture.startY;
    if (!gesture.horizontal) {
      if (Math.abs(dx) < SWIPE_SLOP && Math.abs(dy) < SWIPE_SLOP) return;
      if (Math.abs(dy) > Math.abs(dx)) {
        gesture.cancelled = true; /* gesto vertical: lo maneja el documento */
        return;
      }
      gesture.horizontal = true;
    }
  }

  function onPointerEnd(event) {
    if (!gesture || event.pointerId !== gesture.pointerId) return;
    const { startX, startY, cancelled, horizontal } = gesture;
    gesture = null;
    if (cancelled || !horizontal || event.type === "pointercancel") return;
    const dx = event.clientX - startX;
    const dy = event.clientY - startY;
    /* Revalida la intención al soltar: un gesto que acabó dominado por el eje
       vertical no debe cambiar de pestaña aunque empezara en horizontal. */
    if (Math.abs(dx) <= Math.abs(dy)) return;
    const rtl = isRTL(tablist);
    const forward = rtl ? dx : -dx;
    if (Math.abs(forward) < SWIPE_DISTANCE) return;
    const tabs = enabledTabs(tablist);
    const current = tabs.findIndex(
      (item) => item.getAttribute("aria-selected") === "true",
    );
    if (current === -1) return;
    const next = Math.min(
      tabs.length - 1,
      Math.max(0, current + (forward > 0 ? 1 : -1)),
    );
    if (next === current) return;
    select(tabs[next], { focus: false });
  }

  tablist.addEventListener("click", onClick);
  tablist.addEventListener("focusin", onFocusIn);
  tablist.addEventListener("keydown", onKeyDown);

  const controller = {
    tablist,
    get tabs() {
      return enabledTabs(tablist);
    },
    get selected() {
      return (
        enabledTabs(tablist).find(
          (tab) => tab.getAttribute("aria-selected") === "true",
        ) ?? null
      );
    },
    select(target, options = {}) {
      const tabs = enabledTabs(tablist);
      let tab;
      if (typeof target === "number") tab = tabs[target] ?? null;
      else if (typeof target === "string") {
        tab = tabs.find((item) => item.id === target) ?? null;
      } else tab = target;
      if (tab) select(tab, { focus: true, ...options });
    },
    destroy() {
      tablist.removeEventListener("click", onClick);
      tablist.removeEventListener("focusin", onFocusIn);
      tablist.removeEventListener("keydown", onKeyDown);
      if (scroller) {
        scroller.removeEventListener("scroll", updateScrollAffordance);
        scroller.classList.remove(SCROLL_START_CLASS, SCROLL_END_CLASS);
      }
      if (swipeRoot) {
        swipeRoot.classList.remove(SWIPE_CLASS);
        swipeRoot.removeEventListener("pointerdown", onPointerDown);
        swipeRoot.removeEventListener("pointermove", onPointerMove);
        swipeRoot.removeEventListener("pointerup", onPointerEnd);
        swipeRoot.removeEventListener("pointercancel", onPointerEnd);
        gesture = null;
      }
      if (affordanceFrame) cancelAnimationFrame(affordanceFrame);
      affordanceFrame = 0;
      if (onResize) view.removeEventListener("resize", onResize);
      resizeObserver?.disconnect();
      for (const [tab, value] of initialTabIndexes) {
        if (value === null) tab.removeAttribute("tabindex");
        else tab.setAttribute("tabindex", value);
      }
      REGISTRY.delete(tablist);
      return true;
    },
  };

  const view = tablist.ownerDocument.defaultView;
  const onResize = scroller ? () => updateScrollAffordance() : null;
  if (scroller) {
    scroller.addEventListener("scroll", updateScrollAffordance, {
      passive: true,
    });
  }
  if (onResize) view?.addEventListener("resize", onResize, { passive: true });
  if (swipeRoot) {
    swipeRoot.classList.add(SWIPE_CLASS);
    swipeRoot.addEventListener("pointerdown", onPointerDown);
    swipeRoot.addEventListener("pointermove", onPointerMove);
    swipeRoot.addEventListener("pointerup", onPointerEnd);
    swipeRoot.addEventListener("pointercancel", onPointerEnd);
  }
  updateScrollAffordance();

  REGISTRY.set(tablist, controller);
  return controller;
}

/**
 * Inicializa todos los tablist marcados con `data-m3-tabs` dentro de `scope`.
 * Llamar una vez, cuando el DOM esté listo.
 *
 * @param {Document | ShadowRoot | Element} [scope]
 * @param {{ activation?: "manual" | "automatic", swipe?: boolean }} [options]
 */
export function initAllTabs(scope = document, options) {
  const roots = [];
  if (scope instanceof Element && scope.hasAttribute("data-m3-tabs")) {
    roots.push(scope);
  }
  roots.push(...scope.querySelectorAll("[data-m3-tabs]"));
  return roots.map((root) => initTabs(root, options));
}
