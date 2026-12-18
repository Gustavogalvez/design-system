/**
 * Button group — selección, ancho animado y overflow.
 *
 * Atributos del DOM:
 *   `data-m3-button-group` en la raíz.
 *   `data-select="single" | "multiple"` para gestionar `aria-pressed`.
 *   `data-animate-width` para marcar el botón pulsado (`data-pressed`).
 *   `data-overflow="auto"` para mover los ítems que no caben a un menú;
 *     los ítems con `aria-pressed` se exponen como `menuitemcheckbox`.
 *   `data-auto-lines` para recalcular con ResizeObserver las clases de extremo
 *     de línea (`--line-start` / `--line-end`).
 *
 * Teclado: roving tabindex (una parada de Tab), flechas con espejado RTL,
 * Home y End. Espacio/Enter activan el botón nativo.
 *
 * Evento: `m3-button-group-change` en la raíz, burbujea.
 *   detail = { value, index, pressed }
 */

export interface ButtonGroupChangeDetail {
  value: string;
  index: number;
  pressed: boolean;
}

export interface ButtonGroupOptions {
  /** Activa el overflow si el markup lleva `data-overflow="auto"`. */
  overflow?: boolean;
}

export interface ButtonGroupController {
  readonly root: HTMLElement;
  destroy(): boolean;
}

export class ButtonGroup implements ButtonGroupController {
  constructor(root: HTMLElement, options?: ButtonGroupOptions);
  readonly root: HTMLElement;
  destroy(): boolean;
}

/**
 * Calcula cuántos ítems caben dejando espacio para el botón de overflow.
 */
export function computeOverflow(
  widths: number[],
  gap: number,
  available: number,
  overflowWidth: number,
): { visibleCount: number; overflow: boolean };

export interface LineExtent {
  lineStart: boolean;
  lineEnd: boolean;
}

/**
 * Agrupa posiciones verticales en filas y marca el primero y el último de
 * cada fila.
 */
export function computeLineExtents(
  positions: number[],
  tolerance?: number,
): LineExtent[];

/**
 * Devuelve el conjunto de índices presionados tras activar uno.
 */
export function pressedAfterClick(
  current: Set<number>,
  index: number,
  mode: "single" | "multiple",
): Set<number>;

export function initButtonGroup(
  root: HTMLElement,
  options?: ButtonGroupOptions,
): ButtonGroup;

export function initButtonGroups(scope?: Document | Element): ButtonGroup[];
