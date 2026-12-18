/**
 * Carousel: mejora progresiva de foco, teclado, puntos y anuncio de posición.
 *
 * Chrome no desplaza un contenedor con scroll-snap cuando el elemento enfocado
 * ya está «parcialmente visible»: al tabular, la tarjeta quedaba al 17–29 % y
 * el texto no se leía. El CSS no puede corregirlo (ni `scroll-margin-inline`),
 * así que este módulo lo resuelve con `scrollIntoView`.
 *
 * Los puntos (`.m3-carousel__dots`) marcan con `aria-current="true"` el
 * elemento con más superficie visible dentro del scroller y, al hacer clic,
 * desplazan el scroller sin saltar la página. Las flechas recorren los
 * elementos anteriores/siguientes (horizontal o vertical en full-screen) y
 * cada enlace recibe una descripción «1 de N». El parallax vive en el CSS con
 * animaciones ligadas al scroll; este módulo no lo calcula.
 *
 * Uso:
 *   import { initCarousels } from "./src/behaviors/carousel.js";
 *   initCarousels();
 */

const SELECTOR = ".m3-carousel";
const SCROLLER = ".m3-carousel__scroller";
const ITEMS = ".m3-carousel__item";
const LINKS = ".m3-carousel__link";
const DOTS = ".m3-carousel__dot";
const POSITION_CLASS = "m3-carousel__position";

const views = new WeakMap();
let positionId = 0;

