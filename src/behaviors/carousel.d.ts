/**
 * Carousel — centra la tarjeta enfocada y sincroniza los puntos.
 *
 * Los puntos (`.m3-carousel__dots`) marcan con `aria-current="true"` el
 * elemento con más superficie visible. Solo se sincronizan si hay un punto por
 * elemento. Sin eventos ni opciones; el parallax vive en el CSS.
 */

export interface CarouselController {
  /** Retira el listener de `focusin`, el observer de puntos y restaura `aria-current`. */
  destroy(): void;
}

/** Conecta un `.m3-carousel` (la clase es parte del contrato); throws si no es un `HTMLElement`. */
export function initCarousel(root: HTMLElement): CarouselController;

/** Inicializa los `.m3-carousel` del ámbito (el documento por defecto). */
export function initCarousels(scope?: ParentNode): CarouselController[];
