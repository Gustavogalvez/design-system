/**
 * Tooltip — comportamiento opcional para el tooltip de Material 3 Expressive.
 *
 * El CSS resuelve el aspecto y la apertura por hover y por foco. Este módulo
 * añade lo que el navegador no puede resolver sin medir:
 *
 * - volteo: si la burbuja no cabe en el lado que pide el markup (`--top`,
 *   `--bottom`, `--start`, `--end`), la coloca en el lado contrario;
 * - ajuste: la desplaza lo justo para que no se salga del viewport y recoloca
 *   la punta para que siga apuntando al disparador;
 * - `Esc` para descartarla mientras el puntero o el foco siguen encima;
 * - `show()` / `hide()` programáticos;
 * - rich persistente (`--persistent`): se abre con clic/toque (no con hover),
 *   permanece hasta interactuar fuera y admite `data-m3-tooltip-open`;
 * - rich interactivo (`--interactive`): el toque en sus acciones no la cierra.
 *
 * Es una mejora: sin este archivo el tooltip se sigue abriendo con el CSS y
 * las clases `m3-*` no cambian. El módulo escribe `data-side` y las variables
 * `--m3-tooltip-shift-*` en la burbuja; el CSS las usa solo cuando existen.
 * El ajuste al viewport se cuantiza en saltos de 8 px (M3) y luego se acota
 * al margen de seguridad para no salirse.
 *
 * Contrato de markup (ver docs/tooltip.md):
 *
 *   <span class="m3-tooltip-anchor" data-m3-tooltip>
 *     <button type="button" aria-label="Favorito"
 *             aria-describedby="tt-favorito">…</button>
 *     <span class="m3-tooltip" role="tooltip" id="tt-favorito">Texto</span>
 *   </span>
 *
 * API:
 *   initTooltip(anchor)      → controlador
 *   initAllTooltips(scope)   → controladores de los `.m3-tooltip-anchor`
 *
 * El módulo se autoinicializa sobre los `[data-m3-tooltip]` que existan al
 * cargarse. También se puede instanciar a mano con `initTooltip(...)`.
 *
 * Sin dependencias, ESM. El CSS no importa este archivo.
 */

const REGISTRY = new WeakMap();
/* Registro iterable: al abrir una burbuja hay que cerrar las demás. */
const ALL = new Set();

const VISIBLE_CLASS = "m3-tooltip-anchor--visible";
const DISMISSED_CLASS = "m3-tooltip-anchor--dismissed";
const PERSIST_CLASS = "m3-tooltip-anchor--persist";

/* Instancias con la burbuja abierta: al abrir una se cierran las demás para
 * que la persistencia de M3 no deje dos burbujas solapadas. */
const openInstances = new Set();

/* Márgenes de seguridad, en CSS px. `VIEWPORT_MARGIN` son los 8 dp de aire
   que el propio componente usa como separación mínima (`--space-2`); la punta
   nunca se acerca más de `ARROW_MARGIN` a un borde de la burbuja. */
const VIEWPORT_MARGIN = 8;
const ARROW_MARGIN = 12;
/* M3: el ajuste al viewport avanza en incrementos de 8 dp. */
const POSITION_STEP = 8;

/* Cuánto vive la clase `--persist`. Son los 1,5 s de M3 más el fundido de
   salida (`--md-sys-motion-effects-fast`, 150 ms): si la clase se retirara a
   los 1500 ms, la regla que corta la transición para `Esc` entraría justo
   cuando el fundido arranca y el cierre por API se vería como un corte seco. */
const PERSIST_MS = 1650;

const OPPOSITE = {
  top: "bottom",
  bottom: "top",
  start: "end",
  end: "start",
};

/**
 * Lado que pide el markup. Se miran las clases en el mismo orden en que las
 * escribe el CSS: `--end` gana a `--start`, `--bottom` y `--top`.
 *
 * @param {HTMLElement} tooltip
 * @returns {"top" | "bottom" | "start" | "end"}
 */
