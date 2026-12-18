/**
 * Tooltip — colocación, volteo y `Esc` para `.m3-tooltip-anchor`.
 *
 * El comportamiento es opcional: sin él, el CSS sigue abriendo la burbuja.
 * No emite eventos personalizados; escribe `data-side` y las variables
 * `--m3-tooltip-shift-*` en la burbuja.
 *
 * Los anclajes con `data-m3-tooltip` se autoinicializan al cargar el módulo.
 * Si la burbuja lleva `.m3-tooltip--persistent`, el clic/toque alterna su
 * visibilidad, el hover no la abre y `data-m3-tooltip-open` en el anclaje la
 * muestra al inicializar. El ajuste al viewport avanza en saltos de 8 px.
 */

export interface TooltipController {
  /** Anclaje `.m3-tooltip-anchor`. */
  readonly anchor: HTMLElement;
  /** Primer hijo del anclaje que no es la burbuja. */
  readonly trigger: HTMLElement | null;
  /** Burbuja `.m3-tooltip`. */
  readonly tooltip: HTMLElement;
  /** `true` si la burbuja es un rich persistente (`.m3-tooltip--persistent`). */
  readonly persistent: boolean;
  /** Abre la burbuja de forma programática y la recoloca. */
  show(): void;
  /** Oculta la burbuja hasta que el puntero o el foco vuelvan a entrar. */
  hide(): void;
  /** Vuelve a medir y colocar; útil tras cambiar texto o layout. */
  reposition(): void;
  destroy(): void;
  readonly isVisible: boolean;
}

/** Conecta un anclaje (o la burbuja, o un descendiente); idempotente. */
export function initTooltip(root: Element): TooltipController;

/** Inicializa los `.m3-tooltip-anchor` del ámbito (el documento por defecto). */
export function initAllTooltips(
  scope?: Document | ShadowRoot | Element,
): TooltipController[];
