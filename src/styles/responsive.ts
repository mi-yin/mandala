import { Dimensions, PixelRatio } from 'react-native';

/**
 * Mobile responsive helpers.
 *
 * Baseline: 390 x 844 pt (typical modern phone viewport).
 * React Native layout units are dp/pt, not physical pixels.
 */
export const DESIGN_WIDTH = 390;
export const DESIGN_HEIGHT = 844;

const windowSize = Dimensions.get('window');

export const SCREEN_WIDTH = windowSize.width;
export const SCREEN_HEIGHT = windowSize.height;

const rawWidthScale = SCREEN_WIDTH / DESIGN_WIDTH;
const rawHeightScale = SCREEN_HEIGHT / DESIGN_HEIGHT;

/**
 * Keep phone UI from becoming too tiny on small phones or too huge on large phones.
 */
export const widthScale = Math.min(1.08, Math.max(0.88, rawWidthScale));
export const heightScale = Math.min(1.08, Math.max(0.88, rawHeightScale));

export function s(value: number): number {
  return Math.round(PixelRatio.roundToNearestPixel(value * widthScale));
}

export function vs(value: number): number {
  return Math.round(PixelRatio.roundToNearestPixel(value * heightScale));
}

/**
 * Moderate scaling is better for spacing, radius and controls.
 */
export function ms(value: number, factor = 0.45): number {
  const scaled = value * widthScale;
  return Math.round(
    PixelRatio.roundToNearestPixel(
      value + (scaled - value) * factor,
    ),
  );
}

/**
 * Font scaling is intentionally conservative.
 * We do not let a wider device turn headings into tablet-sized text.
 */
export function fs(value: number): number {
  const scaled = value * (0.92 + (widthScale - 0.88) * 0.35);

  return Math.round(
    PixelRatio.roundToNearestPixel(
      Math.min(value * 1.05, Math.max(value * 0.92, scaled)),
    ),
  );
}

export function wp(percent: number): number {
  return SCREEN_WIDTH * percent / 100;
}

export function hp(percent: number): number {
  return SCREEN_HEIGHT * percent / 100;
}

export function clamp(
  value: number,
  min: number,
  max: number,
): number {
  return Math.min(max, Math.max(min, value));
}

export const isCompactPhone =
  SCREEN_WIDTH <= 360 ||
  SCREEN_HEIGHT <= 740;

export const isTallPhone =
  SCREEN_HEIGHT >= 820;
