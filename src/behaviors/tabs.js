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
 *   initTabs(root, { activation }) → controlador
 *   initAllTabs(scope)              → controladores de [data-m3-tabs]
 *
 * `activation`:
 *   'manual'    (por defecto) las flechas mueven el foco; Enter o Espacio
 *               seleccionan. Es lo que describe M3 («Space/Enter activa»).
 *   'automatic' las flechas enfocan y seleccionan a la vez (patrón APG).
 *
 * Evento: `m3-tab-change` en el tablist, burbujea.
 *   detail = { tab, panel, previousTab, previousPanel }
 *
 * Sin dependencias, ESM. El CSS no importa este archivo.
 */

const REGISTRY = new WeakMap();
const SCROLL_START_CLASS = "m3-tabs--scroll-start";
const SCROLL_END_CLASS = "m3-tabs--scroll-end";

function findTablist(root) {
  if (!root || typeof root.querySelector !== "function") return null;
  if (root.getAttribute?.("role") === "tablist") return root;
  return root.querySelector('[role="tablist"]');
}

function panelFor(tab) {
  const id = tab.getAttribute("aria-controls");
  return id ? tab.ownerDocument.getElementById(id) : null;
}

function enabledTabs(tablist) {
  return [...tablist.querySelectorAll('[role="tab"]')].filter(
    (tab) => !tab.disabled && tab.getAttribute("aria-disabled") !== "true",
  );
}

function isRTL(element) {
  return getComputedStyle(element).direction === "rtl";
}

/**
 * Conecta un tablist. Si ya estaba inicializado devuelve el mismo controlador.
 *
 * @param {Element} root tablist o ancestro que lo contiene
 * @param {{ activation?: "manual" | "automatic" }} [options]
 * @returns {{
 *   tablist: Element,
 *   tabs: Element[],
 *   selected: Element | null,
 *   select: (target: number | Element, options?: { focus?: boolean }) => void,
 *   destroy: () => boolean,
 * }}
 */
export function initTabs(root, { activation = "manual" } = {}) {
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
    for (const tab of tablist.querySelectorAll('[role="tab"]')) {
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
    if (tab.getAttribute("role") !== "tab" || !tablist.contains(tab)) return;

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
    if (!tab || !tablist.contains(tab)) return;
    select(tab);
  }

  function onFocusIn(event) {
    const target = event.target;
    const tab = target instanceof Element ? target.closest('[role="tab"]') : null;
    if (!tab || !tablist.contains(tab)) return;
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
    if (!tab || !tablist.contains(tab)) return;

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
    for (const tab of tablist.querySelectorAll('[role="tab"]')) {
      tab.tabIndex = -1;
      const panel = panelFor(tab);
      if (panel) panel.hidden = true;
    }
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
      if (affordanceFrame) cancelAnimationFrame(affordanceFrame);
      affordanceFrame = 0;
      if (onResize) view.removeEventListener("resize", onResize);
      resizeObserver?.disconnect();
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
  updateScrollAffordance();

  REGISTRY.set(tablist, controller);
  return controller;
}

/**
 * Inicializa todos los tablist marcados con `data-m3-tabs` dentro de `scope`.
 * Llamar una vez, cuando el DOM esté listo.
 *
 * @param {Document | ShadowRoot | Element} [scope]
 * @param {{ activation?: "manual" | "automatic" }} [options]
 */
export function initAllTabs(scope = document, options) {
  const roots = [];
  if (scope instanceof Element && scope.hasAttribute("data-m3-tabs")) {
    roots.push(scope);
  }
  roots.push(...scope.querySelectorAll("[data-m3-tabs]"));
  return roots.map((root) => initTabs(root, options));
}
