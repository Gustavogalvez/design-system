/**
 * Carousel — centra la tarjeta que recibe el foco en `.m3-carousel`.
 * Sin eventos ni opciones.
 */

export interface CarouselController {
  /** Retira el listener de `focusin`. */
  destroy(): void;
}

/** Conecta un `.m3-carousel`; throws si no es un `HTMLElement`. */
export function initCarousel(root: HTMLElement): CarouselController;

/** Inicializa los `.m3-carousel` del ámbito (el documento por defecto). */
export function initCarousels(scope?: ParentNode): CarouselController[];
