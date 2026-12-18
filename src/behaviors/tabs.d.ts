/**
 * Tabs — comportamiento para `role="tablist"` de Material 3 Expressive.
 *
 * Emite `m3-tab-change` en el tablist (burbujea).
 */

export interface TabsOptions {
  /**
   * `manual` (por defecto) mueve el foco con las flechas y selecciona con
   * Enter/Espacio; `automatic` selecciona al enfocar.
   */
  readonly activation?: "manual" | "automatic";
  /**
   * Activa el gesto horizontal táctil/lápiz sobre los paneles para cambiar de
   * pestaña (sin bucle en los extremos). Por defecto `false`.
   */
  readonly swipe?: boolean;
}

export interface TabSelectOptions {
  /** Enfoca la pestaña seleccionada. */
  focus?: boolean;
  /** Emite `m3-tab-change`. Por defecto `true`. */
  emit?: boolean;
}

export interface TabsController {
  /** Tablist conectado. */
  readonly tablist: Element;
  /** Pestañas habilitadas, en orden de documento. */
  readonly tabs: Element[];
  /** Pestaña seleccionada o `null`. */
  readonly selected: Element | null;
  /** Selecciona por índice, `id` o elemento. */
  select(target: number | string | Element, options?: TabSelectOptions): void;
  /** Desconecta los listeners y libera el registro. */
  destroy(): boolean;
}

/** `event.detail` de `m3-tab-change`. */
export interface TabChangeDetail {
  tab: Element;
  panel: Element | null;
  previousTab: Element | null;
  previousPanel: Element | null;
}

/** Conecta un tablist (o un ancestro que lo contenga). */
export function initTabs(root: Element, options?: TabsOptions): TabsController;

/** Inicializa los `[data-m3-tabs]` del ámbito (el documento por defecto). */
export function initAllTabs(
  scope?: Document | ShadowRoot | Element,
  options?: TabsOptions,
): TabsController[];
