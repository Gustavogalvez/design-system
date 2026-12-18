/**
 * Date picker — calendario de Material 3 Expressive (docked y modal).
 *
 * Emite en el root (burbujean): `date-picker:open`, `date-picker:close`,
 * `date-picker:confirm`, `date-picker:change` y `date-picker:month`.
 *
 * Atributos leídos del DOM:
 *   `data-date`, `data-year`, `data-month` (el mes va de 1 a 12),
 *   `data-date-picker-return-focus="false"`,
 *   `data-date-picker-lock-scroll="false"`,
 *   `data-date-picker-close-on-select="true"` y
 *   `data-date-picker-input-format="dmy" | "mdy" | "ymd"`.
 */

/** Orden de los campos de fecha en la entrada de texto. */
export type DateOrder = "dmy" | "mdy" | "ymd";

export interface DatePickerOptions {
  /** Devuelve el foco al disparador al cerrar. Por defecto `true`. */
  returnFocus?: boolean;
  /** Bloquea el scroll de la página en modal. Por defecto `true`. */
  lockScroll?: boolean;
  /** Cierra al elegir un día. Por defecto `false`. */
  closeOnSelect?: boolean;
  /** Selector del foco inicial dentro del diálogo. */
  initialFocus?: string | null;
}

export interface DatePickerCloseOptions {
  /** Devuelve el foco al disparador. */
  restoreFocus?: boolean;
  /** Descarta los cambios sin confirmar antes de cerrar. */
  revert?: boolean;
}

export interface DatePickerSelectOptions {
  /** Enfoca la celda de la fecha. */
  focus?: boolean;
  /** Emite `date-picker:change`. Por defecto `true`. */
  emit?: boolean;
  /** Origen del cambio (`"api"`, `"pointer"`, `"keyboard"`, …). */
  source?: string;
}

/** `event.detail` común de los eventos del calendario. */
export interface DatePickerEventDetail {
  picker: DatePicker;
  /** Fecha seleccionada (borrador) o `null`. */
  date: Date | null;
  /** Fecha en ISO `YYYY-MM-DD` o `null`. */
  iso: string | null;
}

/** `event.detail` de `date-picker:change`. */
export interface DatePickerChangeDetail extends DatePickerEventDetail {
  previousDate: Date | null;
  previousIso: string | null;
  source: string;
}

/** `event.detail` de `date-picker:month`. */
export interface DatePickerMonthDetail extends DatePickerEventDetail {
  year: number;
  /** Mes 1–12. */
  month: number;
}

export class DatePicker {
  /**
   * @param root Tarjeta `[data-date-picker]` con su `[data-date-picker-grid]`.
   * Reinstanciar el mismo root devuelve la instancia existente.
   */
  constructor(root: HTMLElement, options?: DatePickerOptions);

  readonly root: HTMLElement;
  readonly grid: Element;
  /** Contenedor `[data-date-picker-modal]`, o `null` en docked. */
  readonly modal: Element | null;
  readonly isModal: boolean;
  readonly scrim: Element | null;
  readonly id: string;
  options: Required<DatePickerOptions>;
  /** Locale tomado del `lang` más cercano. */
  readonly locale: string;
  /** Fecha seleccionada (borrador). */
  value: Date | null;
  /** Fecha confirmada con Aceptar. */
  committed: Date | null;
  viewYear: number;
  /** Mes visible, 0–11. */
  viewMonth: number;
  /** Vista activa del cuerpo: calendario, lista de meses o de años. */
  viewMode: "day" | "month" | "year";
  /** `true` cuando se está en la vista de entrada manual del modal. */
  inputMode: boolean;
  isOpen: boolean;
  readonly today: Date;
  readonly selectedDate: Date | null;
  readonly confirmedDate: Date | null;

  /** Abre la variante modal; en docked no hace nada. */
  open(opener?: HTMLElement | null): this;
  close(options?: DatePickerCloseOptions): this;
  toggle(opener?: HTMLElement | null): this;
  /** Fija la fecha visible como confirmada y emite `date-picker:confirm`. */
  confirm(): this;
  /** Descarta los cambios sin confirmar y vuelve a la última confirmada. */
  cancel(options?: { restoreFocus?: boolean }): this;
  /** Selecciona una fecha (no confirma). */
  select(date: Date | string, options?: DatePickerSelectOptions): this;
  destroy(): void;
}

/** Orden de día/mes/año que usa el locale (p. ej. `dmy` para `es`). */
export function dateOrderForLocale(locale?: string): DateOrder;

export interface DatePickerStrings {
  month: string;
  year: string;
  format: string;
  date: string;
  edit: string;
  calendar: string;
  invalid: string;
  noDate: string;
}

/** Textos del picker resueltos para el idioma del locale. */
export function datePickerStrings(locale?: string): DatePickerStrings;

/** Patrón visible de la entrada manual (`dd/mm/aaaa`, `mm/dd/yyyy`…). */
export function dateInputPattern(locale?: string, order?: DateOrder): string;

/** Milisegundos hasta la próxima medianoche local (para refrescar “hoy”). */
export function msUntilNextDay(now?: Date): number;

/** Formatea una fecha como texto numérico localizado. */
export function formatDateInput(
  date: Date,
  locale?: string,
  order?: DateOrder | null,
): string;

/**
 * Parsea una fecha escrita aceptando `/`, `-`, `.` y espacios. Devuelve `null`
 * si no es una fecha real o el formato no encaja.
 */
export function parseDateInput(
  text: string,
  locale?: string,
  order?: DateOrder | null,
): Date | null;

/** Primer día de la semana del locale como `Date.getDay()` (0 = domingo). */
export function weekStartForLocale(locale?: string): number;

/** Inicializa (o devuelve) el calendario de un root; `null` si no hay root. */
export function initDatePicker(
  root: HTMLElement | null | undefined,
  options?: DatePickerOptions,
): DatePicker | null;

/** Inicializa los `[data-date-picker]` del ámbito. */
export function initDatePickers(scope?: ParentNode): DatePicker[];
