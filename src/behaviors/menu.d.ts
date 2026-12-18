/**
 * Menu — menú (popover) de Material 3 Expressive.
 *
 * Emite `m3-menu-select` en el menú (burbujea).
 *
 * Atributos leídos del DOM:
 *   `data-m3-menu-select="single" | "multiple"` en el menú y `data-value` en
 *   los ítems.
 */

export interface MenuOpenOptions {
  /** Enfoca el primer ítem (o el último con `focusLast`). Por defecto `true`. */
  focus?: boolean;
  focusLast?: boolean;
}

export interface MenuCloseOptions {
  /** Devuelve el foco al disparador. Por defecto `true`. */
  returnFocus?: boolean;
}

export interface MenuController {
  /** Disparador conectado. */
  readonly trigger: Element;
  /** Menú conectado. */
  readonly menu: Element;
  /** Controlador del menú padre si el disparador vive dentro de otro menú. */
  readonly parent: MenuController | null;
  readonly isOpen: boolean;
  open(options?: MenuOpenOptions): void;
  close(options?: MenuCloseOptions): void;
  toggle(): void;
  /** Desconecta listeners y limpia estilos; `true` si se destruyó. */
  destroy(): boolean;
}

/** `event.detail` de `m3-menu-select`. */
export interface MenuSelectDetail {
  item: Element;
  value: string;
  /** Estado tras la activación; `undefined` si el ítem no usa `aria-checked`. */
  checked: boolean | undefined;
}

/** Elige el lado vertical con más hueco y la medida disponible en ese lado. */
export function menuVerticalPlacement(
  roomAbove: number,
  roomBelow: number,
): { side: "above" | "below"; room: number };

/** Conecta un menú a partir del disparador o de un ancestro. */
export function initMenu(root: Element): MenuController;

/** Inicializa los `[data-m3-menu-trigger]` del ámbito. */
export function initAllMenus(
  scope?: Document | ShadowRoot | Element,
): MenuController[];
