/**
 * Bottom sheet — hoja modal de Material 3 Expressive.
 *
 * Emite `bottom-sheet:open`, `bottom-sheet:close` y `bottom-sheet:expand` en
 * el root (burbujean). Mientras está abierta mantiene los hermanos del fondo
 * `inert`, bloquea el scroll y atrapa el foco; cerrada deja la capa `inert`
 * y `aria-hidden="true"`. El arrastre del handle alterna alturas y, desde la
 * replegada, un gesto hacia abajo cierra la hoja.
 *
 * Atributos leídos del DOM:
 *   `data-bottom-sheet-lock-scroll="false"`, `data-bottom-sheet-return-focus="false"`
 *   y `data-bottom-sheet-initial-focus="<selector>"`.
 */

export interface BottomSheetOptions {
  /** Selector del elemento que recibe el foco al abrir. Por defecto, el primero enfocable. */
  initialFocus?: string | null;
  /** Devuelve el foco al disparador al cerrar. Por defecto `true`. */
  returnFocus?: boolean;
  /** Bloquea el scroll de la página. Por defecto `true`. */
  lockScroll?: boolean;
  /** Cerrar con el scrim devuelve el foco al disparador. Por defecto `true`. */
  returnFocusOnScrim?: boolean;
}

export interface BottomSheetCloseOptions {
  /** Devuelve el foco al elemento que abrió la hoja. */
  restoreFocus?: boolean;
}

/** `event.detail` de `bottom-sheet:open` y `bottom-sheet:close`. */
export interface BottomSheetEventDetail {
  sheet: BottomSheet;
}

/** `event.detail` de `bottom-sheet:expand`. */
export interface BottomSheetExpandDetail extends BottomSheetEventDetail {
  expanded: boolean;
}

export class BottomSheet {
  /**
   * @param root Capa con `data-bottom-sheet` y un `[role="dialog"]` dentro.
   * Reinstanciar el mismo root devuelve la instancia existente.
   */
  constructor(root: HTMLElement, options?: BottomSheetOptions);

  readonly root: HTMLElement;
  readonly dialog: Element;
  readonly scrim: Element | null;
  /** Solo un `<button>` actúa como handle de altura. */
  readonly handle: HTMLButtonElement | null;
  readonly id: string;
  options: Required<BottomSheetOptions>;
  isOpen: boolean;
  /** Alterna entre la altura replegada y la expandida. */
  readonly isExpanded: boolean;

  /** Abre la hoja; solo una puede estar abierta a la vez. */
  open(opener?: HTMLElement | null): this;
  close(options?: BottomSheetCloseOptions): this;
  toggle(opener?: HTMLElement | null): this;
  /** Cambia de altura si hay handle; `force` fija el estado. */
  toggleExpanded(force?: boolean): this;
  destroy(): void;
}

/** Inicializa (o devuelve) una hoja; `null` si no hay root. */
export function initBottomSheet(
  root: HTMLElement | null | undefined,
  options?: BottomSheetOptions,
): BottomSheet | null;

/** Inicializa las `[data-bottom-sheet]` del ámbito (el documento por defecto). */
export function initBottomSheets(scope?: ParentNode): BottomSheet[];
