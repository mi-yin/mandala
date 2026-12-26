import type { SavedArtwork } from '../../storage/savedArtworkStore';
import type { GardenTab } from './gardenUtils';

/**
 * 秘密花园的布局与分页规则。
 * 本文件不依赖 React Native，便于回归测试与组件共用。
 */

export const SECRET_GARDEN_PAGE_ORDER: readonly GardenTab[] = [
  'secret',
  'time',
  'emotion',
  'color',
];

export const SECRET_GARDEN_DEFAULT_TAB: GardenTab = 'time';
export const SECRET_GARDEN_BED_CAPACITY = 6;
export const SECRET_GARDEN_DESIGN_WIDTH = 390;
export const SECRET_GARDEN_MIN_BED_HEIGHT = 520;
export const SECRET_GARDEN_MAX_SCENE_WIDTH = 640;
export const SECRET_GARDEN_UNIT_MIN = 0.82;
export const SECRET_GARDEN_UNIT_MAX = 1.28;
export const SECRET_GARDEN_FOCUS_DURATION_MS = 250;
export const SECRET_GARDEN_FOCUS_SCALE = 1.16;
export const SECRET_GARDEN_FOCUS_LIFT = 6;
export const SECRET_GARDEN_LATEST_ANCHOR = 0.5;
export const SECRET_GARDEN_VERTICAL_SLOP = 6;
export const SECRET_GARDEN_VERTICAL_DOMINANCE = 1.15;
export const SECRET_GARDEN_HIT_RADIUS_RATIO = 0.6;

export type GardenSlotSide = 'left' | 'right';

export type GardenSlotTemplate = {
  xRatio: number;
  yRatio: number;
  /** 390 宽设计稿下的花冠直径 */
  size: number;
  depth: number;
  side: GardenSlotSide;
};

/**
 * 每片花圃的 6 个固定槽位（按 390 × 560 设计稿归一化）。
 * 0 号位也是空花园的“第一朵花”种植位。
 */
export const SECRET_GARDEN_SLOTS: readonly GardenSlotTemplate[] = [
  { xRatio: 76 / 390, yRatio: 274 / 560, size: 108, depth: 3, side: 'left' },
  { xRatio: 328 / 390, yRatio: 185 / 560, size: 92, depth: 2, side: 'right' },
  { xRatio: 78 / 390, yRatio: 123 / 560, size: 82, depth: 1, side: 'left' },
  { xRatio: 326 / 390, yRatio: 56 / 560, size: 68, depth: 0, side: 'right' },
  { xRatio: 68 / 390, yRatio: 381 / 560, size: 78, depth: 3, side: 'left' },
  { xRatio: 322 / 390, yRatio: 314 / 560, size: 86, depth: 2, side: 'right' },
];

export type SecretGardenViewport = {
  viewportWidth: number;
  viewportHeight: number;
};

export type SecretGardenMetrics = {
  viewportWidth: number;
  viewportHeight: number;
  sceneWidth: number;
  sceneLeft: number;
  unit: number;
  bedHeight: number;
  contentHeight: number;
  maxScroll: number;
  bedCount: number;
  totalArtworks: number;
  frontierBedIndex: number;
  frontierIsEmpty: boolean;
};

export type GardenFlowerPlacement = {
  artwork: SavedArtwork;
  artworkIndex: number;
  bedIndex: number;
  slotIndex: number;
  /** 相对场景列左边缘 */
  centerX: number;
  /** 相对滚动内容层顶部 */
  centerY: number;
  /** 花冠直径（px） */
  size: number;
  zIndex: number;
};

export type SecretGardenSpot = {
  centerX: number;
  centerY: number;
  size: number;
  bedIndex: number;
  slotIndex: number;
};

export type SecretGardenPlan = {
  metrics: SecretGardenMetrics;
  orderedArtworks: SavedArtwork[];
  placements: GardenFlowerPlacement[];
  latestPlacement: GardenFlowerPlacement | null;
  emptySpot: SecretGardenSpot;
  nextOpenSpot: SecretGardenSpot | null;
};

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

function compareArtworksByCreation(a: SavedArtwork, b: SavedArtwork) {
  if (a.createdAt !== b.createdAt) {
    return a.createdAt - b.createdAt;
  }

  if (a.id < b.id) {
    return -1;
  }

  if (a.id > b.id) {
    return 1;
  }

  return 0;
}

export function sortArtworksForSecretGarden(
  artworks: readonly SavedArtwork[],
): SavedArtwork[] {
  return [...artworks].sort(compareArtworksByCreation);
}

export function getSecretGardenBedCount(artworkCount: number) {
  const safeCount = Math.max(0, Math.floor(artworkCount));

  // 始终保留一片“前沿花圃”；当前花圃放满（6 的倍数）时自动开放下一片。
  return Math.floor(safeCount / SECRET_GARDEN_BED_CAPACITY) + 1;
}

function buildSpot(
  bedIndex: number,
  slotIndex: number,
  metrics: Pick<
    SecretGardenMetrics,
    'sceneWidth' | 'unit' | 'bedHeight'
  >,
): SecretGardenSpot {
  const slot = SECRET_GARDEN_SLOTS[slotIndex];

  return {
    centerX: slot.xRatio * metrics.sceneWidth,
    centerY:
      bedIndex * metrics.bedHeight + slot.yRatio * metrics.bedHeight,
    size: slot.size * metrics.unit,
    bedIndex,
    slotIndex,
  };
}

