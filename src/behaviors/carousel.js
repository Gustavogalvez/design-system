/**
 * Carousel: lleva al centro la tarjeta que recibe el foco.
 *
 * Chrome no desplaza un contenedor con scroll-snap cuando el elemento enfocado
 * ya está «parcialmente visible»: al tabular, la tarjeta quedaba al 17–29 % y
 * el texto no se leía. El CSS no puede corregirlo (ni `scroll-margin-inline`),
 * así que este módulo lo resuelve con `scrollIntoView`.
 *
 * Uso:
 *   import { initCarousels } from "./src/behaviors/carousel.js";
 *   initCarousels();
 */

const SELECTOR = ".m3-carousel";
const SCROLLER = ".m3-carousel__scroller";

const views = new WeakMap();

function initCarousel(root) {
  if (!(root instanceof HTMLElement)) {
    throw new TypeError("initCarousel necesita un elemento.");
  }
  if (views.has(root)) return views.get(root);

  const scroller = root.querySelector(SCROLLER) || root;
  let frame = 0;

  const onFocusIn = (event) => {
    const item = event.target instanceof Element
      ? event.target.closest(".m3-carousel__item, .m3-carousel__link")
      : null;
    if (!item || !scroller.contains(item)) return;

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

  const api = {
    destroy() {
      cancelAnimationFrame(frame);
      scroller.removeEventListener("focusin", onFocusIn);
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
