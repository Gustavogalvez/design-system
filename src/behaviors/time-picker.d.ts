/**
 * Time picker M3 Expressive: esfera (dial), campos de texto (input) y scroll.
 * Emite `time-picker:change` en la raíz (burbujea).
 *
 * Atributos leídos del DOM:
 *   `data-value` (`"HH:MM"`), `data-view` (`"dial" | "input" | "scroll"`),
 *   `data-field` (`"hour" | "minute"`) y `data-label-*` en la raíz.
 *   El error opcional es `[data-m3-time-picker-error]`. Con
 *   `[data-m3-time-scroll]`, `"input"` solo se activa si existe un bloque
 *   `[data-m3-time-picker-view="input"]`; si no, se fuerza `"scroll"`.
 */

/** Hora y minuto ya normalizados. */
export interface TimeParts {
  hours: number;
  minutes: number;
}

/** Etiquetas accesibles configurables; por defecto, español. */
export interface TimePickerLabels {
  hour?: string;
  minute?: string;
  period?: string;
  dialHour?: string;
  dialMinute?: string;
  toggleText?: string;
  toggleDial?: string;
  toggleScroll?: string;
  /** Alias kebab-case aceptados por la opción en runtime. */
  "dial-hour"?: string;
  "dial-minute"?: string;
  "toggle-text"?: string;
  "toggle-dial"?: string;
  "toggle-scroll"?: string;
}

export interface TimePickerOptions {
  /** Hora inicial `"HH:MM"` o `{ hours, minutes }`; gana a `data-value`. */
  value?: string | TimeParts;
  /** Vista inicial; gana a `data-view` (con scroll exige bloque input). */
  view?: "dial" | "input" | "scroll";
  /** Campo activo inicial; gana a `data-field`. */
  field?: "hour" | "minute";
  /** Al elegir la hora salta a los minutos. Por defecto `true`. */
  autoAdvance?: boolean;
  /** Sobrescribe las etiquetas accesibles; `data-label-*` actúa por raíz. */
  labels?: Partial<TimePickerLabels>;
  /** Callback además del evento. */
  onChange?: (detail: TimePickerChangeDetail) => void;
}

/** `event.detail` de `time-picker:change`. */
export interface TimePickerChangeDetail {
  /** 0–23. */
  hours: number;
  /** 0–59. */
  minutes: number;
  period: "AM" | "PM";
  /** Hora en 24 h, `"HH:MM"`. */
  value: string;
  /** Origen: `"dial"`, `"input"`, `"period"`, `"scroll"` o `"api"`. */
  source: string;
  /** Elemento raíz del picker. */
  picker: Element;
}

export interface TimePickerController {
  readonly root: Element;
  /** Hora en 24 h, `"HH:MM"`. */
  readonly value: string;
  readonly hours: number;
  readonly minutes: number;
  readonly period: "AM" | "PM";
  readonly view: "dial" | "input" | "scroll";
  readonly field: "hour" | "minute";
  /** Devuelve `false` si la hora no se entiende. */
  setValue(
    value: string | TimeParts,
    options?: { source?: string; emit?: boolean },
  ): boolean;
  /**
   * Cambia de vista; `focus` mueve el foco al campo, número o lista activa.
   * Con scroll y sin bloque input, `"input"` y `"dial"` fuerzan `"scroll"`.
   */
  setView(view: "dial" | "input" | "scroll", options?: { focus?: boolean }): void;
  destroy(): boolean;
}

/**
 * Acepta `"9:05"`, `"09:05"`, `"9:05 PM"`, `"21:05"` y `{ hours, minutes }`.
 * Devuelve horas 0–23 o `null` si no se entiende.
 */
export function parseTime(
  input: string | TimeParts | null | undefined,
): TimeParts | null;

/** Conecta un `[data-m3-time-picker]`; idempotente. */
export function initTimePicker(
  root: Element,
  options?: TimePickerOptions,
): TimePickerController;

/** Inicializa los `[data-m3-time-picker]` del ámbito. */
export function initAllTimePickers(
  scope?: Document | ShadowRoot | Element,
  options?: TimePickerOptions,
): TimePickerController[];
