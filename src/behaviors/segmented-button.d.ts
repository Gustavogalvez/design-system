/**
 * Segmented button — roving tabindex y flechas para `.m3-segmented-button`.
 * No alterna `aria-pressed`: el consumidor mantiene la selección.
 */

export interface SegmentedButtonController {
  root: HTMLElement;
  /** Retira los listeners y restaura los `tabindex` iniciales. */
  destroy(): void;
}

/**
 * Conecta un grupo `.m3-segmented-button`; lanza si no tiene segmentos.
 * La parada inicial de tabulación es el primer segmento habilitado.
 */
export function initSegmentedButton(root: HTMLElement): SegmentedButtonController;

/** Inicializa los `.m3-segmented-button` del ámbito (el documento por defecto). */
export function initAllSegmentedButtons(scope?: ParentNode): SegmentedButtonController[];
