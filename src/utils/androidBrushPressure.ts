import {
  getBrushPreset,
  getBrushPressureRange,
} from '../data/brushCatalog';

export type BrushPressureMode =
  | 'stylus'
  | 'velocity'
  | 'none';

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

export function getDefaultVelocityPressure(
  brushType?: string | null,
) {
  const preset = getBrushPreset(brushType);

  if (!preset.usesPressure) {
    return 0.5;
  }

  const [min, max] =
    preset.velocityRange;
  const range = max - min;

  if (range <= 0) {
    return 0.5;
  }

  return clamp((1 - min) / range, 0, 1);
}

export function getWidthFactorFromPressure(
  pressure: number | undefined,
  mode: BrushPressureMode | undefined,
  brushType?: string | null,
) {
  if (
    typeof pressure !== 'number' ||
    !Number.isFinite(pressure) ||
    !mode ||
    mode === 'none'
  ) {
    return 1;
  }

  const [min, max] = getBrushPressureRange(
    brushType,
    mode,
  );

  if (min === max) {
    return min;
  }

  const normalized = clamp(pressure, 0, 1);

  return min + normalized * (max - min);
}
