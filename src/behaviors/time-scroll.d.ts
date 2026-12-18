/** Columnas de hora/minuto de `.m3-time-picker--scroll` (campo 100×148). */
export interface TimeScrollController {
  readonly hour: number;
  readonly minute: number;
  setTime(
    hours: number,
    minutes: number,
    config?: { smooth?: boolean },
  ): void;
  refresh(): void;
  destroy(): void;
}

export function scrollIndex(value: number, min: number): number;

export function scrollValue(index: number, min: number): number;

/** Conecta las columnas; respeta `aria-disabled`/`data-disabled` en campos. */
export function initTimeScroll(
  root: Element,
  options?: {
    hours?: number;
    minutes?: number;
    labels?: { hour?: string; minute?: string };
    onChange?: (detail: { hour: number; minute: number }) => void;
  },
): TimeScrollController;