function baseSide(tooltip) {
  const classes = tooltip.classList;
  if (classes.contains("m3-tooltip--end")) return "end";
  if (classes.contains("m3-tooltip--start")) return "start";
  if (classes.contains("m3-tooltip--bottom")) return "bottom";
  return "top";
}

/**
 * Busca el anclaje a partir de un anclaje, del propio tooltip o de un
 * descendiente de cualquiera de los dos.
 *
 * @param {Element} root
 * @returns {HTMLElement | null}
 */
function findAnchor(root) {
  if (!(root instanceof Element)) return null;
  if (root.classList.contains("m3-tooltip-anchor")) return root;
  return root.closest(".m3-tooltip-anchor");
}

/**
 * Devuelve el disparador: el primer hijo del anclaje que no es la burbuja.
 *
 * @param {HTMLElement} anchor
 * @param {HTMLElement} tooltip
 * @returns {HTMLElement | null}
 */
function findTrigger(anchor, tooltip) {
  return (
    [...anchor.children].find(
      (child) => child !== tooltip && !child.classList.contains("m3-tooltip"),
    ) ?? null
  );
}

/** @param {number} value @param {number} min @param {number} max */
function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max);
}

/**
 * Redondea un desplazamiento al múltiplo de `POSITION_STEP` más cercano que
 * aleja la burbuja del borde, sin abandonar el rango permitido `[min, max]`.
 * Así el ajuste sigue la rejilla de 8 dp de M3 y nunca empeora el recorte.
 *
 * @param {number} desired
 * @param {number} min
 * @param {number} max
 */
function snapShift(desired, min, max) {
  const target = clamp(desired, min, max);
  if (target === 0) return 0;
  const magnitude = Math.ceil(Math.abs(target) / POSITION_STEP) * POSITION_STEP;
  const snapped = Math.sign(target) * magnitude;
  return clamp(snapped, min, max);
}

/** Redondea a dos decimales para no ensuciar el atributo `style`. */
function px(value) {
  return `${Math.round(value * 100) / 100}px`;
}

/**
 * Cuánto se sale una caja del área útil del viewport, en px. Sirve para
 * comparar el lado pedido con el contrario: menor es mejor.
 *
 * @param {DOMRect} rect
 * @param {number} maxX
 * @param {number} maxY
 */
function overflow(rect, maxX, maxY) {
  return (
    Math.max(0, VIEWPORT_MARGIN - rect.left) +
    Math.max(0, rect.right - maxX) +
    Math.max(0, VIEWPORT_MARGIN - rect.top) +
    Math.max(0, rect.bottom - maxY)
  );
}

/**
 * Rectángulo de la burbuja sin su escala de entrada. Cerrada vale 0,96, y
 * `getBoundingClientRect()` incluye ese escalado: medir así dejaría el ajuste
 * al viewport un 4 % corto justo cuando la burbuja toca un borde. Se anula la
 * escala solo durante la medida y se restaura en el mismo turno, antes de que
 * el navegador pinte, así que no arranca ni corta ninguna transición.
 *
 * @param {HTMLElement} tooltip
 * @returns {DOMRect}
 */
function layoutRect(tooltip) {
  /* Sin tocar el DOM: con una transición de `scale` en curso, escribir
   * `scale: 1` en línea mata la entrada (salta de 0,96 a 1 en un fotograma y
   * desaparece el retardo). Se mide el rect pintado y se deshace la escala a
   * mano con el origen real del transform. */
  const rect = tooltip.getBoundingClientRect();
  const style = tooltip.ownerDocument.defaultView.getComputedStyle(tooltip);
  const scale = parseFloat(style.scale);
  if (!scale || scale === 1) return rect;

  const [originX, originY] = style.transformOrigin.split(" ").map(parseFloat);
  const width = rect.width / scale;
  const height = rect.height / scale;
  return new DOMRect(
    rect.left + (originX || 0) * (scale - 1),
    rect.top + (originY || 0) * (scale - 1),
    width,
    height
  );
}

