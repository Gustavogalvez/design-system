/**
 * Snackbar — comportamiento opcional (ESM, sin dependencias).
 *
 * Emite sin eventos propios: gestiona la cola, el temporizador (4–10 s; 5 s
 * por defecto sin acción y persistente con acción si no se pasa `timeout`),
 * pausa al pasar el puntero o enfocar, cierre con `Esc` cuando el foco está
 * dentro, `Alt+G` para enfocar la acción y limpieza en `destroy()`.
 *
 * Contrato de markup (ver docs/snackbar.md):
 *
 *   <div class="m3-snackbar-region" data-m3-snackbar>
 *     <div class="m3-snackbar" role="status" aria-live="polite" hidden>
 *       <p class="m3-snackbar__text">
 *         <span class="m3-snackbar__message"></span>
 *       </p>
 *       <button class="m3-snackbar__action" type="button" hidden>
 *         <span class="m3-snackbar__action-label"></span>
 *       </button>
 *       <button class="m3-snackbar__close" type="button" aria-label="Cerrar" hidden>…</button>
 *     </div>
 *   </div>
 */

export interface SnackbarOptions {
  /** Máximo de entradas en cola además de la visible; por defecto sin límite. */
  maxQueue?: number;
}

export interface SnackbarEntry {
  /** Texto obligatorio de la snackbar. */
  message: string;
  /**
   * Etiqueta visible de la acción. Si se aporta y existe
   * `.m3-snackbar__action`, el botón se muestra; sin `onAction`, pulsarlo solo
   * cierra la snackbar.
   */
  actionLabel?: string;
  /** Callback al pulsar la acción; recibe el evento de clic. */
  onAction?: (event: MouseEvent) => void;
  /** Milisegundos; `0` o negativo la deja persistente. Sin acción: 5000 ms. */
  timeout?: number;
  /** Añade la variante apilada (`--stacked`). */
  stacked?: boolean;
  /** Etiqueta accesible del botón de cierre. */
  closeLabel?: string;
  /** `false` oculta el botón de cierre; por defecto `true`. */
  closable?: boolean;
}

export interface Snackbar {
  readonly root: HTMLElement;
  readonly bar: Element;
  readonly isOpen: boolean;
  readonly isExiting: boolean;
  readonly maxQueue: number;

  /** Muestra una snackbar o la encola si ya hay una visible o saliendo. */
  show(entry: SnackbarEntry): this;
  /** Sustituye de inmediato la visible (o en salida) sin tocar la cola. */
  replace(entry: SnackbarEntry): this;
  /** Enfoca la acción visible; `false` si no hay barra o acción enfocable. */
  focus(): boolean;
  /** Cierra la visible y muestra la siguiente de la cola. */
  hide(): this;
  /** Vacía la cola sin tocar la visible. */
  clear(): this;
  destroy(): void;
}

/** Inicializa (o devuelve) la región de snackbar. */
export function initSnackbar(
  root: HTMLElement,
  options?: SnackbarOptions,
): Snackbar;

/** Inicializa las regiones `[data-m3-snackbar]` del ámbito. */
export function initAllSnackbars(scope?: ParentNode): Snackbar[];
