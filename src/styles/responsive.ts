import {
  useMemo,
} from 'react';

import {
  Dimensions,
  PixelRatio,
  useWindowDimensions,
} from 'react-native';

/**
 * Mobile / tablet responsive helpers.
 *
 * Phone baseline: 390 x 844 pt (typical modern phone viewport).
 * Tablet baseline: shortest side >= 600 dp (Android sw600dp / iPad).
 * React Native layout units are dp/pt, not physical pixels.
 */
export const DESIGN_WIDTH = 390;
export const DESIGN_HEIGHT = 844;

export const TABLET_MIN_SHORT_SIDE = 600;

export type ResponsiveLayout = {
  width: number;
  height: number;
  isTablet: boolean;
  isLandscape: boolean;
  isCompactPhone: boolean;
  isTallPhone: boolean;

  widthScale: number;
  heightScale: number;
  fontScale: number;

  contentMaxWidth: number;
  contentPadding: number;
  gridColumns: number;
  gridGap: number;

  screenHorizontal: number;
  screenTop: number;
  screenBottom: number;
  topBarHeight: number;
  buttonHeight: number;
  compactButtonHeight: number;
  tabBarHeight: number;
  sectionGap: number;
};

function clamp(
  value: number,
  min: number,
  max: number,
): number {
  return Math.min(max, Math.max(min, value));
}

export function getResponsiveLayout(
  width: number,
  height: number,
): ResponsiveLayout {
  const shortSide = Math.min(width, height);
  const longSide = Math.max(width, height);
  const isTablet = shortSide >= TABLET_MIN_SHORT_SIDE;
  const isLandscape = width > height;
  const isCompactPhone =
    !isTablet && (width <= 360 || height <= 740);
  const isTallPhone = !isTablet && height >= 820;

  const widthScale = isTablet
    ? 1.08
    : clamp(width / DESIGN_WIDTH, 0.88, 1.08);

  const heightScale = isTablet
    ? 1.08
    : clamp(height / DESIGN_HEIGHT, 0.88, 1.08);

  const fontScale = isTablet
    ? 1.06
    : widthScale;

  const round = (value: number) =>
    Math.round(PixelRatio.roundToNearestPixel(value));

  let contentMaxWidth = 430;

  if (isTablet) {
    contentMaxWidth = isLandscape
      ? Math.min(width - 96, 960)
      : Math.min(width - 64, 720);
  }

  const contentMaxWidthSafe = Math.max(
    320,
    round(contentMaxWidth),
  );

  const contentPadding = isTablet
    ? isLandscape
      ? 40
      : 32
    : round(22 * widthScale);

  const gridColumns = isTablet
    ? isLandscape
      ? 4
      : 3
    : width >= 640
      ? 3
      : 2;

  const gridGap = isTablet ? 18 : round(12 * widthScale);

  return {
    width,
    height,
    isTablet,
    isLandscape,
    isCompactPhone,
    isTallPhone,
    widthScale,
    heightScale,
    fontScale,
    contentMaxWidth: contentMaxWidthSafe,
    contentPadding,
    gridColumns,
    gridGap,
    screenHorizontal: contentPadding,
    screenTop: round(12 * heightScale),
    screenBottom: round(20 * heightScale),
    topBarHeight: round(44 * heightScale),
    buttonHeight: round(50 * heightScale),
    compactButtonHeight: round(44 * heightScale),
    tabBarHeight: round(74 * heightScale),
    sectionGap: isTablet
      ? 20
      : round(16 * heightScale),
  };
}

export function useResponsiveLayout(): ResponsiveLayout {
  const { width, height } = useWindowDimensions();

  return useMemo(
    () => getResponsiveLayout(width, height),
    [width, height],
  );
}

/**
 * Current window metrics. Kept for backwards compatibility; prefer
 * useResponsiveLayout() for anything that must react to rotation or
 * split-screen resizing.
 */
export const SCREEN_WIDTH = Dimensions.get('window').width;
export const SCREEN_HEIGHT = Dimensions.get('window').height;

export const widthScale = clamp(
  SCREEN_WIDTH / DESIGN_WIDTH,
  0.88,
  1.08,
);

export const heightScale = clamp(
  SCREEN_HEIGHT / DESIGN_HEIGHT,
  0.88,
  1.08,
);

function currentScale() {
  const { width, height } = Dimensions.get('window');
  return {
    widthScale: clamp(width / DESIGN_WIDTH, 0.88, 1.08),
    heightScale: clamp(height / DESIGN_HEIGHT, 0.88, 1.08),
  };
}

export function s(value: number): number {
  return Math.round(
    PixelRatio.roundToNearestPixel(
      value * currentScale().widthScale,
    ),
  );
}

export function vs(value: number): number {
  return Math.round(
    PixelRatio.roundToNearestPixel(
      value * currentScale().heightScale,
    ),
  );
}

/**
 * Moderate scaling is better for spacing, radius and controls.
 */
export function ms(value: number, factor = 0.45): number {
  const { widthScale: scale } = currentScale();
  const scaled = value * scale;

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
  const { widthScale: scale } = currentScale();
  const scaled = value * (0.92 + (scale - 0.88) * 0.35);

  return Math.round(
    PixelRatio.roundToNearestPixel(
      Math.min(value * 1.05, Math.max(value * 0.92, scaled)),
    ),
  );
}

export function wp(percent: number): number {
  return (Dimensions.get('window').width * percent) / 100;
}

export function hp(percent: number): number {
  return (Dimensions.get('window').height * percent) / 100;
}

export {
  clamp,
};

export const isCompactPhone =
  SCREEN_WIDTH <= 360 || SCREEN_HEIGHT <= 740;

export const isTallPhone = SCREEN_HEIGHT >= 820;