/**
 * Coloca la burbuja: elige el lado que cabe, la centra en el disparador y la
 * desplaza solo lo necesario para que quepa en el viewport.
 *
 * @param {ReturnType<typeof initTooltip>} instance
 */
function place(instance) {
  if (instance.destroyed || !instance.anchor.isConnected) return;

  const { trigger, tooltip } = instance;
  if (!trigger || !tooltip.isConnected) return;

  const root = tooltip.ownerDocument.documentElement;
  const vw = root.clientWidth;
  const vh = root.clientHeight;
  if (vw <= 0 || vh <= 0) return;

  const style = tooltip.style;

  /* Se mide desde cero: los desplazamientos son relativos a la posición
     natural que da el CSS para `data-side`. */
  style.setProperty("--m3-tooltip-shift-x", "0px");
  style.setProperty("--m3-tooltip-shift-y", "0px");
  style.setProperty("--m3-tooltip-arrow-shift-inline", "0px");
  style.setProperty("--m3-tooltip-arrow-shift-block", "0px");

  const requested = baseSide(tooltip);
  tooltip.dataset.side = requested;

  let rect = layoutRect(tooltip);
  if (rect.width === 0 || rect.height === 0) return;

  const maxX = vw - VIEWPORT_MARGIN;
  const maxY = vh - VIEWPORT_MARGIN;

  /* Volteo: solo se prueba el contrario si el lado pedido no cabe. Si ambos
     se salen (burbuja más alta o ancha que el espacio disponible), gana el
     que menos se sale y el ajuste posterior la mantiene dentro. */
  if (overflow(rect, maxX, maxY) > 0) {
    tooltip.dataset.side = OPPOSITE[requested];
    const flipped = layoutRect(tooltip);
    if (overflow(flipped, maxX, maxY) < overflow(rect, maxX, maxY)) {
      rect = flipped;
    } else {
      tooltip.dataset.side = requested;
    }
  }

  const side = tooltip.dataset.side;
  const vertical = side === "top" || side === "bottom";
  const { width, height } = rect;
  const anchorRect = trigger.getBoundingClientRect();

  let shiftX;
  let shiftY;

  if (vertical) {
    /* Eje principal vertical: se respeta el hueco que ya pone el CSS y solo
       se corrige si la burbuja se sale por arriba o por abajo. */
    const topMin = VIEWPORT_MARGIN;
    const topMax = Math.max(VIEWPORT_MARGIN, maxY - height);
    const desiredTop = clamp(rect.top, topMin, topMax);
    shiftY = snapShift(
      desiredTop - rect.top,
      topMin - rect.top,
      topMax - rect.top,
    );

    /* Eje transversal: centrada en el disparador y acotada al viewport. Así
       el ajuste no depende de si el RTL llega por `dir` o por `direction`. */
    const leftMin = VIEWPORT_MARGIN;
    const leftMax = Math.max(VIEWPORT_MARGIN, maxX - width);
    const desiredLeft = clamp(
      anchorRect.left + anchorRect.width / 2 - width / 2,
      leftMin,
      leftMax,
    );
    shiftX = snapShift(
      desiredLeft - rect.left,
      leftMin - rect.left,
      leftMax - rect.left,
    );
  } else {
    const leftMin = VIEWPORT_MARGIN;
    const leftMax = Math.max(VIEWPORT_MARGIN, maxX - width);
    const desiredLeft = clamp(rect.left, leftMin, leftMax);
    shiftX = snapShift(
      desiredLeft - rect.left,
      leftMin - rect.left,
      leftMax - rect.left,
    );

    const topMin = VIEWPORT_MARGIN;
    const topMax = Math.max(VIEWPORT_MARGIN, maxY - height);
    const desiredTop = clamp(
      anchorRect.top + anchorRect.height / 2 - height / 2,
      topMin,
      topMax,
    );
    shiftY = snapShift(
      desiredTop - rect.top,
      topMin - rect.top,
      topMax - rect.top,
    );
  }

  if (shiftX !== 0 || shiftY !== 0) {
    style.setProperty("--m3-tooltip-shift-x", px(shiftX));
    style.setProperty("--m3-tooltip-shift-y", px(shiftY));
  }

  /* La punta sigue apuntando al centro del disparador; si el desplazamiento
     la sacaría de la burbuja, se queda en el borde con un margen mínimo. */
  const direction = getComputedStyle(tooltip).direction;
  if (vertical) {
    const left = rect.left + shiftX;
    const desired = anchorRect.left + anchorRect.width / 2 - left;
    const arrow = clamp(desired, ARROW_MARGIN, width - ARROW_MARGIN);
    const delta = arrow - width / 2;
    style.setProperty(
      "--m3-tooltip-arrow-shift-inline",
      px(direction === "rtl" ? -delta : delta),
    );
  } else {
    const top = rect.top + shiftY;
    const desired = anchorRect.top + anchorRect.height / 2 - top;
    const arrow = clamp(desired, ARROW_MARGIN, height - ARROW_MARGIN);
    style.setProperty(
      "--m3-tooltip-arrow-shift-block",
      px(arrow - height / 2),
    );
  }
}

