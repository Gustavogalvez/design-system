/**
 * Carousel — mejora progresiva de foco, teclado, puntos y anuncio de posición.
 *
 * - Centra la tarjeta enfocada con `scrollIntoView` (horizontal o vertical en
 *   full-screen).
 * - Las flechas recorren los elementos anterior/siguiente (izquierda/derecha
 *   en horizontal, invertidas en RTL; arriba/abajo en full-screen vertical) y
 *   saltan elementos deshabilitados.
 * - Los puntos (`.m3-carousel__dots`) marcan con `aria-current="true"` el
 *   elemento con más superficie visible (solo si hay uno por elemento); al
 *   hacer clic desplazan el scroller sin saltar la página y actualizan el hash.
 * - Cada enlace recibe un `<span class="m3-carousel__position">` recortado con
 *   su posición («1 de N») enlazado por `aria-describedby`.
 *
 * El parallax vive en el CSS. Sin opciones; `destroy()` revierte todo.
 */

export interface CarouselController {
  /** Retira listeners y observer, quita las descripciones de posición y restaura `aria-current`. */
  destroy(): void;
}

/** Conecta un `.m3-carousel` (la clase es parte del contrato); throws si no es un `HTMLElement`. */
export function initCarousel(root: HTMLElement): CarouselController;

/** Inicializa los `.m3-carousel` del ámbito (el documento por defecto). */
export function initCarousels(scope?: ParentNode): CarouselController[];
