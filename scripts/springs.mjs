/**
 * Curvas spring para CSS.
 *
 * Compose describe el movimiento con damping/stiffness; CSS no tiene física,
 * así que se muestrea la solución del oscilador y se publica como `linear()`.
 * La duración es el tiempo de asentamiento (|1 − x| < 0,1 %) redondeado a
 * 10 ms. Compose corta a 1 %; aquí se usa 0,1 % para que el `linear()` no
 * termine con un salto perceptible. Es una divergencia web documentada: las
 * duraciones quedan por encima de las de Compose.
 * El generador es determinista: los valores se pueden reproducir con
 * `node scripts/generate-springs.mjs`.
 */

const DEFINITIONS = {
  expressive: {
    "spatial-fast": [0.6, 800],
    "spatial-default": [0.8, 380],
    "spatial-slow": [0.8, 200],
    "effects-fast": [1, 3800],
    "effects-default": [1, 1600],
    "effects-slow": [1, 800],
  },
  standard: {
    "spatial-fast": [0.9, 1400],
    "spatial-default": [0.9, 700],
    "spatial-slow": [0.9, 300],
    "effects-fast": [1, 3800],
    "effects-default": [1, 1600],
    "effects-slow": [1, 800],
  },
};

const SAMPLE_COUNT = 32;
const EPSILON = 0.001;
const MAX_SETTLE_MS = 3000;

export const SPRINGS = Object.entries(DEFINITIONS).flatMap(
  ([scheme, definitions]) =>
    Object.entries(definitions).map(([name, [damping, stiffness]]) => ({
      scheme,
      name,
      damping,
      stiffness,
    })),
);

export function springValueAt(seconds, spring) {
  const { damping, stiffness } = spring;
  const omega = Math.sqrt(stiffness);

  if (Math.abs(damping - 1) < 1e-6) {
    return 1 - Math.exp(-omega * seconds) * (1 + omega * seconds);
  }

  if (damping < 1) {
    const damped = omega * Math.sqrt(1 - damping * damping);
    return (
      1 -
      Math.exp(-damping * omega * seconds) *
        (Math.cos(damped * seconds) +
          ((damping * omega) / damped) * Math.sin(damped * seconds))
    );
  }

  const root = omega * Math.sqrt(damping * damping - 1);
  const r1 = -omega * damping + root;
  const r2 = -omega * damping - root;
  return 1 - (r1 * Math.exp(r2 * seconds) - r2 * Math.exp(r1 * seconds)) / (r1 - r2);
}

export function settleTimeMs(spring, epsilon = EPSILON) {
  let last = 0;
  for (let ms = 0; ms <= MAX_SETTLE_MS; ms += 1) {
    if (Math.abs(1 - springValueAt(ms / 1000, spring)) >= epsilon) last = ms;
  }
  return last;
}

export function springDurationMs(spring) {
  return Math.ceil(settleTimeMs(spring) / 10) * 10;
}

export function springSamples(spring, count = SAMPLE_COUNT) {
  const duration = springDurationMs(spring);
  const values = [0];
  for (let index = 1; index < count; index += 1) {
    const seconds = ((index / count) * duration) / 1000;
    values.push(Number(springValueAt(seconds, spring).toFixed(4)));
  }
  values.push(1);
  return values;
}

export function springLinear(spring) {
  return `linear(${springSamples(spring).join(", ")})`;
}

export function springTokenName(spring) {
  return spring.scheme === "expressive"
    ? `--md-sys-motion-spring-${spring.name}`
    : `--md-sys-motion-spring-standard-${spring.name}`;
}

export function springCssLines() {
  return SPRINGS.map(
    (spring) =>
      `  ${springTokenName(spring)}: ${springDurationMs(spring)}ms ${springLinear(spring)};`,
  );
}
