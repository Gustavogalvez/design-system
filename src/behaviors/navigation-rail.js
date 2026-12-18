/* Navigation rail: comportamiento opcional.
 *
 * El componente es CSS: un rail expandido se puede servir ya con la clase
 * `m3-navigation-rail--expanded`. Este módulo añade lo que necesita estado:
 *
 * · **Menú** (`data-navigation-rail-toggle`): alterna collapsed/expanded en el
 *   rail estático, o abre/cierra el contenedor cuando el rail es modal.
 * · **Teclado**: flechas entre destinos, Home/End, Space/Enter, Escape para
 *   contraer y Tab atrapado dentro del panel modal.
 * · **Modal** (`data-navigation-rail-modal`): scrim, scroll bloqueado, foco
 *   inicial en el primer interactivo (menú, FAB o destino) y devolución del
 *   foco al abridor. Elegir un destino lo cierra.
 *
 * Contrato de markup (ver README):
 *
 *   <!-- Estático -->
 *   <nav class="m3-navigation-rail" data-navigation-rail aria-label="Principal">
 *     <div class="m3-navigation-rail__header">
 *       <button class="m3-navigation-rail__menu m3-icon-button" type="button"
 *               aria-expanded="false" aria-label="Expandir navegación"
 *               data-navigation-rail-toggle>
 *         <span class="m3-icon" aria-hidden="true">menu</span>
 *       </button>
 *     </div>
 *     <a class="m3-navigation-rail__item" href="…" aria-current="page">…</a>
 *   </nav>
 *
 *   <!-- Modal (el disparador puede vivir en la app bar) -->
 *   <div class="m3-navigation-rail-container" data-navigation-rail-modal>
 *     <div class="m3-navigation-rail__scrim" data-navigation-rail-scrim></div>
 *     <nav class="m3-navigation-rail m3-navigation-rail--expanded
 *                 m3-navigation-rail--modal" data-navigation-rail>…</nav>
 *   </div>
 *
 * Sin `data-navigation-rail`, `initNavigationRails()` inicializa cualquier
 * `.m3-navigation-rail` del ámbito; el CSS basta para el resto.
 */

import { focusable, lockScroll, trapTab, unlockScroll } from "./_shared.js";

const RAIL_SELECTOR = ".m3-navigation-rail";
const TOGGLE_SELECTOR = "[data-navigation-rail-toggle]";
const ITEM_SELECTOR = ".m3-navigation-rail__item";
const MODAL_SELECTOR = "[data-navigation-rail-modal]";
const SCRIM_SELECTOR = "[data-navigation-rail-scrim]";
const EXPANDED_CLASS = "m3-navigation-rail--expanded";
const OPEN_CLASS = "m3-navigation-rail-container--open";
const CLOSING_CLASS = "m3-navigation-rail-container--closing";

const instances = new WeakMap();

/**
 * @typedef {object} NavigationRailOptions
 * @property {boolean} [collapseOnEscape=true] Escape contrae o cierra y
 *   devuelve el foco al abridor.
 * @property {boolean} [focusFirstItemOnExpand=false] Al expandir un rail
 *   standard, lleva el foco al primer destino. En modal el foco inicial va al
 *   primer interactivo (menú, FAB o destino).
 */

/**
 * Inicializa un rail. Idempotente: la segunda llamada devuelve la instancia.
 *
 * @param {HTMLElement} root Elemento `.m3-navigation-rail`.
 * @param {NavigationRailOptions} [options]
 */
