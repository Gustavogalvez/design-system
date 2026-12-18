/**
 * Menu — comportamiento para el menú de Material 3 Expressive.
 *
 * Resuelve lo que el HTML nativo no cubre: abrir/cerrar el popover, foco
 * inicial, flechas, Home/End, Escape, Tab, clic fuera y `aria-expanded`.
 * La superficie y los estados viven en `src/components/menu.css`; este módulo
 * no inyecta estilos ni depende de ninguna librería.
 *
 * Contrato de markup:
 *   <div class="m3-menu-anchor">
 *     <button class="m3-menu__trigger" data-m3-menu-trigger
 *             aria-haspopup="menu" aria-expanded="false"
 *             aria-controls="menu-1">Acciones</button>
 *
 *     <div class="m3-menu" id="menu-1" role="menu" popover="manual">
 *       <button class="m3-menu__item" type="button" role="menuitem">…</button>
 *       <div class="m3-menu__divider" role="separator"></div>
 *     </div>
 *   </div>
 *
 * Selección: añade `data-m3-menu-select="single"` (o `"multiple"`) al menú y
 * usa `role="menuitemradio"` / `role="menuitemcheckbox"` con `aria-checked`.
 * El módulo mantiene `aria-checked`; el check visual lo pinta el CSS.
 *
 * API:
 *   initMenu(root, options) → controlador
 *   initAllMenus(scope)     → controladores de [data-m3-menu-trigger]
 *
 * Evento: `m3-menu-select` en el menú, burbujea.
 *   detail = { item, value, checked }
 *
 * Sin dependencias, ESM. El CSS no importa este archivo.
 */

import {
  applyCheckedChanges,
  checkedChanges,
  closesOnSelect,
} from "./_menu-selection.js";

const REGISTRY = new WeakMap();
/* Referencias débiles: retirar el DOM sin `destroy()` no retiene el controlador. */
const ALL = new Set();
const OPEN = [];
const ITEM_SELECTOR =
  '[role="menuitem"], [role="menuitemradio"], [role="menuitemcheckbox"]';

let uid = 0;

/**
 * Lado vertical con más hueco y su medida disponible (px, acotada a cero).
 * @param {number} roomAbove
 * @param {number} roomBelow
 * @returns {{ side: "above" | "below", room: number }}
 */
export function menuVerticalPlacement(roomAbove, roomBelow) {
  const above = Math.max(0, roomAbove);
  const below = Math.max(0, roomBelow);
  const side = above > below ? "above" : "below";
  return { side, room: side === "above" ? above : below };
}

function allControllers() {
  const live = [];
  for (const ref of ALL) {
    const controller = ref.deref();
    if (controller) live.push(controller);
    else ALL.delete(ref);
  }
  return live;
}

function forgetController(controller) {
  for (const ref of ALL) {
    const current = ref.deref();
    if (!current || current === controller) ALL.delete(ref);
  }
}

const supportsPopover =
  typeof HTMLElement !== "undefined" &&
  typeof HTMLElement.prototype.showPopover === "function";

const supportsAnchor =
  typeof CSS !== "undefined" &&
  typeof CSS.supports === "function" &&
  CSS.supports("position-area: block-end");

/* Firefox ancla el popup contra la posición pre-`translate` de un menú padre:
   el submenú aparecía desplazado lo que el padre se había movido. */
const isFirefox =
  typeof CSS !== "undefined" &&
  typeof CSS.supports === "function" &&
  CSS.supports("-moz-appearance: none");

function resolveTrigger(root) {
  if (!root || typeof root.matches !== "function") return null;
  if (root.matches("[data-m3-menu-trigger], .m3-menu__trigger")) return root;
  return root.querySelector("[data-m3-menu-trigger], .m3-menu__trigger");
}

