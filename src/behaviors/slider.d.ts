/**
 * Slider — behavior opt-in para `.m3-slider`.
 * Sincroniza variables CSS, `<output>`, indicador y aria-valuetext; evita el
 * cruce de asas del rango (o permite tocarse con `step="any"`), permite
 * pulsar/arrastrar su pista marcando el asa con
 * `.m3-slider__input--dragging`, y añade Space + flechas como salto mayor
 * (emite `input` y `change`). El CSS funciona sin importar este módulo.
 */

export interface SliderController {
  readonly root: Element;
  /** Retira listeners y captura de puntero; deja el último estado pintado. */
  destroy(): void;
}

export interface SliderStepInput {
  min?: string | number;
  max?: string | number;
  step?: string | number;
}

export interface SliderInputLike extends SliderStepInput {
  value: string | number;
  dataset?: {
    signed?: string;
    unit?: string;
  };
}

export interface RangeState {
  start: number;
  end: number;
}

export interface RangeClampInput {
  start: number;
  end: number;
  min?: number;
  max?: number;
  step?: number | "any";
  changed?: "start" | "end";
}

export interface TrackPointOptions {
  min?: number;
  max?: number;
  step?: number | "any";
  rtl?: boolean;
  handleSize?: number;
}

export interface RectLike {
  left: number;
  width: number;
}

/** Conecta un `.m3-slider`; lanza si no tiene inputs. Idempotente. */
export function initSlider(root: HTMLElement | Element): SliderController;

/** Inicializa todos los `.m3-slider` del ámbito (el documento por defecto). */
export function initAllSliders(
  scope?: Document | Element,
): SliderController[];

/** Porcentaje 0–100 del valor del range respecto de min/max. */
export function percentOf(input: SliderInputLike): number;

/** Texto del indicador: valor con signo opcional, sin unidad. */
export function displayValue(input: SliderInputLike): string;

/** Texto hablado: valor con signo y unidad opcionales. */
export function spokenValue(input: SliderInputLike): string;

/** Resuelve el paso: `{ continuous: true, step: 0 }` si `step="any"`. */
export function stepSpec(input: SliderStepInput): {
  continuous: boolean;
  step: number;
};

/** Acota un rango manteniendo un step entre asas y recorta el asa movida. */
export function clampRange(state: RangeClampInput): RangeState;

/** Salto de Space + flechas: 10 % del rango en múltiplos del step. */
export function bigStep(input: SliderStepInput): number;

/** Convierte un puntero sobre la pista del rango en valor ajustado al step. */
export function valueFromTrackPoint(
  clientX: number,
  trackRect: RectLike,
  options?: TrackPointOptions,
): number;