/**
 * ¿El comportamiento considera que la burbuja está abierta? Se calcula con
 * los mismos estados que usa el CSS (`:hover`, `:focus-visible` y la clase
 * `--visible`), no leyendo `visibility`, para poder recolocar justo antes de
 * que la transición de opacidad empiece.
 *
 * @param {ReturnType<typeof initTooltip>} instance
 */
function isShown(instance) {
  if (instance.dismissed) return false;
  if (instance.anchor.classList.contains(VISIBLE_CLASS)) return true;
  if (instance.anchor.matches(":has(:focus-visible)")) return true;
  /* El rich persistente ignora el hover: solo muestra su estado con foco de
     teclado o con la clase que pone `show()`/clic. */
  if (instance.persistent) return false;
  return instance.anchor.matches(":hover");
}

/** Quita el descarte de `Esc`; la próxima interacción puede abrirlo. */
function undismiss(instance) {
  if (!instance.dismissed) return;
  instance.dismissed = false;
  instance.anchor.classList.remove(DISMISSED_CLASS);
}

/**
 * Quita el descarte cuando termina la interacción que lo mantenía: si el
 * puntero o el foco siguen dentro, la burbuja debe permanecer oculta.
 *
 * @param {ReturnType<typeof initTooltip>} instance
 */
function releaseDismiss(instance) {
  if (!instance.dismissed) return;
  if (instance.anchor.matches(":hover")) return;
  if (instance.anchor.contains(instance.anchor.ownerDocument.activeElement)) {
    return;
  }
  undismiss(instance);
}

/**
 * Conecta un anclaje de tooltip. Si ya estaba inicializado devuelve el mismo
 * controlador, de modo que llamar dos veces es seguro.
 *
 * @param {Element} root Anclaje (`.m3-tooltip-anchor`), burbuja o descendiente
 * @returns {{
 *   anchor: HTMLElement,
 *   trigger: HTMLElement | null,
 *   tooltip: HTMLElement,
 *   show: () => void,
 *   hide: () => void,
 *   reposition: () => void,
 *   destroy: () => void,
 *   readonly isVisible: boolean,
 * }}
 */
