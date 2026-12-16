/**
 * Pane resize — asa accesible para redimensionar un pane fijo o flexible
 * mediante `[data-m3-pane-resizer]`. Emite `pane-resize` con
 * `{ width, min, max, pane }`.
 */

export type PaneResizeSnapPoint = number | "half";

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
  /** Fuerza el modo flexible (`flex-basis`); por defecto se detecta por `.m3-pane--flexible`. */
  flexible?: boolean;
  /** Límite mínimo en px (por defecto `aria-valuemin` o 240). `0` permite colapsar el pane. */
  min?: number;
  /** Límite máximo en px (por defecto `aria-valuemax` o 480). */
  max?: number;
  /** Paso de flechas en px (por defecto 16). */
  step?: number;
  /** Ajuste al soltar el arrastre: `true` usa 360, 412 y 50 % centrado (`"half"`), o una lista de puntos. */
  snap?: boolean | PaneResizeSnapPoint[];
  /** Persistencia opt-in en localStorage: `true` deriva la clave de los ids; un string es la clave literal. */
  persist?: boolean | string;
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
export function initAllPaneResizes(
  scope?: ParentNode,
  options?: PaneResizeOptions,
): PaneResizeController[];
