/**
 * Toolbar — navegación por flechas con un solo tab-stop en `role="toolbar"`.
 * Sin eventos personalizados.
 */

export interface ToolbarOptions {
  /** Fuerza RTL; por defecto lo deduce de `direction`. */
  rtl?: boolean | null;
}

export interface ToolbarController {
  /** Retira los listeners y el roving tabindex. */
  destroy(): void;
}

/** Conecta una toolbar; throws si no es un `HTMLElement`. */
export function initToolbar(
  toolbar: HTMLElement,
  options?: ToolbarOptions,
): ToolbarController;

/** Inicializa las `[role="toolbar"]` del ámbito (el documento por defecto). */
export function initToolbars(scope?: ParentNode): ToolbarController[];
