/**
 * Pane resize — asa accesible para redimensionar un pane fijo mediante
 * `[data-m3-pane-resizer]`. Emite `pane-resize` con `{ width, min, max, pane }`.
 */

export interface PaneResizeEventDetail {
  /** Ancho resultante en px. */
  width: number;
  min: number;
  max: number;
  pane: HTMLElement;
}

export interface PaneResizeOptions {
  /** Pane objetivo; por defecto se resuelve con `aria-controls`. */
  pane?: HTMLElement;
  /** Límite mínimo en px (por defecto `aria-valuemin` o 240). */
  min?: number;
  /** Límite máximo en px (por defecto `aria-valuemax` o 480). */
  max?: number;
  /** Paso de flechas en px (por defecto 16). */
  step?: number;
  /** Callback tras cada cambio de ancho. */
  onChange?: (detail: PaneResizeEventDetail) => void;
}

export interface PaneResizeController {
  /** Retira los listeners y restaura el ancho y atributos iniciales. */
  destroy(): void;
}

/** Conecta un asa; throws si el handle o el pane no son válidos. */
export function initPaneResize(
  handle: HTMLElement,
  options?: PaneResizeOptions,
): PaneResizeController;

/** Inicializa los `[data-m3-pane-resizer]` del ámbito (el documento por defecto). */
export function initAllPaneResizes(scope?: ParentNode): PaneResizeController[];