function prefersReducedMotion() {
  return (
    typeof globalThis.matchMedia === "function" &&
    globalThis.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

function isVerticalScroller(scroller) {
  const snapType = globalThis.getComputedStyle?.(scroller).scrollSnapType;
  return typeof snapType === "string" && snapType.startsWith("y");
}

/** Devuelve el objetivo enfocable del elemento o `null` si está deshabilitado. */
function focusTargetFor(item) {
  if (item.getAttribute("aria-disabled") === "true") return null;
  const link = item.querySelector(`${LINKS}, a[href], button`);
  if (!link) return null;
  if (
    link.disabled ||
    link.getAttribute("aria-disabled") === "true" ||
    link.getAttribute("tabindex") === "-1" ||
    link.hasAttribute("hidden")
  ) {
    return null;
  }
  return link;
}

/**
 * Crea un `<span>` recortado con «N de total» y lo enlaza como descripción del
 * enlace. Guarda el `aria-describedby` original para `destroy()`.
 */
function addPositionDescriptions(root, items) {
  if (items.length < 2) return [];
  const doc = root.ownerDocument;
  const entries = [];
  items.forEach((item, index) => {
    const link = item.querySelector(LINKS);
    if (!link) return;
    const span = doc.createElement("span");
    span.className = POSITION_CLASS;
    span.id = `m3-carousel-position-${++positionId}`;
    span.textContent = `${index + 1} de ${items.length}`;
    const original = link.getAttribute("aria-describedby");
    link.setAttribute(
      "aria-describedby",
      original ? `${original} ${span.id}` : span.id,
    );
    item.append(span);
    entries.push({ link, span, original });
  });
  return entries;
}

function removePositionDescriptions(entries) {
  for (const { link, span, original } of entries) {
    if (original === null) link.removeAttribute("aria-describedby");
    else link.setAttribute("aria-describedby", original);
    span.remove();
  }
}

/**
 * Desplaza el scroller (no la página) para alinear un elemento. Calcula el
 * destino con los rects del scroller y del elemento, usando el padding lógico
 * para `start` y el centro del viewport para `center`; así funciona igual en
 * LTR, RTL y en el eje vertical de full-screen.
 */
function scrollItemWithinScroller(scroller, item, centered, behavior) {
  const scrollerRect = scroller.getBoundingClientRect();
  const itemRect = item.getBoundingClientRect();
  const style = getComputedStyle(scroller);

  if (isVerticalScroller(scroller)) {
    const paddingTop = parseFloat(style.paddingTop) || 0;
    const target = centered
      ? scrollerRect.top + scrollerRect.height / 2
      : scrollerRect.top + paddingTop;
    const current = centered
      ? itemRect.top + itemRect.height / 2
      : itemRect.top;
    scroller.scrollTo({
      top: scroller.scrollTop + (current - target),
      behavior,
    });
    return;
  }

  const rtl = style.direction === "rtl";
  const paddingStart =
    parseFloat(rtl ? style.paddingRight : style.paddingLeft) || 0;
  const target = centered
    ? scrollerRect.left + scrollerRect.width / 2
    : rtl
      ? scrollerRect.right - paddingStart
      : scrollerRect.left + paddingStart;
  const current = centered
    ? itemRect.left + itemRect.width / 2
    : rtl
      ? itemRect.right
      : itemRect.left;
  scroller.scrollTo({
    left: scroller.scrollLeft + (current - target),
    behavior,
  });
}

/**
 * Intercepta el clic en los puntos para desplazar solo el scroller (sin
 * arrastrar la página) actualizando el hash. Respeta modificadores para no
 * romper «abrir en pestaña nueva» ni el clic con teclado.
 */
function attachDotClicks({ root, scroller, dots }) {
  const doc = root.ownerDocument;
  const listeners = dots.map((dot) => {
    const onClick = (event) => {
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      ) {
        return;
      }
      const href = dot.getAttribute("href");
      if (!href || !href.startsWith("#") || href.length < 2) return;
      let target;
      try {
        target = doc.getElementById(decodeURIComponent(href.slice(1)));
      } catch {
        return;
      }
      const item = target?.closest?.(ITEMS);
      if (!item || item.closest(SELECTOR) !== root || !scroller.contains(item)) {
        return;
      }
      event.preventDefault();
      const centered =
        getComputedStyle(item).scrollSnapAlign.includes("center");
      const behavior = prefersReducedMotion() ? "instant" : "smooth";
      scrollItemWithinScroller(scroller, item, centered, behavior);
      try {
        doc.defaultView?.history.pushState(null, "", href);
      } catch {
        /* Origen opaco o file://: se conserva el desplazamiento sin hash. */
      }
    };
    dot.addEventListener("click", onClick);
    return { dot, onClick };
  });
  return () => {
    for (const { dot, onClick } of listeners) {
      dot.removeEventListener("click", onClick);
    }
  };
}

/**
 * Mueve el foco al elemento anterior/siguiente con las flechas del eje del
 * carrusel: izquierda/derecha en horizontal (invertidas en RTL) y arriba/abajo
 * en full-screen vertical. En horizontal arriba/abajo no se capturan para que
 * la página siga desplazándose con normalidad.
 */
function createKeyboardHandler({ root, scroller, items }) {
  return (event) => {
    if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) {
      return;
    }
    const origin =
      event.target instanceof Element ? event.target.closest(LINKS) : null;
    if (
      !origin ||
      !scroller.contains(origin) ||
      origin.closest(SELECTOR) !== root
    ) {
      return;
    }
    const currentItem = origin.closest(ITEMS);
    const index = currentItem ? items.indexOf(currentItem) : -1;
    if (index < 0) return;

    const vertical = isVerticalScroller(scroller);
    let step = 0;
    if (vertical) {
      if (event.key === "ArrowDown") step = 1;
      else if (event.key === "ArrowUp") step = -1;
    } else {
      const rtl = getComputedStyle(scroller).direction === "rtl";
      if (event.key === "ArrowRight") step = rtl ? -1 : 1;
      else if (event.key === "ArrowLeft") step = rtl ? 1 : -1;
    }
    if (step === 0) return;

    let nextIndex = index + step;
    while (nextIndex >= 0 && nextIndex < items.length) {
      const target = focusTargetFor(items[nextIndex]);
      if (target) {
        event.preventDefault();
        target.focus();
        return;
      }
      nextIndex += step;
    }
  };
}

