/**
 * Utilidades internas compartidas por los behaviors del design system.
 *
 * No forman parte de la API pública: los módulos las importan con ruta
 * relativa. Se declaran para que el paquete quede tipado de punta a punta.
 */

/** Selector de los elementos que pueden recibir foco por tabulación. */
export const FOCUSABLE_SELECTOR: string;

/** `true` si el navegador le da caja al elemento (aunque sea 0×0). */
export function isVisible(element: Element): boolean;

/** Candidatos a foco dentro de un contenedor, en orden de documento. */
export function focusable(root: ParentNode): HTMLElement[];

/** Bloquea el scroll del documento; lleva un contador por documento. */
export function lockScroll(doc?: Document): void;

/** Libera un bloqueo previo de `lockScroll`. */
export function unlockScroll(doc?: Document): void;

/** Retiene `inert` sobre un elemento del fondo con contador compartido. */
export function retainInert(element: Element | null | undefined): Element | null;

/** Libera una retención de `retainInert`; retira `inert` si era la última. */
export function releaseInert(element: Element | null | undefined): void;

/**
 * Retiene `inert` en los hermanos de cada nivel desde `root` hasta `body`,
 * excluyendo otras capas overlay, diálogos/popovers nativos y el snackbar.
 */
export function inertBackground(root: Element): Element[];

/** Libera todas las retenciones devueltas por `inertBackground`. */
export function releaseBackground(recorded: Element[]): void;

/** Registra una capa overlay abierta en la pila del documento. */
export function pushLayer(root: Element): void;

/** Retira una capa overlay de la pila del documento. */
export function popLayer(root: Element): void;

/** `true` si `root` es la capa superior y no hay otro top layer nativo encima. */
export function isTopLayer(root: Element): boolean;

/** Elemento activo atravesando shadow roots abiertos. */
export function activeElementDeep(doc?: Document): Element | null;

/** Estado de foco interno que comparten los paneles. */
export interface FocusFrameState {
  isOpen?: boolean;
  _destroyed?: boolean;
  _focusFrame?: { view: Window; id: number } | null;
}

export interface FocusWhenReadyOptions {
  /** Evita que el navegador desplace la página al enfocar. Por defecto `true`. */
  preventScroll?: boolean;
  /** Acerca el destino a la vista tras enfocarlo. Por defecto `false`. */
  scrollIntoView?: boolean;
}

/** Cancela el reintento de foco pendiente de una instancia. */
export function cancelFocusFrame(
  instance: Pick<FocusFrameState, "_focusFrame">,
): void;

/** Enfoca ya y reintenta en el siguiente frame si el navegador aún no aplica. */
export function focusWhenReady(
  instance: FocusFrameState,
  target: HTMLElement | null,
  options?: FocusWhenReadyOptions,
): void;

/** Mantiene el foco dentro de un panel modal al pulsar `Tab`. */
export function trapTab(
  container: HTMLElement,
  event: KeyboardEvent,
  options?: { scrollIntoView?: boolean },
): void;

/**
 * Sincroniza los disparadores externos de un panel.
 * @param attribute Atributo que guarda el id, sin corchetes.
 */
export function syncToggles(
  attribute: string,
  id: string,
  isOpen: boolean,
  doc?: Document,
): HTMLElement[];

/** Panel que puede cerrarse desde el registro compartido. */
export interface ClosableInstance {
  readonly isOpen: boolean;
  close(options?: { restoreFocus?: boolean }): unknown;
}

/** Cierra todos los paneles abiertos del registro menos el actual. */
export function closeOthers(
  registry: ReadonlyMap<unknown, ClosableInstance>,
  current: unknown,
  isOpen?: (other: ClosableInstance) => boolean,
): void;
