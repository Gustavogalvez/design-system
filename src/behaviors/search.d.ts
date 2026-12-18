/**
 * Search — barra y vista de búsqueda de Material 3 Expressive.
 *
 * Eventos (burbujean):
 *   `search:open` / `search:close` en la vista.
 *   `search:submit` / `search:clear` en el formulario.
 *
 * Atributos leídos del DOM:
 *   `data-m3-search-modal="false"` en la vista, `data-m3-search-open="<id>"`
 *   en los disparadores, `data-m3-search-status` para una región de anuncio
 *   propia y `data-m3-search-announce="false"` para desactivar el anuncio.
 */

export interface SearchOptions {
  /** Fuerza el modo modal. Por defecto se deduce del `<dialog>`/`aria-modal`. */
  modal?: boolean;
  /** Anuncia cambios de resultados en una región `role="status"`. Por defecto `true`. */
  announce?: boolean;
  /** Mensaje propio para la región de resultados (`N` elementos visibles). */
  statusMessage?: (count: number) => string;
}

export interface SearchCloseOptions {
  /** Devuelve el foco al disparador. Por defecto `true`. */
  restoreFocus?: boolean;
}

export interface SearchController {
  /** Vista conectada. */
  readonly view: HTMLElement;
  readonly options: SearchOptions;
  readonly isOpen: boolean;
  /** Añade disparadores y formularios nuevos dentro de `scope`. */
  refresh(scope?: ParentNode): void;
  open(opener?: HTMLElement | null): SearchController;
  close(options?: SearchCloseOptions): SearchController;
  toggle(opener?: HTMLElement | null): SearchController;
  destroy(): void;
}

/** `event.detail` de `search:open` y `search:close`. */
export interface SearchToggleDetail {
  view: HTMLElement;
  trigger: HTMLElement | null;
}

/** `event.detail` de `search:submit`. */
export interface SearchSubmitDetail {
  value: string;
  query: string;
  form: HTMLFormElement;
  view: Element | null;
}

/** `event.detail` de `search:clear`. */
export interface SearchClearDetail {
  form: HTMLFormElement;
  value: "";
}

/** Mensaje por defecto de la región viva de resultados. */
export function searchStatusMessage(count: number): string;

/**
 * Conecta una vista de búsqueda (o su contenedor). Si el ámbito solo tiene
 * formularios, los cablea y devuelve `null`.
 */
export function initSearch(
  root: Element,
  options?: SearchOptions,
): SearchController | null;

/** Inicializa las vistas del ámbito y cablea las barras sueltas. */
export function initAllSearches(
  scope?: Document | ShadowRoot | Element,
): SearchController[];
