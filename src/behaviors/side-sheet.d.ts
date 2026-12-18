/**
 * Side sheet — hoja lateral modal de Material 3 Expressive.
 *
 * Emite `side-sheet:open` y `side-sheet:close` en el root (burbujean). Mientras
 * está abierta inertiza los hermanos del fondo, bloquea el scroll y atrapa el
 * foco; al cerrar restaura el fondo antes de devolver el foco al disparador.
 *
 * Atributos leídos del DOM:
 *   `data-side-sheet-lock-scroll="false"` y
 *   `data-side-sheet-initial-focus="<selector>"`.
 */

export interface SideSheetOptions {
  /** Selector del primer elemento enfocado. Por defecto, el primero enfocable. */
  initialFocus?: string | null;
  /** Devuelve el foco al disparador al cerrar. Por defecto `true`. */
  returnFocus?: boolean;
  /** Bloquea el scroll de la página. Por defecto `true`. */
  lockScroll?: boolean;
}

export interface SideSheetCloseOptions {
  restoreFocus?: boolean;
}

/** `event.detail` de `side-sheet:open` y `side-sheet:close`. */
export interface SideSheetEventDetail {
  sheet: SideSheet;
}

export class SideSheet {
  /**
   * @param root Contenedor con `data-side-sheet` y un `[role="dialog"]`.
   * Reinstanciar el mismo root devuelve la instancia existente.
   */
  constructor(root: HTMLElement, options?: SideSheetOptions);

  readonly root: HTMLElement;
  readonly dialog: Element;
  readonly scrim: Element | null;
  readonly id: string;
  options: Required<SideSheetOptions>;
  isOpen: boolean;

  open(opener?: HTMLElement | null): this;
  close(options?: SideSheetCloseOptions): this;
  toggle(opener?: HTMLElement | null): this;
  destroy(): void;
}

/** Inicializa (o devuelve) una hoja; `null` si no hay root. */
export function initSideSheet(
  root: HTMLElement | null | undefined,
  options?: SideSheetOptions,
): SideSheet | null;

/** Inicializa las `[data-side-sheet]` del ámbito (el documento por defecto). */
export function initSideSheets(scope?: ParentNode): SideSheet[];