export function buildSecretGardenPlan(
  artworks: readonly SavedArtwork[],
  viewport: SecretGardenViewport,
): SecretGardenPlan {
  const orderedArtworks = sortArtworksForSecretGarden(artworks);
  const totalArtworks = orderedArtworks.length;

  const viewportWidth = Math.max(1, viewport.viewportWidth || 0);
  const viewportHeight = Math.max(1, viewport.viewportHeight || 0);

  const sceneWidth = Math.min(
    viewportWidth,
    SECRET_GARDEN_MAX_SCENE_WIDTH,
  );
  const sceneLeft = (viewportWidth - sceneWidth) / 2;
  const unit = clamp(
    sceneWidth / SECRET_GARDEN_DESIGN_WIDTH,
    SECRET_GARDEN_UNIT_MIN,
    SECRET_GARDEN_UNIT_MAX,
  );
  const bedHeight = Math.max(
    viewportHeight,
    SECRET_GARDEN_MIN_BED_HEIGHT * unit,
  );
  const bedCount = getSecretGardenBedCount(totalArtworks);
  const contentHeight = bedCount * bedHeight;
  const maxScroll = Math.max(0, contentHeight - viewportHeight);
  const frontierBedIndex = bedCount - 1;
  const frontierIsEmpty =
    totalArtworks > 0 &&
    totalArtworks % SECRET_GARDEN_BED_CAPACITY === 0;

  const metrics: SecretGardenMetrics = {
    viewportWidth,
    viewportHeight,
    sceneWidth,
    sceneLeft,
    unit,
    bedHeight,
    contentHeight,
    maxScroll,
    bedCount,
    totalArtworks,
    frontierBedIndex,
    frontierIsEmpty,
  };

  const placements: GardenFlowerPlacement[] = orderedArtworks.map(
    (artwork, artworkIndex) => {
      const bedIndex = Math.floor(
        artworkIndex / SECRET_GARDEN_BED_CAPACITY,
      );
      const slotIndex = artworkIndex % SECRET_GARDEN_BED_CAPACITY;
      const spot = buildSpot(bedIndex, slotIndex, metrics);

      return {
        artwork,
        artworkIndex,
        bedIndex,
        slotIndex,
        centerX: spot.centerX,
        centerY: spot.centerY,
        size: spot.size,
        zIndex: Math.round(spot.centerY),
      };
    },
  );

  const emptySpot = buildSpot(0, 0, metrics);
  const nextOpenSpot = frontierIsEmpty
    ? buildSpot(frontierBedIndex, 0, metrics)
    : null;

  return {
    metrics,
    orderedArtworks,
    placements,
    latestPlacement:
      placements.length > 0
        ? placements[placements.length - 1]
        : null,
    emptySpot,
    nextOpenSpot,
  };
}

/**
 * 进入花园时默认把最近创作的一朵定位在视口中部附近。
 */
export function getInitialScrollOffset(plan: SecretGardenPlan) {
  const { latestPlacement, metrics } = plan;

  if (!latestPlacement) {
    return 0;
  }

  const rawOffset =
    latestPlacement.centerY -
    SECRET_GARDEN_LATEST_ANCHOR * metrics.viewportHeight;

  return clamp(rawOffset, 0, metrics.maxScroll);
}

export type FingerPointInput = {
  pageX: number;
  pageY: number;
  viewportOriginX: number;
  viewportOriginY: number;
  sceneLeft: number;
  scrollOffset: number;
};

/**
 * 把手指的屏幕坐标换算成内容层坐标（相对场景列）。
 */
export function getContentPointFromFinger({
  pageX,
  pageY,
  viewportOriginX,
  viewportOriginY,
  sceneLeft,
  scrollOffset,
}: FingerPointInput) {
  return {
    x: pageX - viewportOriginX - sceneLeft,
    y: pageY - viewportOriginY + scrollOffset,
  };
}

export function findFlowerAtContentPoint(
  placements: readonly GardenFlowerPlacement[],
  x: number,
  y: number,
): GardenFlowerPlacement | null {
  let best: GardenFlowerPlacement | null = null;
  let bestScore = Number.POSITIVE_INFINITY;

  for (const placement of placements) {
    const radius = Math.max(
      placement.size * SECRET_GARDEN_HIT_RADIUS_RATIO,
      22,
    );
    const dx = x - placement.centerX;
    const dy = y - placement.centerY;
    const distanceSquared = dx * dx + dy * dy;

    if (distanceSquared > radius * radius) {
      continue;
    }

    const score = Math.sqrt(distanceSquared) / radius;

    if (
      score < bestScore - 1e-9 ||
      (Math.abs(score - bestScore) <= 1e-9 &&
        best !== null &&
        placement.zIndex > best.zIndex)
    ) {
      best = placement;
      bestScore = score;
    }
  }

  return best;
}

export function getGardenPageIndex(tab: GardenTab) {
  const index = SECRET_GARDEN_PAGE_ORDER.indexOf(tab);
  return index >= 0
    ? index
    : SECRET_GARDEN_PAGE_ORDER.indexOf(SECRET_GARDEN_DEFAULT_TAB);
}

export function shouldStartVerticalDrag(dx: number, dy: number) {
  const absX = Math.abs(dx);
  const absY = Math.abs(dy);

  return (
    absY > SECRET_GARDEN_VERTICAL_SLOP &&
    absY > absX * SECRET_GARDEN_VERTICAL_DOMINANCE
  );
}