export function initNavigationRail(root, options = {}) {
  if (typeof HTMLElement === "undefined" || !(root instanceof HTMLElement)) {
    return null;
  }
  const existing = instances.get(root);
  if (existing) return existing;

  const settings = {
    collapseOnEscape: options.collapseOnEscape !== false,
    /* Expandir no roba el foco: M3 lo deja en el menú y Tab entra en los
     * destinos. El modal sí lo lleva dentro porque es un diálogo. */
    focusFirstItemOnExpand: options.focusFirstItemOnExpand === true,
  };

  const container = root.closest(MODAL_SELECTOR);
  const isModal = container instanceof HTMLElement;
  const hadContainerRole = isModal && container.hasAttribute("role");
  const hadAriaModal = isModal && container.hasAttribute("aria-modal");
  const containerAriaHidden = isModal
    ? container.getAttribute("aria-hidden")
    : null;
  const containerHadLabel = isModal && container.hasAttribute("aria-label");
  const containerLabel = isModal ? container.getAttribute("aria-label") : null;
  const containerHadLabelledby = isModal && container.hasAttribute("aria-labelledby");
  const containerLabelledby = isModal ? container.getAttribute("aria-labelledby") : null;
  const rootHadInert = root.hasAttribute("inert");
  const rootHadAriaHidden = root.hasAttribute("aria-hidden");
  const rootAriaHiddenValue = root.getAttribute("aria-hidden");
  const rootHadTabindex = root.hasAttribute("tabindex");
  /* Puede haber varios disparadores: el de dentro del panel y los externos con
   * `aria-controls` (el patrón del rail modal, que se abre desde la app bar). */
  const toggles = new Set(root.querySelectorAll(TOGGLE_SELECTOR));
  if (isModal) {
    for (const node of container.querySelectorAll(TOGGLE_SELECTOR)) {
      toggles.add(node);
    }
  }
  /* Un rail standard también puede gobernarse desde un menú externo (app bar)
   * con `aria-controls="<id del rail>"`. */
  if (root.id) {
    for (const node of document.querySelectorAll("[aria-controls]")) {
      if (node.getAttribute("aria-controls") === root.id) toggles.add(node);
    }
  }
  const toggleOriginals = new Map();
  for (const toggle of toggles) {
    toggleOriginals.set(toggle, {
      expanded: toggle.getAttribute("aria-expanded"),
      label: toggle.getAttribute("aria-label"),
      controls: toggle.getAttribute("aria-controls"),
      haspopup: toggle.getAttribute("aria-haspopup"),
    });
    if (root.id && !toggle.hasAttribute("aria-controls")) {
      toggle.setAttribute("aria-controls", root.id);
    }
    /* El menú interno cierra el diálogo, no lo abre: `aria-haspopup` solo
     * describe a los disparadores externos que lo abren. */
    if (
      isModal &&
      !root.contains(toggle) &&
      !toggle.hasAttribute("aria-haspopup")
    ) {
      toggle.setAttribute("aria-haspopup", "dialog");
    }
  }
  const scrim = isModal ? container.querySelector(SCRIM_SELECTOR) : null;
  const items = () => [...root.querySelectorAll(ITEM_SELECTOR)];

  /* El modal es un diálogo: el rol va en el **contenedor** (no en el `<nav>`,
   * que conservaría su landmark de navegación). El nombre se hereda del nav. */
  if (isModal) {
    container.setAttribute("aria-modal", "true");
    if (!container.hasAttribute("role")) container.setAttribute("role", "dialog");
    if (
      !container.hasAttribute("aria-label") &&
      !container.hasAttribute("aria-labelledby")
    ) {
      const label = root.getAttribute("aria-label");
      const labelledby = root.getAttribute("aria-labelledby");
      if (label) container.setAttribute("aria-label", label);
      else if (labelledby) container.setAttribute("aria-labelledby", labelledby);
    }
  }

  let open = isModal
    ? container.classList.contains(OPEN_CLASS)
    : root.classList.contains(EXPANDED_CLASS);
  let opener = null;
  let lastToggle = null;
  let exitTimer = 0;
  let exitFrame = 0;
  let scrollLocked = false;
  /** Hermanos del contenedor a los que se les puso `inert` al abrir el modal. */
  let isolatedBackground = [];
  let backgroundIsolated = false;

  function isolateBackground() {
    if (backgroundIsolated) return;
    /* Se sube por la cadena de ancestros hasta `body`: un contenedor dentro de
     * una sección no debe dejar el resto de la página expuesta. */
    const isolated = [];
    let node = container;
    while (node && node.parentElement && node.parentElement !== document.documentElement) {
      for (const sibling of node.parentElement.children) {
        if (sibling === node) continue;
        if (sibling.hasAttribute("inert")) continue;
        isolated.push(sibling);
      }
      node = node.parentElement;
    }
    for (const el of isolated) el.setAttribute("inert", "");
    isolatedBackground = isolated;
    backgroundIsolated = true;
  }

  function releaseBackground() {
    for (const el of isolatedBackground) el.removeAttribute("inert");
    isolatedBackground = [];
    backgroundIsolated = false;
  }

  function syncToggle() {
    for (const toggle of toggles) {
      toggle.setAttribute("aria-expanded", String(open));
      /* `data-navigation-rail-label="Texto"` fija la etiqueta accesible; sin
       * atributo se gestiona sola (Expandir/Contraer). */
      const fixed = toggle.dataset.navigationRailLabel;
      if (fixed) {
        toggle.setAttribute("aria-label", fixed);
      } else {
        toggle.setAttribute(
          "aria-label",
          open ? "Contraer navegación" : "Expandir navegación",
        );
      }
    }
  }

  /** Refleja el estado en la clase y en la accesibilidad del panel. */
  function applyState() {
    if (isModal) {
      container.classList.toggle(OPEN_CLASS, open);
      container.setAttribute("aria-hidden", String(!open));
      if (open) {
        container.classList.remove(CLOSING_CLASS);
        root.removeAttribute("inert");
        root.removeAttribute("aria-hidden");
      } else {
        /* Mientras se desplaza sigue visible: bloquea el puntero y no recibe
         * foco hasta que termina (el cierre programa `inert`). */
        container.classList.add(CLOSING_CLASS);
      }
    } else {
      root.classList.toggle(EXPANDED_CLASS, open);
    }
    syncToggle();
  }

  /** Duración real de la transición de salida (con reduced-motion es ~1 ms). */
  function transitionMs(element) {
    const style = getComputedStyle(element);
    const toMs = (value) => {
      const v = value.trim();
      const n = parseFloat(v);
      if (Number.isNaN(n)) return 0;
      return v.endsWith("ms") ? n : n * 1000;
    };
    const durations = style.transitionDuration.split(",").map(toMs);
    const delays = style.transitionDelay.split(",").map(toMs);
    /* Se suma duración + retardo **por propiedad**: el retardo de `visibility`
     * no se acumula con el del `translate`. */
    return Math.max(
      0,
      ...durations.map((d, i) => d + (delays[i] ?? delays[0] ?? 0)),
    );
  }

  function setOpen(next, { focusFirst = false, returnFocus = true } = {}) {
    if (open === next) return;
    open = next;
    window.clearTimeout(exitTimer);

    if (isModal) {
      if (open) {
        opener = document.activeElement;
        if (!scrollLocked) {
          lockScroll(document);
          scrollLocked = true;
        }
        applyState();
        isolateBackground();
        /* M3: el foco inicial cae en el primer interactivo del panel, sea el
         * menú, el FAB o el primer destino. `focusable` respeta el orden DOM. */
        const first = focusable(root)[0];
        if (first) {
          first.focus({ preventScroll: true });
        } else if (!root.hasAttribute("tabindex")) {
          root.setAttribute("tabindex", "-1");
          root.focus({ preventScroll: true });
        }
      } else {
        applyState();
        /* La página vuelve a estar disponible antes de devolver el foco: el
         * disparador externo estaba en `inert` como fondo del modal. */
        releaseBackground();
        /* El foco sale **antes** de `inert`, y siempre a un disparador externo:
         * el menú de dentro queda inerte y `body` no es un destino útil. */
        const usable = opener instanceof HTMLElement &&
          opener !== document.body &&
          opener.isConnected &&
          !root.contains(opener);
        const external = [...toggles].find((node) => !root.contains(node));
        const target = usable ? opener : external ?? null;
        if (returnFocus) target?.focus({ preventScroll: true });
        /* Inerte de inmediato: quita el panel del orden de tabulación y del
         * árbol mientras se va; el puntero lo sigue bloqueando `--closing` y el
         * scrim, que cubre el contenedor. */
        root.setAttribute("inert", "");
        root.setAttribute("aria-hidden", "true");

        const exit = Math.max(transitionMs(root), 1);
        window.clearTimeout(exitTimer);
        cancelAnimationFrame(exitFrame);
        const finishExit = () => {
          window.clearTimeout(exitTimer);
          cancelAnimationFrame(exitFrame);
          exitFrame = 0;
          if (open) return;
          container.classList.remove(CLOSING_CLASS);
          if (scrollLocked) {
            unlockScroll(document);
            scrollLocked = false;
          }
        };
        /* La curva del spring aplana el desplazamiento mucho antes de su
         * duración nominal: se libera cuando el panel está realmente fuera de
         * la ventana, no a los 500 ms. */
        const watch = () => {
          if (open) return;
          const rect = root.getBoundingClientRect();
          const out =
            rect.right <= 0.5 || rect.left >= window.innerWidth - 0.5;
          if (out) finishExit();
          else exitFrame = requestAnimationFrame(watch);
        };
        exitFrame = requestAnimationFrame(watch);
        exitTimer = window.setTimeout(finishExit, exit + 60);
      }
    } else {
      applyState();
      if (open) {
        if (focusFirst || settings.focusFirstItemOnExpand) {
          items()[0]?.focus({ preventScroll: true });
        }
      } else if (root.contains(document.activeElement)) {
        /* Al contraer, el foco vuelve al control que cambió el modo. En un rail
         * «hide when collapsed» el menú interno desaparece, así que se prefiere
         * el disparador externo. */
        const external = [...toggles].find((node) => !root.contains(node));
        const hidden = root.classList.contains(
          "m3-navigation-rail--hide-collapsed",
        );
        const target = hidden
          ? external ?? [...toggles][0]
          : lastToggle?.isConnected
            ? lastToggle
            : [...toggles][0];
        target?.focus({ preventScroll: true });
      }
    }

    root.dispatchEvent(
      new CustomEvent("navigation-rail:toggle", {
        bubbles: true,
        detail: { expanded: open },
      }),
    );
  }

  function onToggleClick(event) {
    event.preventDefault();
    lastToggle = event.currentTarget;
    setOpen(!open);
  }

  function onScrimClick(event) {
    event.preventDefault();
    setOpen(false, { returnFocus: true });
  }

  function onDocumentKeydown(event) {
    if (!isModal || !open) return;
    /* Ctrl/Alt/Meta+Tab cambia de pestaña; Alt/Meta+Escape es del sistema. */
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key === "Tab") {
      trapTab(container, event);
      return;
    }
    if (!settings.collapseOnEscape) return;
    if (event.key !== "Escape") return;
    event.preventDefault();
    setOpen(false, { returnFocus: true });
  }

  /* En un modal, elegir un destino equivale a completar la navegación: se
   * cierra el panel para no dejar el scrim y la trampa de foco sobre la página
   * nueva. El drawer ya sigue este patrón. */
  function onItemClick(event) {
    if (!isModal || !open) return;
    if (event.defaultPrevented) return;
    if (
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    ) {
      return;
    }
    const item =
      event.target instanceof Element
        ? event.target.closest(ITEM_SELECTOR)
        : null;
    if (item && root.contains(item)) setOpen(false, { returnFocus: false });
  }

  function onKeydown(event) {
    /* En modal, Escape y Tab se escuchan en el documento: el foco puede estar
     * fuera del panel justo después de abrir o al volver del scrim. */
    if (
      !isModal &&
      event.key === "Escape" &&
      open &&
      settings.collapseOnEscape &&
      toggles.size > 0 &&
      !event.altKey &&
      !event.ctrlKey &&
      !event.metaKey
    ) {
      event.preventDefault();
      setOpen(false, { returnFocus: true });
      return;
    }

    /* M3: Space o Enter seleccionan el interactivo. En web, un <a> solo
     * responde a Enter; Space se añade para destinos y FAB enlazados. Los
     * <button> conservan su activación nativa. */
    if (
      event.key === " " &&
      !event.repeat &&
      !event.altKey &&
      !event.ctrlKey &&
      !event.metaKey
    ) {
      const control =
        event.target instanceof Element
          ? event.target.closest(
              "a[href], .m3-navigation-rail__item, .m3-navigation-rail__fab",
            )
          : null;
      if (
        control &&
        root.contains(control) &&
        !(control instanceof HTMLButtonElement)
      ) {
        event.preventDefault();
        control.click();
        return;
      }
    }

    const list = items();
    if (list.length === 0) return;
    const index = list.indexOf(document.activeElement);

    if (
      event.key !== "ArrowDown" &&
      event.key !== "ArrowUp" &&
      event.key !== "Home" &&
      event.key !== "End"
    ) {
      return;
    }
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    event.preventDefault();
    if (index === -1) {
      /* Desde el menú/FAB: ↓ y Home entran por el primero, ↑ y End por el último. */
      const target =
        event.key === "End" || event.key === "ArrowUp"
          ? list[list.length - 1]
          : list[0];
      target.focus({ preventScroll: true });
      return;
    }
    const last = list.length - 1;
    const next =
      event.key === "Home"
        ? 0
        : event.key === "End"
          ? last
          : event.key === "ArrowDown"
            ? Math.min(last, index + 1)
            : Math.max(0, index - 1);
    list[next].focus({ preventScroll: true });
  }

  for (const toggle of toggles) {
    toggle.addEventListener("click", onToggleClick);
  }
  scrim?.addEventListener("click", onScrimClick);
  document.addEventListener("keydown", onDocumentKeydown);
  root.addEventListener("keydown", onKeydown);
  root.addEventListener("click", onItemClick);

  /* Estado inicial coherente también sin interacción. */
  if (isModal && !open) {
    root.toggleAttribute("inert", true);
    root.setAttribute("aria-hidden", "true");
    container.setAttribute("aria-hidden", "true");
  }
  /* Un modal que nace abierto debe bloquear scroll y aislar el fondo igual
   * que si se hubiera abierto con el disparador. */
  if (isModal && open) {
    applyState();
    if (!scrollLocked) {
      lockScroll(document);
      scrollLocked = true;
    }
    isolateBackground();
    opener = [...toggles].find((node) => !root.contains(node)) ?? null;
    const first = focusable(root)[0];
    if (first) first.focus({ preventScroll: true });
    else if (!root.hasAttribute("tabindex")) {
      root.setAttribute("tabindex", "-1");
      root.focus({ preventScroll: true });
    }
  }
  syncToggle();

  const instance = {
    root,
    get expanded() {
      return open;
    },
    expand() {
      setOpen(true);
      return instance;
    },
    collapse() {
      setOpen(false, { returnFocus: true });
      return instance;
    },
    toggle() {
      setOpen(!open);
      return instance;
    },
    destroy() {
      window.clearTimeout(exitTimer);
      cancelAnimationFrame(exitFrame);
      for (const toggle of toggles) {
        toggle.removeEventListener("click", onToggleClick);
      }
      scrim?.removeEventListener("click", onScrimClick);
      document.removeEventListener("keydown", onDocumentKeydown);
      root.removeEventListener("keydown", onKeydown);
      root.removeEventListener("click", onItemClick);
      if (scrollLocked) {
        unlockScroll(document);
        scrollLocked = false;
      }
      releaseBackground();
      for (const [toggle, original] of toggleOriginals) {
        const attrs = {
          "aria-expanded": original.expanded,
          "aria-label": original.label,
          "aria-controls": original.controls,
          "aria-haspopup": original.haspopup,
        };
        for (const [name, value] of Object.entries(attrs)) {
          if (value === null) toggle.removeAttribute(name);
          else toggle.setAttribute(name, value);
        }
      }
      if (isModal) {
        container.classList.remove(OPEN_CLASS, CLOSING_CLASS);
        if (!hadContainerRole) container.removeAttribute("role");
        if (!hadAriaModal) container.removeAttribute("aria-modal");
        if (containerAriaHidden === null) {
          container.removeAttribute("aria-hidden");
        } else {
          container.setAttribute("aria-hidden", containerAriaHidden);
        }
        if (!containerHadLabel) container.removeAttribute("aria-label");
        else container.setAttribute("aria-label", containerLabel);
        if (!containerHadLabelledby) {
          container.removeAttribute("aria-labelledby");
        } else {
          container.setAttribute("aria-labelledby", containerLabelledby);
        }
      }
      if (rootHadInert) root.setAttribute("inert", "");
      else root.removeAttribute("inert");
      if (rootHadAriaHidden) {
        root.setAttribute("aria-hidden", rootAriaHiddenValue ?? "true");
      } else {
        root.removeAttribute("aria-hidden");
      }
      if (!rootHadTabindex) root.removeAttribute("tabindex");
      instances.delete(root);
    },
  };

  instances.set(root, instance);
  return instance;
}

/**
 * Inicializa todos los `.m3-navigation-rail` del ámbito.
 *
 * @param {ParentNode} [root=document]
 * @param {NavigationRailOptions} [options]
 */
export function initNavigationRails(root = document, options = {}) {
  /* Un `Element` o un `DocumentFragment` acotan la búsqueda a su subárbol
   * (antes un fragmento barría todo el documento). */
  const scope =
    root instanceof Element || root instanceof DocumentFragment
      ? root
      : document;
  const rails = new Set(scope.querySelectorAll(RAIL_SELECTOR));
  if (scope instanceof Element && scope.matches(RAIL_SELECTOR)) {
    rails.add(scope);
  }
  return [...rails].map((rail) => initNavigationRail(rail, options));
}

if (typeof document !== "undefined" && !globalThis.__M3_MANUAL_INIT__) {
  const boot = () => initNavigationRails();
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot, { once: true });
  } else {
    boot();
  }
}