export function initTooltip(root) {
  const anchor = findAnchor(root);
  if (!anchor) {
    throw new TypeError(
      "initTooltip: no se encontró un elemento .m3-tooltip-anchor",
    );
  }

  const existing = REGISTRY.get(anchor);
  if (existing) return existing;

  const tooltip =
    anchor.querySelector(":scope > .m3-tooltip") ??
    anchor.querySelector(".m3-tooltip");
  if (!tooltip) {
    throw new TypeError(
      "initTooltip: el anclaje no contiene un elemento .m3-tooltip",
    );
  }

  const trigger = findTrigger(anchor, tooltip);
  const doc = anchor.ownerDocument;
  const view = doc.defaultView ?? globalThis;
  const persistent = tooltip.classList.contains("m3-tooltip--persistent");

  let frame = 0;
  /* Temporizadores de persistencia vivos: destroy() los cancela para no dejar
     la clase `--persist` ni una referencia al anclaje durante 1,5 s. */
  const persistTimers = new Set();

  /** Aplica la persistencia de M3 (1,5 s) a esta burbuja. */
  function persist() {
    /* El rich persistente no espera 1,5 s: se oculta en cuanto la persona
       interactúa con otro elemento. */
    if (persistent) return;
    anchor.classList.add(PERSIST_CLASS);
    const timer = view.setTimeout(() => {
      persistTimers.delete(timer);
      anchor.classList.remove(PERSIST_CLASS);
    }, PERSIST_MS);
    persistTimers.add(timer);
  }

  const instance = {
    anchor,
    trigger,
    tooltip,
    persistent,
    dismissed: false,
    destroyed: false,
    get isVisible() {
      return isShown(instance);
    },

    /** Abre la burbuja de forma programática y la recoloca. */
    show() {
      if (instance.destroyed) return;
      /* El CSS suprime el tooltip de un disparador deshabilitado; la API
         mantiene la misma regla aunque se llame a mano. */
      if (trigger?.matches(":disabled, [aria-disabled='true']")) return;
      undismiss(instance);

      /* Una sola burbuja a la vez: cerrar las demás sin persistencia. La
         propia instancia puede seguir en el conjunto si ya estaba abierta
         (show() dos veces), así que se salta: si no, se cerraría a sí misma. */
      for (const other of openInstances) {
        if (other === instance) continue;
        other.anchor.classList.remove(VISIBLE_CLASS, PERSIST_CLASS);
        other.anchor.classList.add(DISMISSED_CLASS);
        other.dismissed = true;
      }
      openInstances.clear();
      openInstances.add(instance);

      anchor.classList.remove(PERSIST_CLASS);
      anchor.classList.add(VISIBLE_CLASS);
      place(instance);
    },

    /** Oculta la burbuja hasta que el puntero o el foco vuelvan a entrar. */
    hide() {
      if (instance.destroyed) return;
      openInstances.delete(instance);
      anchor.classList.remove(VISIBLE_CLASS);
      instance.dismissed = true;
      anchor.classList.add(DISMISSED_CLASS);
      /* M3: 1,5 s de persistencia, solo en la que se acaba de ocultar. */
      persist();
    },

    /** Vuelve a medir y colocar; útil tras cambiar el texto o el layout. */
    reposition() {
      if (instance.destroyed) return;
      if (isShown(instance)) place(instance);
    },

    destroy() {
      if (instance.destroyed) return;
      instance.destroyed = true;
      openInstances.delete(instance);
      if (frame) view.cancelAnimationFrame(frame);
      frame = 0;
      for (const timer of persistTimers) view.clearTimeout(timer);
      persistTimers.clear();
      anchor.removeEventListener("mouseenter", onEnter);
      anchor.removeEventListener("mouseleave", onLeave);
      anchor.removeEventListener("focusin", onFocusIn);
      anchor.removeEventListener("focusout", onFocusOut);
      anchor.removeEventListener("pointerdown", onPointerDown);
      anchor.removeEventListener("pointerup", onPointerUp);
      anchor.removeEventListener("click", onClick);
      doc.removeEventListener("pointerdown", onDocumentPointerDown, true);
      doc.removeEventListener("keydown", onKeyDown);
      view.removeEventListener("scroll", onViewportChange, true);
      view.removeEventListener("resize", onViewportChange);
      anchor.classList.remove(VISIBLE_CLASS, DISMISSED_CLASS, PERSIST_CLASS);
      tooltip.removeAttribute("data-side");
      for (const property of [
        "--m3-tooltip-shift-x",
        "--m3-tooltip-shift-y",
        "--m3-tooltip-arrow-shift-inline",
        "--m3-tooltip-arrow-shift-block",
      ]) {
        tooltip.style.removeProperty(property);
      }
      REGISTRY.delete(anchor);
      ALL.delete(instance);
    },
  };

  /* Cierra al instante cualquier otra burbuja: al cruzar con el puntero y al
     tabular entre anclas solo puede haber una. */
  function closeOthers() {
    for (const other of ALL) {
      if (other === instance) continue;
      other.anchor.classList.remove(VISIBLE_CLASS, PERSIST_CLASS);
      other.anchor.classList.add(DISMISSED_CLASS);
      other.dismissed = true;
    }
  }

  /* En táctil no existe `:hover` y el toque no marca `:focus-visible`: la
     burbuja se abre con un toque corto en el anclaje y se cierra al tocar
     fuera o con `Esc`. El umbral evita abrirla al terminar un scroll. */
  let touchStart = null;
  /* Marca el último pointerdown dentro del anclaje: al pulsar texto no
     enfocable de un rich persistente, `focusout` llega con relatedTarget nulo
     y no debe cerrarlo. */
  let lastInternalPointer = 0;

  function onPointerDown(event) {
    lastInternalPointer = performance.now();
    if (event.pointerType !== "touch") return;
    if (event.target instanceof Node && tooltip.contains(event.target)) return;
    touchStart = { x: event.clientX, y: event.clientY };
  }

  function onPointerUp(event) {
    if (event.pointerType !== "touch") return;
    /* El persistente se alterna con el evento `click` (ratón y toque); así un
       toque en una de sus acciones no lo cierra antes de activarla. */
    if (persistent) return;
    if (event.target instanceof Node && tooltip.contains(event.target)) return;
    const start = touchStart;
    touchStart = null;
    if (!start || instance.destroyed) return;
    const distance = Math.hypot(event.clientX - start.x, event.clientY - start.y);
    if (distance > 10) return;
    if (isShown(instance)) instance.hide();
    else instance.show();
  }

  /* Rich persistente: clic/toque en el disparador abre y otro clic cierra;
     pulsar una acción de dentro no lo alterna. */
  function onClick(event) {
    if (!persistent || instance.destroyed) return;
    const target = event.target;
    if (!(target instanceof Element)) return;
    if (tooltip.contains(target) || !anchor.contains(target)) return;
    if (isShown(instance)) instance.hide();
    else instance.show();
  }

  function onDocumentPointerDown(event) {
    /* El persistente cierra al interactuar con cualquier elemento ajeno; el
       transitorio solo usa el toque para abrir/cerrar en táctil. */
    if (!persistent && event.pointerType !== "touch") return;
    if (anchor.contains(event.target)) return;
    if (persistent) {
      if (isShown(instance)) instance.hide();
      return;
    }
    if (!anchor.classList.contains(VISIBLE_CLASS)) return;
    instance.hide();
  }

  function onEnter() {
    /* El hover no abre ni toca el rich persistente (M3). */
    if (persistent) return;
    if (instance.dismissed) undismiss(instance);
    closeOthers();
    place(instance);
  }

  function onLeave() {
    if (persistent) return;
    releaseDismiss(instance);
    /* M3: 1,5 s de persistencia también al salir con el puntero. */
    persist();
  }

  function onFocusIn() {
    if (instance.destroyed) return;
    if (instance.dismissed) undismiss(instance);
    closeOthers();
    place(instance);
  }

  function onFocusOut(event) {
    const next = event.relatedTarget;
    if (next instanceof Node && anchor.contains(next)) return;
    if (persistent) {
      if (next === null) {
        const pointerRecentlyInside = performance.now() - lastInternalPointer < 500;
        if (anchor.matches(":hover") || pointerRecentlyInside) return;
      }
      instance.hide();
      return;
    }
    releaseDismiss(instance);
    /* M3: la persistencia también aplica al perder el foco. */
    persist();
  }

  function onKeyDown(event) {
    if (event.key !== "Escape" || event.defaultPrevented || event.isComposing) {
      return;
    }
    if (!isShown(instance)) return;

    /* No se consume la tecla: el tooltip no es modal y un diálogo abierto
       debe seguir cerrándose con el mismo `Esc`. La persistencia de un
       `mouseleave` reciente se retira aquí: `Esc` es un descarte explícito y
       no debe esperar los 1,5 s de M3 (el temporizador la vuelve a quitar). */
    instance.dismissed = true;
    anchor.classList.remove(PERSIST_CLASS, VISIBLE_CLASS);
    anchor.classList.add(DISMISSED_CLASS);
  }

  function onViewportChange() {
    if (frame || instance.destroyed) return;
    frame = view.requestAnimationFrame(() => {
      frame = 0;
      if (instance.destroyed || !isShown(instance)) return;
      place(instance);
    });
  }

  anchor.addEventListener("mouseenter", onEnter);
  anchor.addEventListener("mouseleave", onLeave);
  anchor.addEventListener("focusin", onFocusIn);
  anchor.addEventListener("focusout", onFocusOut);
  anchor.addEventListener("pointerdown", onPointerDown);
  anchor.addEventListener("pointerup", onPointerUp);
  if (persistent) anchor.addEventListener("click", onClick);
  doc.addEventListener("pointerdown", onDocumentPointerDown, true);
  doc.addEventListener("keydown", onKeyDown);
  /* `capture` cubre también los contenedores con scroll propio. */
  view.addEventListener("scroll", onViewportChange, {
    capture: true,
    passive: true,
  });
  view.addEventListener("resize", onViewportChange, { passive: true });

  REGISTRY.set(anchor, instance);
  ALL.add(instance);

  /* Apertura inicial del rich persistente (p. ej. para presentar una función
     nueva al cargar) o si el puntero ya estaba encima al inicializar. */
  if (anchor.hasAttribute("data-m3-tooltip-open")) {
    instance.show();
  } else if (anchor.matches(":hover") || anchor.contains(doc.activeElement)) {
    place(instance);
  }

  return instance;
}

