/**
 * FAB menu — menú del botón flotante de Material 3 Expressive.
 *
 * Emite `fab-menu:open`, `fab-menu:close` y `fab-menu:select` en el root
 * (burbujean).
 *
 * Atributos leídos del DOM:
 *   `data-fab-menu-return-focus="false"`,
 *   `data-fab-menu-close-on-select="false"` y
 *   `data-fab-menu-initial-focus="trigger"` (o `"first-item"`).
 */

export interface FabMenuOptions {
  /** Devuelve el foco al disparador al cerrar. Por defecto `true`. */
  returnFocus?: boolean;
  /** Cierra al activar un ítem. Por defecto `true`. */
  closeOnSelect?: boolean;
  /**
   * Foco inicial al abrir: `"first-item"` (por defecto, pattern web de menu
   * button) o `"trigger"` (el botón de cierre, patrón de la guía M3).
   */
  initialFocus?: "first-item" | "trigger";
}

export interface FabMenuCloseOptions {
  restoreFocus?: boolean;
}

/** `event.detail` de `fab-menu:open` y `fab-menu:close`. */
export interface FabMenuEventDetail {
  menu: FabMenu;
}

/** `event.detail` de `fab-menu:select`. */
export interface FabMenuSelectDetail extends FabMenuEventDetail {
  item: Element;
  /** `data-value` del ítem o su texto normalizado. */
  value: string;
}

export class FabMenu {
  /**
   * @param root Contenedor con `data-fab-menu`, disparador y lista.
   * Reinstanciar el mismo root devuelve la instancia existente.
   */
  constructor(root: HTMLElement, options?: FabMenuOptions);

  readonly root: HTMLElement;
  readonly trigger: HTMLElement;
  readonly list: HTMLElement;
  readonly id: string;
  options: Required<FabMenuOptions>;
  isOpen: boolean;

  open(opener?: HTMLElement | null): this;
  close(options?: FabMenuCloseOptions): this;
  toggle(opener?: HTMLElement | null): this;
  destroy(): void;
}

/** Inicializa (o devuelve) un FAB menu; `null` si no hay root. */
export function initFabMenu(
  root: HTMLElement | null | undefined,
  options?: FabMenuOptions,
): FabMenu | null;

/** Inicializa los `[data-fab-menu]` del ámbito (el documento por defecto). */
export function initFabMenus(scope?: ParentNode): FabMenu[];