function resolveMenu(trigger) {
  const id = trigger.getAttribute("aria-controls");
  const byId = id ? trigger.ownerDocument.getElementById(id) : null;
  /* Un ítem anidado solo puede apuntar a un menú que no lo contenga: el
     fallback por ancestro devolvería su propio menú padre, crearía un segundo
     controlador sobre él y le cambiaría el posicionamiento. */
  if (trigger.closest('[role="menu"], .m3-menu')) {
    return byId && !byId.contains(trigger) ? byId : null;
  }
  if (byId) return byId;
  const anchor = trigger.closest(".m3-menu-anchor");
  return (
    anchor?.querySelector("[popover], .m3-menu") ??
    trigger.parentElement?.querySelector(".m3-menu") ??
    null
  );
}

function menuItems(menu) {
  return [...menu.querySelectorAll(ITEM_SELECTOR)].filter(
    (item) =>
      item.closest('[role="menu"]') === menu && !item.hasAttribute("hidden"),
  );
}

function isDisabled(item) {
  return (
    item.hasAttribute("disabled") ||
    item.getAttribute("aria-disabled") === "true"
  );
}

function itemValue(item) {
  if (item.dataset.value !== undefined) return item.dataset.value;

  // La etiqueta visible es el nombre accesible. Evita que la ligadura del
  // icono (`check`, `edit`…) acabe dentro del valor del evento.
  const label = item.querySelector(".m3-menu__label");
  if (label) return label.textContent.trim();

  const clone = item.cloneNode(true);
  clone
    .querySelectorAll(
      ".m3-icon, .m3-menu__leading, .m3-menu__check, .m3-menu__trailing, .m3-menu__shortcut",
    )
    .forEach((node) => node.remove());
  return clone.textContent.replace(/\s+/g, " ").trim();
}

/**
 * Conecta un menú. Si el disparador ya estaba inicializado devuelve el mismo
 * controlador (nunca duplica listeners).
 *
 * @param {Element} root disparador o ancestro que lo contiene
 * @param {{ }} [options] reservado
 * @returns {{
 *   trigger: Element,
 *   menu: Element,
 *   isOpen: boolean,
 *   open: (options?: { focus?: boolean, focusLast?: boolean }) => void,
 *   close: (options?: { returnFocus?: boolean }) => void,
 *   toggle: () => void,
 *   destroy: () => boolean,
 * }}
 */
