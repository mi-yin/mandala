export type BrushPressureMode =
  | 'stylus'
  | 'velocity'
  | 'none';

const STYLUS_MIN_FACTOR = 0.3;
const STYLUS_MAX_FACTOR = 1.6;

const VELOCITY_MIN_FACTOR = 0.55;
const VELOCITY_MAX_FACTOR = 1.25;

function clamp(
  value: number,
  min: number,
  max: number,
) {
  return Math.min(max, Math.max(min, value));
}

export function normalizePressure(
  pressure: number,
  fallback = 0.5,
) {
  if (!Number.isFinite(pressure)) {
    return fallback;
  }

  return clamp(pressure, 0, 1);
}

export function smoothPressure(
  previous: number | undefined,
  next: number,
  alpha = 0.35,
) {
  const normalizedNext = clamp(next, 0, 1);

  if (
    typeof previous !== 'number' ||
    !Number.isFinite(previous)
  ) {
    return normalizedNext;
  }

  return clamp(
    previous * (1 - alpha) +
      normalizedNext * alpha,
    0,
    1,
  );
}

/**
 * 手指没有真实压力，用移动速度近似：
 * 慢画变粗，快画变细。
 */
export function getVelocityFactor(
  speedDpPerMs: number,
) {
  const safeSpeed = Number.isFinite(speedDpPerMs)
    ? Math.max(0, speedDpPerMs)
    : 0;

  return clamp(
    VELOCITY_MAX_FACTOR -
      safeSpeed * 0.6,
    VELOCITY_MIN_FACTOR,
    VELOCITY_MAX_FACTOR,
  );
}

export function velocityFactorToPressure(
  factor: number,
) {
  return clamp(
    (factor - VELOCITY_MIN_FACTOR) /
      (VELOCITY_MAX_FACTOR -
        VELOCITY_MIN_FACTOR),
    0,
    1,
  );
}

export function getVelocityPressure(
  speedDpPerMs: number,
) {
  return velocityFactorToPressure(
    getVelocityFactor(speedDpPerMs),
  );
}

export const VELOCITY_DEFAULT_PRESSURE =
  velocityFactorToPressure(1);

export function getWidthFactorFromPressure(
  pressure: number | undefined,
  mode: BrushPressureMode | undefined,
) {
  if (
    typeof pressure !== 'number' ||
    !Number.isFinite(pressure) ||
    !mode ||
    mode === 'none'
  ) {
    return 1;
  }

  const normalized = clamp(pressure, 0, 1);

  if (mode === 'velocity') {
    return (
      VELOCITY_MIN_FACTOR +
      normalized *
        (VELOCITY_MAX_FACTOR -
          VELOCITY_MIN_FACTOR)
    );
  }

  return (
    STYLUS_MIN_FACTOR +
    normalized *
      (STYLUS_MAX_FACTOR -
        STYLUS_MIN_FACTOR)
  );
}
