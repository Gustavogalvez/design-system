/**
 * Carousel: centra la tarjeta enfocada y sincroniza los puntos de posición.
 *
 * Chrome no desplaza un contenedor con scroll-snap cuando el elemento enfocado
 * ya está «parcialmente visible»: al tabular, la tarjeta quedaba al 17–29 % y
 * el texto no se leía. El CSS no puede corregirlo (ni `scroll-margin-inline`),
 * así que este módulo lo resuelve con `scrollIntoView`.
 *
 * Los puntos (`.m3-carousel__dots`) marcan con `aria-current="true"` el
 * elemento con más superficie visible dentro del scroller. El parallax vive en
 * el CSS con animaciones ligadas al scroll; este módulo no lo calcula.
 *
 * Uso:
 *   import { initCarousels } from "./src/behaviors/carousel.js";
 *   initCarousels();
 */

const SELECTOR = ".m3-carousel";
const SCROLLER = ".m3-carousel__scroller";
const ITEMS = ".m3-carousel__item";
const DOTS = ".m3-carousel__dot";

const views = new WeakMap();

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
    const item = event.target instanceof Element
      ? event.target.closest(".m3-carousel__item, .m3-carousel__link")
      : null;
    /* Un carrusel anidado no debe mover el exterior. */
    if (!item || !scroller.contains(item) || item.closest(SELECTOR) !== root) {
      return;
    }

    /* En el siguiente frame: el foco ya está aplicado y el navegador ha hecho
       su propio ajuste (o no). */
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => {
      if (!item.isConnected) return;
      item.scrollIntoView({
        inline: "center",
        block: "nearest",
        behavior: "instant",
      });
    });
  };

  scroller.addEventListener("focusin", onFocusIn);
  if (syncDots) syncDotsWithScroll();

  const api = {
    destroy() {
      cancelAnimationFrame(frame);
      observer?.disconnect();
      scroller.removeEventListener("focusin", onFocusIn);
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
  return [...scope.querySelectorAll(SELECTOR)].map((el) => initCarousel(el));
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