function initCarousel(root) {
  if (!(root instanceof HTMLElement)) {
    throw new TypeError("initCarousel necesita un elemento.");
  }
  if (views.has(root)) return views.get(root);

  const scroller = root.querySelector(SCROLLER) || root;
  let frame = 0;
  let observer = null;

  /* Sincronía de puntos: solo si hay un punto por elemento. Si el autor pinta
     menos, la correspondencia sería inventada. */
  const items = [...scroller.querySelectorAll(ITEMS)].filter(
    (item) => item.closest(SELECTOR) === root,
  );
  const dots = [...root.querySelectorAll(DOTS)].filter(
    (dot) => dot.closest(SELECTOR) === root,
  );
  const syncDots = dots.length > 0 && dots.length === items.length;
  const originalCurrent = dots.map((dot) => dot.getAttribute("aria-current"));
  /* -1 fuerza a escribir todos los puntos en el primer callback: si el
     marcado trae dos `aria-current`, el duplicado también se limpia. */
  let active = -1;

  function setActive(index) {
    if (index === active) return;
    active = index;
    dots.forEach((dot, position) => {
      if (position === index) dot.setAttribute("aria-current", "true");
      else dot.removeAttribute("aria-current");
    });
  }

  function syncDotsWithScroll() {
    /* Gana el elemento con más superficie visible, no el de mayor fracción:
       en multi-browse una tarjeta pequeña entera puede ocupar menos píxeles
       que una grande asomando. Sirve igual para las variantes alineadas al
       inicio y al centro, y en RTL: no depende de `scrollLeft` ni de los
       offsets. */
    const areas = new Map();
    const thresholds = Array.from({ length: 21 }, (_, step) => step / 20);
    observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const rect = entry.intersectionRect;
          areas.set(entry.target, rect.width * rect.height);
        }
        let best = -1;
        let bestArea = 0;
        items.forEach((item, index) => {
          const area = areas.get(item) ?? 0;
          if (area > bestArea) {
            bestArea = area;
            best = index;
          }
        });
        if (best !== -1) setActive(best);
      },
      { root: scroller, threshold: thresholds },
    );
    items.forEach((item) => observer.observe(item));
  }

  const onFocusIn = (event) => {
    const item =
      event.target instanceof Element
        ? event.target.closest(`${ITEMS}, ${LINKS}`)
        : null;
    /* Un carrusel anidado no debe mover el exterior. */
    if (!item || !scroller.contains(item) || item.closest(SELECTOR) !== root) {
      return;
    }

    /* En el siguiente frame: el foco ya está aplicado y el navegador ha hecho
       su propio ajuste (o no). En full-screen vertical el eje útil es block. */
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => {
      if (!item.isConnected) return;
      const vertical = isVerticalScroller(scroller);
      item.scrollIntoView(
        vertical
          ? { block: "center", inline: "nearest", behavior: "instant" }
          : { inline: "center", block: "nearest", behavior: "instant" },
      );
    });
  };

  const onKeyDown = createKeyboardHandler({ root, scroller, items });
  const positionEntries = addPositionDescriptions(root, items);
  const detachDotClicks =
    dots.length > 0 ? attachDotClicks({ root, scroller, dots }) : () => {};

  scroller.addEventListener("focusin", onFocusIn);
  scroller.addEventListener("keydown", onKeyDown);
  if (syncDots) syncDotsWithScroll();

  const api = {
    destroy() {
      cancelAnimationFrame(frame);
      observer?.disconnect();
      scroller.removeEventListener("focusin", onFocusIn);
      scroller.removeEventListener("keydown", onKeyDown);
      detachDotClicks();
      removePositionDescriptions(positionEntries);
      /* Restaura los `aria-current` que hubiera en el marcado. */
      dots.forEach((dot, index) => {
        const original = originalCurrent[index];
        if (original === null) dot.removeAttribute("aria-current");
        else dot.setAttribute("aria-current", original);
      });
      views.delete(root);
    },
  };

  views.set(root, api);
  return api;
}

function initCarousels(scope = document) {
  const roots = [];
  if (
    typeof Element !== "undefined" &&
    scope instanceof Element &&
    scope.matches(SELECTOR)
  ) {
    roots.push(scope);
  }
  roots.push(...scope.querySelectorAll(SELECTOR));
  return roots.map((el) => initCarousel(el));
}

if (typeof document !== "undefined" && !globalThis.__M3_MANUAL_INIT__) {
  const boot = () => {
    if (document.querySelector(SELECTOR)) initCarousels();
  };
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot, { once: true });
  } else {
    boot();
  }
}

export { initCarousel, initCarousels };