/**
 * Inicializa todos los `.m3-tooltip-anchor` de un ámbito. Un anclaje mal
 * formado no impide que se inicialicen los demás.
 *
 * @param {Document | ShadowRoot | Element} [scope]
 * @returns {Array<ReturnType<typeof initTooltip>>}
 */
export function initAllTooltips(scope = document) {
  const anchors = [];
  if (
    typeof Element !== "undefined" &&
    scope instanceof Element &&
    scope.matches(".m3-tooltip-anchor")
  ) {
    anchors.push(scope);
  }
  anchors.push(...scope.querySelectorAll(".m3-tooltip-anchor"));

  return anchors
    .map((anchor) => {
      try {
        return initTooltip(anchor);
      } catch (error) {
        console.error("[tooltip]", error);
        return null;
      }
    })
    .filter(Boolean);
}

/* Autoinicialización opt-in: solo los anclajes marcados con `data-m3-tooltip`.
   El resto sigue siendo CSS puro hasta que el producto llame a la API. */
if (typeof document !== "undefined" && !globalThis.__M3_MANUAL_INIT__) {
  const boot = () => {
    for (const anchor of document.querySelectorAll(
      ".m3-tooltip-anchor[data-m3-tooltip]",
    )) {
      try {
        initTooltip(anchor);
      } catch (error) {
        console.error("[tooltip]", error);
      }
    }
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot, { once: true });
  } else {
    boot();
  }
}