export function initMenu(root) {
  const trigger = resolveTrigger(root);
  if (!trigger) {
    throw new TypeError(
      "initMenu: no se encontró [data-m3-menu-trigger] ni .m3-menu__trigger",
    );
  }

  const existing = REGISTRY.get(trigger);
  if (existing) return existing;

  const menu = resolveMenu(trigger);
  if (!menu) {
    throw new TypeError(
      "initMenu: el disparador no apunta a un menú mediante aria-controls",
    );
  }

  const generatedMenuId = !menu.id;
  if (generatedMenuId) menu.id = `m3-menu-${++uid}`;
  const original = {
    triggerControls: trigger.getAttribute("aria-controls"),
    triggerHasPopup: trigger.getAttribute("aria-haspopup"),
    triggerExpanded: trigger.getAttribute("aria-expanded"),
    menuRole: menu.getAttribute("role"),
    menuPopover: menu.getAttribute("popover"),
    menuHidden: menu.getAttribute("hidden"),
  };
  trigger.setAttribute("aria-controls", menu.id);
  if (!trigger.hasAttribute("aria-haspopup")) {
    trigger.setAttribute("aria-haspopup", "menu");
  }
  trigger.setAttribute("aria-expanded", "false");
  if (!menu.hasAttribute("role")) menu.setAttribute("role", "menu");
  /* La clase se mira además del rol: el padre puede inicializarse después y
     todavía no tener `role`. */
  const parentMenu = trigger.closest('[role="menu"], .m3-menu');
  const isSubmenu = Boolean(parentMenu);
  const addedSubmenuClass = isSubmenu && !menu.classList.contains("m3-menu--submenu");
  if (isSubmenu) menu.classList.add("m3-menu--submenu");

  let anchorName = "";
  if (supportsPopover) {
    // El behavior es dueño del ciclo de vida: manual, sin light dismiss.
    menu.setAttribute("popover", "manual");
  } else {
    // Sin popover el menú es un bloque normal: se oculta hasta abrirlo.
    menu.hidden = true;
  }

  if (supportsAnchor) {
    anchorName = `--m3-menu-${++uid}`;
    trigger.style.setProperty("anchor-name", anchorName);
    menu.style.setProperty("position-anchor", anchorName);
  }

  let open = false;
  let fitFrame = 0;
  let documentListening = false;

  /* El padre pierde forma redondeada mientras un submenú suyo está abierto;
   * el CSS lee el atributo para el morphing de esquinas. */
  function setParentSubmenuActive(active) {
    if (!isSubmenu || !parentMenu) return;
    if (active) parentMenu.setAttribute("data-m3-menu-submenu-open", "");
    else parentMenu.removeAttribute("data-m3-menu-submenu-open");
  }

  function attachDocumentListeners() {
    if (documentListening) return;
    documentListening = true;
    const doc = trigger.ownerDocument;
    doc.addEventListener("pointerdown", onPointerDown, true);
    doc.addEventListener("keydown", onDocumentKeyDown, true);
    doc.addEventListener("scroll", onViewportChange, true);
    doc.defaultView?.addEventListener("resize", onViewportChange);
  }

  function detachDocumentListeners() {
    if (!documentListening) return;
    documentListening = false;
    const doc = trigger.ownerDocument;
    doc.removeEventListener("pointerdown", onPointerDown, true);
    doc.removeEventListener("keydown", onDocumentKeyDown, true);
    doc.removeEventListener("scroll", onViewportChange, true);
    doc.defaultView?.removeEventListener("resize", onViewportChange);
  }

  /* Recoloca en un frame sin acumular rAF si llegan varios scroll/resize. */
  function scheduleFit() {
    if (!open) return;
    if (fitFrame) cancelAnimationFrame(fitFrame);
    fitFrame = requestAnimationFrame(() => {
      fitFrame = 0;
      if (open) fitToViewport();
    });
  }

  function onViewportChange(event) {
    if (!open) return;
    /* El scroll interno de la lista no mueve el panel respecto al ancla. */
    if (
      event.type === "scroll" &&
      event.target instanceof Node &&
      menu.contains(event.target)
    ) {
      return;
    }
    scheduleFit();
  }

  function focusItem(position) {
    /* Los `disabled` nativos no pueden recibir foco: si el primero o el último
       lo está, el foco se quedaba en el disparador. */
    const items = menuItems(menu).filter((el) => !el.hasAttribute("disabled"));
    if (items.length === 0) {
      menu.tabIndex = -1;
      menu.focus();
      return;
    }
    let index = position === "last" ? items.length - 1 : 0;
    if (typeof position === "number") {
      index = (position + items.length) % items.length;
    }
    items[index].focus();
  }

  /* Hueco real sobre y bajo el disparador. Se consulta antes de abrir, para
     marcar el lado del que entra el panel, y después, para colocarlo. */
  function roomAroundTrigger() {
    const margin = 8;
    const gap = 4;
    const view = menu.ownerDocument.defaultView ?? globalThis;
    const triggerRect = trigger.getBoundingClientRect();
    return {
      margin,
      gap,
      view,
      triggerRect,
      roomBelow: view.innerHeight - margin - triggerRect.bottom - gap,
      roomAbove: triggerRect.top - margin - gap,
    };
  }

  function openMenu({ focus = true, focusLast = false } = {}) {
    if (open) {
      if (focus) focusItem(focusLast ? "last" : 0);
      return;
    }

    open = true;
    trigger.setAttribute("aria-expanded", "true");

    /* El lado se marca antes de mostrar: el CSS deriva de él la esquina y el
       sentido del `transform` de entrada. Cambiarlo después arrancaría la
       animación desde otra esquina. Un submenú se coloca al lado, no arriba
       o abajo. */
    if (isSubmenu) {
      menu.dataset.m3MenuSide = "inline";
      /* Solo un submenú abierto por padre: el hermano anterior se cierra. */
      for (const sibling of allControllers()) {
        if (
          sibling !== controller &&
          sibling.isOpen &&
          sibling.parent === controller.parent
        ) {
          sibling.close({ returnFocus: false });
        }
      }
      setParentSubmenuActive(true);
    } else {
      const space = roomAroundTrigger();
      menu.dataset.m3MenuSide = menuVerticalPlacement(
        space.roomAbove,
        space.roomBelow,
      ).side;
    }

    if (supportsPopover) {
      try {
        if (!menu.matches(":popover-open")) menu.showPopover();
      } catch {
        // showPopover lanza si el elemento no está conectado o ya está abierto.
      }
    } else {
      menu.hidden = false;
      menu.setAttribute("data-m3-menu-open", "");
    }

    if (!OPEN.includes(controller)) OPEN.push(controller);
    attachDocumentListeners();

    /* Acota el menú al espacio real: el ancho publicado (280) no cabe en
       ventanas de 320 y el alto de 20 ítems se sale por abajo. Los fallbacks
       de CSS solo voltean, no encogen. */
    fitToViewport();
    /* En el primer popover del documento el anclaje puede asentarse en el
       siguiente frame; se recalcula una vez antes de darlo por colocado. */
    scheduleFit();

    if (focus) focusItem(focusLast ? "last" : 0);
  }

  /* Caja del panel sin la animación de entrada. `getBoundingClientRect()`
     devuelve la caja ya escalada y desplazada por la transición de apertura:
     medir con ella dejaba el reposo a 8/12 px del ancla y el recorte a 2 px del
     borde. Se deshace el `transform` con su propio origen en vez de apagarlo,
     porque quitar el estilo a mitad de la transición cancelaría la entrada. El
     `translate` de colocación ya está retirado cuando se llama. */
  function layoutBox() {
    const style = getComputedStyle(menu);
    const width = menu.offsetWidth;
    const height = menu.offsetHeight;
    /* Fuerza el cálculo del anclaje antes de medir: en el primer popover del
       documento la caja podía leerse todavía sin `position-area`. */
    menu.getBoundingClientRect();
    const rect = menu.getBoundingClientRect();
    let { left, top } = rect;
    if (style.transform !== "none") {
      const m = new DOMMatrixReadOnly(style.transform);
      /* La entrada solo escala y desplaza. Con rotación o reflejo el rect ya no
         es la caja transformada y se usa tal cual. */
      if (m.b === 0 && m.c === 0 && m.a > 0 && m.d > 0) {
        const [originX, originY] = style.transformOrigin
          .split(" ")
          .map(parseFloat);
        left = rect.left - (1 - m.a) * originX - m.e;
        top = rect.top - (1 - m.d) * originY - m.f;
      }
    }

    return {
      left,
      top,
      right: left + width,
      bottom: top + height,
      width,
      height,
    };
  }

  function fitToViewport() {
    const { margin, gap, view, triggerRect, roomBelow, roomAbove } =
      roomAroundTrigger();
    const submenu = menu.classList.contains("m3-menu--submenu");

    menu.style.removeProperty("max-inline-size");
    menu.style.removeProperty("max-block-size");
    menu.style.removeProperty("translate");

    /* 1) Ancho: nunca más que la ventana. */
    const available = view.innerWidth - margin * 2;
    if (menu.offsetWidth > available) {
      menu.style.maxInlineSize = `${available}px`;
    }

    /* 2) Lado y hueco actuales del ancla: al hacer scroll/resize el
       disparador puede cambiar de lado y reutilizar el de la apertura
       recortaba el menú. En submenús el lado es inline. */
    let room;
    if (submenu) {
      room = Math.max(0, view.innerHeight - margin * 2);
    } else {
      const placement = menuVerticalPlacement(roomAbove, roomBelow);
      menu.dataset.m3MenuSide = placement.side;
      room = placement.room;
    }
    const useAbove = menu.dataset.m3MenuSide === "above";

    if (room > 0 && menu.offsetHeight > room) {
      menu.style.maxBlockSize = `${Math.round(room)}px`;
    }

    /* 3) Si el CSS no lo dejó en ese lado, se coloca con `translate`. */
    const rect = layoutBox();
    let dx = 0;
    if (rect.left < margin) dx = margin - rect.left;
    else if (rect.right > view.innerWidth - margin) {
      dx = view.innerWidth - margin - rect.right;
    }

    let dy = 0;
    if (room > 0 && !submenu) {
      /* Con anchor positioning el navegador ya voltea el bloque con
         `position-try-fallbacks`; recalcular `targetTop` aquí duplicaba el
         desplazamiento si la primera medición llegaba antes del anclaje. */
      if (!supportsAnchor) {
        const targetTop = useAbove
          ? triggerRect.top - gap - rect.height
          : triggerRect.bottom + gap;
        dy = targetTop - rect.top;
      }
    } else if (submenu) {
      /* En Firefox el popup se mide contra el padre sin su `translate`:
         se alinea al ítem antes de corregir el viewport. */
      if (isFirefox) dy = triggerRect.top - rect.top;
      /* Si la caja se sale por abajo, se sube lo justo para que el último
         ítem siga alcanzable. */
      const overflowBottom =
        rect.bottom + dy - (view.innerHeight - margin);
      if (overflowBottom > 0) {
        dy -= Math.min(
          overflowBottom,
          Math.max(0, rect.top + dy - margin),
        );
      }
    }

    if (Math.abs(dx) > 1 || Math.abs(dy) > 1) {
      menu.style.translate = `${Math.round(dx)}px ${Math.round(dy)}px`;
    }

    /* 4) Esquina del ancla para el origen del `transform`: el borde del panel
       que comparte con el disparador, contando el ajuste. `flip-inline` y
       `dir="rtl"` en la raíz lo llevan al lado derecho. */
    const sideLeft = rect.left + dx;
    menu.dataset.m3MenuSideInline =
      Math.abs(sideLeft + rect.width - triggerRect.right) <
      Math.abs(sideLeft - triggerRect.left)
        ? "right"
        : "left";
  }

  /* Un submenú abierto pertenece a este menú: se cierra antes que el padre,
     también cuando el popover se cierra por fuera (`hidePopover`). */
  function closeChildren() {
    for (const other of allControllers()) {
      if (other !== controller && other.parent === controller && other.isOpen) {
        other.close({ returnFocus: false });
      }
    }
  }

  function closeMenu({ returnFocus = true } = {}) {
    if (!open) return;

    closeChildren();
    setParentSubmenuActive(false);

    open = false;
    if (fitFrame) {
      cancelAnimationFrame(fitFrame);
      fitFrame = 0;
    }
    const openIndex = OPEN.indexOf(controller);
    if (openIndex !== -1) OPEN.splice(openIndex, 1);
    trigger.setAttribute("aria-expanded", "false");

    if (supportsPopover) {
      try {
        if (menu.matches(":popover-open")) menu.hidePopover();
      } catch {
        // `hidePopover()` lanza si el elemento ya salió del top layer.
      }
    } else {
      menu.hidden = true;
      menu.removeAttribute("data-m3-menu-open");
    }

    /* El búfer de type-ahead no sobrevive al cierre. */
    clearTimeout(typeTimer);
    typeBuffer = "";

    detachDocumentListeners();
    if (returnFocus) trigger.focus();
  }

  function childController(item) {
    const id = item.getAttribute("aria-controls");
    if (!id) return null;
    const childMenu = item.ownerDocument.getElementById(id);
    if (!childMenu) return null;
    return allControllers().find((candidate) => candidate.menu === childMenu) ?? null;
  }

  function activate(item) {
    const mode = menu.dataset.m3MenuSelect;
    const items = menuItems(menu);
    const changes = checkedChanges(
      items.map((node) => ({
        role: node.getAttribute("role"),
        checked: node.getAttribute("aria-checked") === "true",
      })),
      items.indexOf(item),
      mode,
    );

    applyCheckedChanges(items, changes);

    const checkedAttr = item.getAttribute("aria-checked");
    menu.dispatchEvent(
      new CustomEvent("m3-menu-select", {
        bubbles: true,
        detail: {
          item,
          value: itemValue(item),
          checked: checkedAttr === null ? undefined : checkedAttr === "true",
        },
      }),
    );

    // Multiselección: el menú sigue abierto y el foco no se mueve.
    if (!closesOnSelect(mode)) {
      item.focus();
      return;
    }
    /* Elegir en un submenú cierra la cadena completa y devuelve el foco al
       disparador superior; no solo al padre inmediato. */
    const ancestors = [];
    for (let ancestor = controller.parent; ancestor; ancestor = ancestor.parent) {
      ancestors.push(ancestor);
    }
    closeMenu();
    for (const ancestor of ancestors) ancestor.close();
  }

  // --- Listeners ---------------------------------------------------------

  function onTriggerClick(event) {
    if (isDisabled(trigger)) {
      event.preventDefault();
      return;
    }
    // Un disparador <a href> no debe navegar: solo abre el menú.
    event.preventDefault();
    if (isSubmenu) event.stopPropagation();
    if (open) closeMenu();
    else openMenu();
  }

  function onTriggerKeyDown(event) {
    if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    event.preventDefault();
    if (!open) openMenu({ focusLast: event.key === "ArrowUp" });
    else focusItem(event.key === "ArrowUp" ? "last" : 0);
  }

  /* El icono es una ligadura dentro del texto: para el type-ahead se usa solo
     la etiqueta. */
  function labelText(el) {
    const label = el.querySelector(".m3-menu__label");
    return (label ? label.textContent : el.textContent || "")
      .trim()
      .toLowerCase();
  }

  /* Búfer del type-ahead por instancia: dos menús no deben compartir las
     letras tecleadas ni el temporizador de 500 ms. */
  let typeBuffer = "";
  let typeTimer = 0;

  function onMenuKeyDown(event) {
    if (!open || event.defaultPrevented) return;
    if (event.altKey || event.ctrlKey || event.metaKey) return;

    /* El evento burbujea del submenú al padre: sin este filtro el type-ahead y
       las flechas movían el foco a un ítem del menú equivocado. */
    const owner =
      event.target instanceof Element
        ? event.target.closest('[role="menu"], .m3-menu')
        : null;
    if (owner !== menu) return;

    // Tab cierra y deja que el foco siga su orden natural desde el disparador.
    if (event.key === "Tab") {
      closeMenu();
      return;
    }

    /* Type-ahead de M3: una letra salta al primer ítem que empieza por ella y
       las siguientes se acumulan durante 500 ms. */
    if (event.key.length === 1 && event.key !== " ") {
      typeBuffer += event.key.toLowerCase();
      clearTimeout(typeTimer);
      typeTimer = setTimeout(() => {
        typeBuffer = "";
      }, 500);

      const candidates = menuItems(menu).filter(
        (el) => !el.hasAttribute("disabled"),
      );
      const match = candidates.find((el) =>
        labelText(el).startsWith(typeBuffer),
      );
      if (match) {
        event.preventDefault();
        match.focus();
      }
      return;
    }

    const target = event.target;
    const item =
      target instanceof Element ? target.closest(ITEM_SELECTOR) : null;
    if (!item || !menu.contains(item)) return;

    /* En RTL el submenú abre hacia la izquierda: la flecha que abre es la
       que apunta al final del eje, y la que cierra apunta al inicio. */
    const rtl = getComputedStyle(menu).direction === "rtl";
    const openKey = rtl ? "ArrowLeft" : "ArrowRight";
    const closeKey = rtl ? "ArrowRight" : "ArrowLeft";

    if (
      event.key === openKey &&
      item.getAttribute("aria-haspopup") === "menu" &&
      !isDisabled(item)
    ) {
      const child = childController(item);
      if (child) {
        event.preventDefault();
        child.open({ focus: true });
        return;
      }
    }

    if (event.key === closeKey && isSubmenu) {
      event.preventDefault();
      closeMenu();
      return;
    }

    const all = menuItems(menu);
    /* Un `<button disabled>` no puede recibir foco: si entra en el recorrido,
       las flechas se quedan atascadas en el ítem anterior. `aria-disabled` sí
       se recorre, porque sigue siendo enfocable. */
    const items = all.filter((el) => !el.hasAttribute("disabled"));
    const index = items.indexOf(item);
    if (index === -1) return;

    let next;
    switch (event.key) {
      case "ArrowDown":
        next = index + 1;
        break;
      case "ArrowUp":
        next = index - 1;
        break;
      case "Home":
        next = 0;
        break;
      case "End":
        next = items.length - 1;
        break;
      default:
        return;
    }

    event.preventDefault();
    items[(next + items.length) % items.length].focus();
  }

  function onMenuClick(event) {
    const target = event.target;
    const item =
      target instanceof Element ? target.closest(ITEM_SELECTOR) : null;
    /* Un clic en un submenú no lo activa su menú padre: sin este filtro se
       emitía un `m3-menu-select` extra en cada ancestro. */
    if (!item || item.closest('[role="menu"], .m3-menu') !== menu) return;

    // M3: un ítem deshabilitado puede enfocarse, pero no se activa.
    if (isDisabled(item)) {
      event.preventDefault();
      item.focus();
      return;
    }

    if (item.getAttribute("aria-haspopup") === "menu") {
      const child = childController(item);
      if (child) {
        event.preventDefault();
        child.open({ focus: true });
        return;
      }
    }

    activate(item);
  }

  function onPointerDown(event) {
    if (!open) return;
    const target = event.target;
    if (!(target instanceof Node)) return;
    if (
      OPEN.some(
        (candidate) =>
          candidate.menu.contains(target) || candidate.trigger.contains(target),
      )
    ) {
      return;
    }
    closeMenu({ returnFocus: false });
  }

  function onDocumentKeyDown(event) {
    if (!open || event.key !== "Escape" || event.defaultPrevented) return;
    /* El Escape pertenece al menú que contiene el foco; si el foco está fuera
       del top layer, al abierto más profundo. Sin esto, con varios menús
       abiertos a la vez, cerrar uno ajeno movía el foco a otro disparador. */
    const doc = menu.ownerDocument;
    const openInDoc = [...OPEN].reverse().filter(
      (entry) => entry.menu.ownerDocument === doc,
    );
    const focused = openInDoc.find(
      (entry) =>
        entry.menu.contains(doc.activeElement) ||
        entry.trigger.contains(doc.activeElement),
    );
    const owner = focused ?? openInDoc[0];
    if (owner !== controller) return;
    event.preventDefault();
    /* Cada menú abierto enlaza su propio keydown en document: stopPropagation
       no frena a los demás listeners del mismo target. */
    event.stopImmediatePropagation();
    closeMenu();
  }

  // Si el popover se cierra por otra vía (hidePopover externo), sincroniza.
  function onToggle(event) {
    if (event.newState !== "closed" || !open) return;
    if (fitFrame) {
      cancelAnimationFrame(fitFrame);
      fitFrame = 0;
    }
    closeChildren();
    setParentSubmenuActive(false);
    clearTimeout(typeTimer);
    typeBuffer = "";
    open = false;
    const openIndex = OPEN.indexOf(controller);
    if (openIndex !== -1) OPEN.splice(openIndex, 1);
    trigger.setAttribute("aria-expanded", "false");
    detachDocumentListeners();
  }

  trigger.addEventListener("click", onTriggerClick);
  trigger.addEventListener("keydown", onTriggerKeyDown);
  menu.addEventListener("keydown", onMenuKeyDown);
  menu.addEventListener("click", onMenuClick);
  menu.addEventListener("toggle", onToggle);

  const controller = {
    trigger,
    menu,
    get parent() {
      const parent = trigger.closest('[role="menu"]');
      if (!parent) return null;
      return allControllers().find((candidate) => candidate.menu === parent) ?? null;
    },
    get isOpen() {
      return open;
    },
    open(options = {}) {
      openMenu(options);
    },
    close(options = {}) {
      closeMenu(options);
    },
    toggle() {
      if (open) closeMenu();
      else openMenu();
    },
    destroy() {
      if (open) closeMenu({ returnFocus: false });
      if (fitFrame) {
        cancelAnimationFrame(fitFrame);
        fitFrame = 0;
      }
      clearTimeout(typeTimer);

      trigger.removeEventListener("click", onTriggerClick);
      trigger.removeEventListener("keydown", onTriggerKeyDown);
      menu.removeEventListener("keydown", onMenuKeyDown);
      menu.removeEventListener("click", onMenuClick);
      menu.removeEventListener("toggle", onToggle);

      /* Restaura los atributos que inyectó initMenu para que reinstanciar el
         mismo markup parta del contrato original. */
      const restoreAttribute = (element, name, value) => {
        if (value === null) element.removeAttribute(name);
        else element.setAttribute(name, value);
      };
      restoreAttribute(trigger, "aria-controls", original.triggerControls);
      restoreAttribute(trigger, "aria-haspopup", original.triggerHasPopup);
      restoreAttribute(trigger, "aria-expanded", original.triggerExpanded);
      restoreAttribute(menu, "role", original.menuRole);
      restoreAttribute(menu, "popover", original.menuPopover);
      restoreAttribute(menu, "hidden", original.menuHidden);
      if (generatedMenuId) menu.removeAttribute("id");

      /* El módulo escribió estos estilos en `openMenu()`/`fitToViewport()`;
         destroy() los retira para no dejar el menú desplazado o recortado. */
      menu.style.removeProperty("max-inline-size");
      menu.style.removeProperty("max-block-size");
      menu.style.removeProperty("translate");
      delete menu.dataset.m3MenuSide;
      delete menu.dataset.m3MenuSideInline;
      menu.removeAttribute("data-m3-menu-open");

      if (anchorName) {
        trigger.style.removeProperty("anchor-name");
        menu.style.removeProperty("position-anchor");
      }
      if (addedSubmenuClass) menu.classList.remove("m3-menu--submenu");
      setParentSubmenuActive(false);

      const openIndex = OPEN.indexOf(controller);
      if (openIndex !== -1) OPEN.splice(openIndex, 1);
      forgetController(controller);
      REGISTRY.delete(trigger);
      return true;
    },
  };

  ALL.add(new WeakRef(controller));
  REGISTRY.set(trigger, controller);
  return controller;
}

/**
 * Inicializa todos los disparadores marcados con `data-m3-menu-trigger`
 * dentro de `scope`. Llamar una vez, con el DOM listo.
 *
 * @param {Document | ShadowRoot | Element} [scope]
 * @returns {ReturnType<typeof initMenu>[]}
 */
export function initAllMenus(scope = document) {
  const triggers = [];
  if (
    scope instanceof Element &&
    scope.matches("[data-m3-menu-trigger], .m3-menu__trigger")
  ) {
    triggers.push(scope);
  }
  triggers.push(
    ...scope.querySelectorAll("[data-m3-menu-trigger], .m3-menu__trigger"),
  );
  return triggers.map((trigger) => initMenu(trigger));
}
