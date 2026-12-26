import {
  hashGardenString,
  type SecretGardenFlowerMeta,
} from './secretGardenPresentation';

/**
 * 秘密花园的程序化矢量绘制。
 * 所有函数都是纯函数：同样的输入一定得到同样的 SVG path 字符串。
 */

const TAU = Math.PI * 2;

type Point = {
  x: number;
  y: number;
};

function fmt(value: number) {
  if (!Number.isFinite(value)) {
    return '0';
  }

  return String(Math.round(value * 100) / 100);
}

export function createSeededRandom(seed: number) {
  let state = (seed >>> 0) || 0x9e3779b9;

  return () => {
    state += 0x6d2b79f5;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * 每片花圃内的小径中心线（0~1 为片内进度）。
 * u=0 与 u=1 都回到场景水平正中，且切线连续，因此上下花圃能自然衔接。
 */
export function getGardenPathCenterX(progress: number, sceneWidth: number) {
  return (
    ((195 + 58 * Math.sin(TAU * progress)) / 390) *
    sceneWidth
  );
}

function polar(
  cx: number,
  cy: number,
  radius: number,
  angle: number,
): Point {
  return {
    x: cx + Math.cos(angle) * radius,
    y: cy + Math.sin(angle) * radius,
  };
}

function pointD(point: Point) {
  return `${fmt(point.x)} ${fmt(point.y)}`;
}

function circleD(cx: number, cy: number, radius: number) {
  if (radius <= 0) {
    return '';
  }

  return (
    `M ${fmt(cx - radius)} ${fmt(cy)} ` +
    `A ${fmt(radius)} ${fmt(radius)} 0 1 0 ${fmt(cx + radius)} ${fmt(cy)} ` +
    `A ${fmt(radius)} ${fmt(radius)} 0 1 0 ${fmt(cx - radius)} ${fmt(cy)} Z`
  );
}

function rectD(x: number, y: number, width: number, height: number) {
  return (
    `M ${fmt(x)} ${fmt(y)} L ${fmt(x + width)} ${fmt(y)} ` +
    `L ${fmt(x + width)} ${fmt(y + height)} L ${fmt(x)} ${fmt(y + height)} Z`
  );
}

function smoothClosedD(points: Point[]) {
  if (points.length < 3) {
    return '';
  }

  const last = points[points.length - 1];
  const first = points[0];
  const start = {
    x: (last.x + first.x) / 2,
    y: (last.y + first.y) / 2,
  };
  let d = `M ${pointD(start)}`;

  for (let index = 0; index < points.length; index += 1) {
    const current = points[index];
    const next = points[(index + 1) % points.length];
    const mid = {
      x: (current.x + next.x) / 2,
      y: (current.y + next.y) / 2,
    };

    d += ` Q ${pointD(current)} ${pointD(mid)}`;
  }

  return `${d} Z`;
}

function smoothOpenD(points: Point[]) {
  if (points.length < 2) {
    return '';
  }

  let d = `M ${pointD(points[0])}`;

  for (let index = 0; index < points.length - 1; index += 1) {
    const p0 = points[index - 1] ?? points[index];
    const p1 = points[index];
    const p2 = points[index + 1];
    const p3 = points[index + 2] ?? p2;

    const c1 = {
      x: p1.x + (p2.x - p0.x) / 6,
      y: p1.y + (p2.y - p0.y) / 6,
    };
    const c2 = {
      x: p2.x - (p3.x - p1.x) / 6,
      y: p2.y - (p3.y - p1.y) / 6,
    };

    d += ` C ${pointD(c1)} ${pointD(c2)} ${pointD(p2)}`;
  }

  return d;
}

function blobD(
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  random: () => number,
  points = 8,
) {
  const vertices: Point[] = [];

  for (let index = 0; index < points; index += 1) {
    const angle = (index / points) * TAU;
    const wobble = 0.86 + random() * 0.28;
    vertices.push({
      x: cx + Math.cos(angle) * rx * wobble,
      y: cy + Math.sin(angle) * ry * wobble,
    });
  }

  return smoothClosedD(vertices);
}

function ellipseD(
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  rotation = 0,
  segments = 12,
) {
  const vertices: Point[] = [];
  const cosR = Math.cos(rotation);
  const sinR = Math.sin(rotation);

  for (let index = 0; index < segments; index += 1) {
    const angle = (index / segments) * TAU;
    const localX = Math.cos(angle) * rx;
    const localY = Math.sin(angle) * ry;
    vertices.push({
      x: cx + localX * cosR - localY * sinR,
      y: cy + localX * sinR + localY * cosR,
    });
  }

  return `${smoothClosedD(vertices)}`;
}

function leafD(
  baseX: number,
  baseY: number,
  length: number,
  width: number,
  angle: number,
) {
  const dx = Math.cos(angle);
  const dy = Math.sin(angle);
  const px = -dy;
  const py = dx;
  const tipX = baseX + dx * length;
  const tipY = baseY + dy * length;

  const c1 = {
    x: baseX + dx * length * 0.26 + px * width,
    y: baseY + dy * length * 0.26 + py * width,
  };
  const c2 = {
    x: tipX - dx * length * 0.3 + px * width * 0.72,
    y: tipY - dy * length * 0.3 + py * width * 0.72,
  };
  const c3 = {
    x: tipX - dx * length * 0.3 - px * width * 0.72,
    y: tipY - dy * length * 0.3 - py * width * 0.72,
  };
  const c4 = {
    x: baseX + dx * length * 0.26 - px * width,
    y: baseY + dy * length * 0.26 - py * width,
  };

  return (
    `M ${fmt(baseX)} ${fmt(baseY)} ` +
    `C ${pointD(c1)} ${pointD(c2)} ${fmt(tipX)} ${fmt(tipY)} ` +
    `C ${pointD(c3)} ${pointD(c4)} ${fmt(baseX)} ${fmt(baseY)} Z`
  );
}

function leafClusterD(
  cx: number,
  cy: number,
  radius: number,
  random: () => number,
  leafCount: number,
  angleMin = -Math.PI * 0.96,
  angleMax = -Math.PI * 0.04,
) {
  let d = '';
  const spread = angleMax - angleMin;

  for (let index = 0; index < leafCount; index += 1) {
    const baseAngle =
      angleMin +
      spread * ((index + 0.5) / leafCount) +
      (random() - 0.5) * 0.28;
    const length = radius * (0.72 + random() * 0.48);
    const width = length * (0.24 + random() * 0.12);
    const baseX = cx + (random() - 0.5) * radius * 0.14;
    const baseY = cy + (random() - 0.5) * radius * 0.1;

    d += leafD(baseX, baseY, length, width, baseAngle);
  }

  return d;
}

function grassTuftD(
  x: number,
  y: number,
  height: number,
  unit: number,
  random: () => number,
  blades = 4,
) {
  let d = '';

  for (let index = 0; index < blades; index += 1) {
    const spread =
      blades <= 1
        ? 0
        : (index / (blades - 1) - 0.5) * 1.1 +
          (random() - 0.5) * 0.16;
    const angle = -Math.PI / 2 + spread;
    const length = height * (0.66 + random() * 0.46);
    const baseX =
      x + (index - (blades - 1) / 2) * 2.6 * unit;
    const baseY = y + (random() - 0.5) * 3 * unit;

    d += leafD(
      baseX,
      baseY,
      length,
      Math.max(1.5, 2.7 * unit),
      angle,
    );
  }

  return d;
}

function shuffleWithRandom<T>(
  items: readonly T[],
  random: () => number,
) {
  const copy = [...items];

  for (let index = copy.length - 1; index > 0; index -= 1) {
    const target = Math.floor(random() * (index + 1));
    const temp = copy[index];
    copy[index] = copy[target];
    copy[target] = temp;
  }

  return copy;
}

function picketD(
  x: number,
  top: number,
  bottom: number,
  width: number,
) {
  const half = width / 2;
  const radius = half;

  if (bottom <= top + radius) {
    return rectD(x - half, top, width, bottom - top);
  }

  return (
    `M ${fmt(x - half)} ${fmt(bottom)} ` +
    `L ${fmt(x - half)} ${fmt(top + radius)} ` +
    `A ${fmt(radius)} ${fmt(radius)} 0 0 1 ${fmt(x + half)} ${fmt(top + radius)} ` +
    `L ${fmt(x + half)} ${fmt(bottom)} Z`
  );
}

export type PetalArt = {
  backShadow: string;
  outerPrimary: string;
  outerSecondary: string;
  innerPrimary: string;
  innerSecondary: string;
  accent: string;
};

function buildPetalShapeD(
  centerX: number,
  centerY: number,
  angle: number,
  innerRadius: number,
  outerRadius: number,
  halfAngle: number,
  variant: number,
) {
  const baseL = polar(centerX, centerY, innerRadius, angle - halfAngle * 0.72);
  const baseR = polar(centerX, centerY, innerRadius, angle + halfAngle * 0.72);
  const tip = polar(centerX, centerY, outerRadius, angle);
  const cLeft1 = polar(
    centerX,
    centerY,
    innerRadius + (outerRadius - innerRadius) * 0.26,
    angle - halfAngle * 1.26,
  );
  const cRight1 = polar(
    centerX,
    centerY,
    innerRadius + (outerRadius - innerRadius) * 0.26,
    angle + halfAngle * 1.26,
  );
  const cLeft2 =
    variant === 0
      ? polar(centerX, centerY, outerRadius * 0.94, angle - halfAngle * 0.72)
      : polar(centerX, centerY, outerRadius * 0.88, angle - halfAngle * 0.22);
  const cRight2 =
    variant === 0
      ? polar(centerX, centerY, outerRadius * 0.94, angle + halfAngle * 0.72)
      : polar(centerX, centerY, outerRadius * 0.88, angle + halfAngle * 0.22);

  return (
    `M ${pointD(baseL)} ` +
    `C ${pointD(cLeft1)} ${pointD(cLeft2)} ${pointD(tip)} ` +
    `C ${pointD(cRight2)} ${pointD(cRight1)} ${pointD(baseR)} Z`
  );
}

/**
 * 100 × 100 花冠坐标系；真实作品图会覆盖中心约 48% 区域。
 */
export function buildPetalArt(
  meta: Pick<
    SecretGardenFlowerMeta,
    'seed' | 'petalCount' | 'petalVariant' | 'rotation'
  >,
): PetalArt {
  const random = createSeededRandom(meta.seed ^ 0x51ed270b);
  const centerX = 50;
  const centerY = 50;
  const rotation = (meta.rotation * Math.PI) / 180;
  const count = meta.petalCount;
  const step = TAU / count;
  const outerBaseRadius = 47.2;
  const outerHalfAngle = (Math.PI / count) * 1.16;

  let backShadow = '';
  let outerPrimary = '';
  let outerSecondary = '';

  for (let index = 0; index < count; index += 1) {
    const angle = rotation + index * step;
    const outerRadius =
      outerBaseRadius + (random() - 0.5) * 1.5;
    const shape = buildPetalShapeD(
      centerX,
      centerY,
      angle,
      13,
      outerRadius,
      outerHalfAngle,
      meta.petalVariant,
    );

    if (index % 2 === 0) {
      outerPrimary += shape;
    } else {
      outerSecondary += shape;
    }

    backShadow += buildPetalShapeD(
      centerX,
      centerY,
      angle,
      11,
      Math.min(49.4, outerRadius + 2),
      outerHalfAngle * 1.04,
      meta.petalVariant,
    );
  }

  const innerCount = Math.max(6, Math.round(count / 2));
  const innerStep = TAU / innerCount;
  const innerHalfAngle = (Math.PI / innerCount) * 1.28;
  let innerPrimary = '';
  let innerSecondary = '';

  for (let index = 0; index < innerCount; index += 1) {
    const angle = rotation + step / 2 + index * innerStep;
    const innerRadius = 31 + (random() - 0.5) * 1.4;
    const shape = buildPetalShapeD(
      centerX,
      centerY,
      angle,
      11.5,
      innerRadius,
      innerHalfAngle,
      meta.petalVariant,
    );

    if (index % 2 === 0) {
      innerPrimary += shape;
    } else {
      innerSecondary += shape;
    }
  }

  let accent = '';

  for (let index = 0; index < count; index += 1) {
    const angle = rotation + step * 0.5 + index * step;
    const dot = polar(centerX, centerY, 28.6, angle);
    accent += circleD(dot.x, dot.y, 1.25);
  }

  return {
    backShadow,
    outerPrimary,
    outerSecondary,
    innerPrimary,
    innerSecondary,
    accent,
  };
}

export const SECRET_GARDEN_STEM_VIEWBOX = {
  width: 100,
  height: 160,
  bloomCenterX: 50,
  bloomCenterY: 50,
};

export type GardenStemArt = {
  stem: string;
  leaves: string;
  leafLight: string;
  leafVeins: string;
};

/**
 * 坐标系 100 × 160：花冠圆心在 (50, 50)，花茎向下延伸到约 y=152。
 */
export function buildGardenStemArt(seed: number): GardenStemArt {
  const random = createSeededRandom((seed ^ 0x2f6e2b1) >>> 0);
  const bend = (random() - 0.5) * 16;
  const endX = 50 + bend;
  const stem =
    `M 50 46 ` +
    `C ${fmt(50 + bend * 0.42)} 76 ${fmt(50 - bend * 0.32)} 106 ${fmt(50 + bend * 0.12)} 128 ` +
    `C ${fmt(50 + bend * 0.22)} 138 ${fmt(endX)} 146 ${fmt(endX)} 152`;

  const leaves: string[] = [];
  const leafLight: string[] = [];
  const leafVeins: string[] = [];

  const addLeaf = (
    baseX: number,
    baseY: number,
    length: number,
    width: number,
    angle: number,
    withHighlight = true,
  ) => {
    leaves.push(leafD(baseX, baseY, length, width, angle));

    if (withHighlight) {
      leafLight.push(
        leafD(
          baseX,
          baseY,
          length * 0.68,
          width * 0.58,
          angle + 0.04,
        ),
      );
    }

    const tip = polar(baseX, baseY, length * 0.82, angle);
    const start = polar(baseX, baseY, 3, angle);
    leafVeins.push(
      `M ${pointD(start)} Q ${pointD(
        polar(baseX, baseY, length * 0.46, angle + 0.05),
      )} ${pointD(tip)}`,
    );
  };

  const upperY = 96 + (random() - 0.5) * 4;
  const lowerY = 120 + (random() - 0.5) * 4;
  const leftFirst = random() > 0.5;

  addLeaf(
    leftFirst ? 49 + bend * 0.12 : 51 + bend * 0.12,
    upperY,
    31 + random() * 5,
    11 + random() * 2,
    leftFirst ? -Math.PI + 0.42 : -0.42,
  );
  addLeaf(
    leftFirst ? 51 + bend * 0.02 : 49 + bend * 0.02,
    lowerY,
    27 + random() * 5,
    10 + random() * 2,
    leftFirst ? -0.46 : -Math.PI + 0.46,
  );

  if (random() > 0.32) {
    addLeaf(
      50 + bend * 0.16,
      134 + random() * 3,
      20 + random() * 5,
      8.5 + random() * 1.5,
      -Math.PI / 2 + (random() > 0.5 ? 0.55 : -0.55),
      false,
    );
  }

  return {
    stem,
    leaves: leaves.join(' '),
    leafLight: leafLight.join(' '),
    leafVeins: leafVeins.join(' '),
  };
}

export type BedBackdropArt = {
  groundContourLight: string;
  groundContourMid: string;
  groundContourDeep: string;
  lightShafts: string;
  pollen: string;
  backFenceShade: string;
  backFence: string;
  sideFenceShade: string;
  sideFence: string;
  pathShadow: string;
  pathBase: string;
  pathHighlight: string;
  steppingStonesShade: string;
  steppingStones: string;
  foliageDeep: string;
  foliageMid: string;
  foliageLight: string;
  foliageHighlight: string;
  grassDeep: string;
  grassLight: string;
  wildflowerWhite: string;
  wildflowerPink: string;
  wildflowerYellow: string;
  wildflowerLavender: string;
  wildflowerCenters: string;
};

export type BedBackdropInput = {
  bedIndex: number;
  sceneWidth: number;
  bedHeight: number;
  unit: number;
  isFirstBed: boolean;
  isLastBed: boolean;
};

type FoliageAnchor = {
  x: number;
  y: number;
  radiusFactor: number;
};

/**
 * 每片花圃一张完整的后景（不含底色矩形，由组件用渐变绘制）。
 */
export function buildBedBackdropArt({
  bedIndex,
  sceneWidth,
  bedHeight,
  unit,
  isFirstBed,
}: BedBackdropInput): BedBackdropArt {
  const W = Math.max(1, sceneWidth);
  const H = Math.max(1, bedHeight);
  const u = Math.max(0.1, unit);
  const seed =
    hashGardenString(`bed|${bedIndex}`) ^ 0x7a3d19b5;
  const random = createSeededRandom(seed);

  // 1. 草坡色块
  const groundContourLight = [
    blobD(W * 0.2, H * 0.28, W * 0.34, H * 0.16, random),
    blobD(W * 0.82, H * 0.55, W * 0.3, H * 0.14, random),
    blobD(W * 0.46, H * 0.92, W * 0.4, H * 0.13, random),
  ].join(' ');
  const groundContourMid = [
    blobD(W * 0.08, H * 0.72, W * 0.26, H * 0.18, random),
    blobD(W * 0.94, H * 0.2, W * 0.26, H * 0.18, random),
    blobD(W * 0.22, H * 0.52, W * 0.2, H * 0.11, random),
  ].join(' ');
  // 所有色块都完整落在本片花圃内，避免在花圃交界处被裁出横向接缝。
  const groundContourDeep = [
    blobD(W * 0.06, H * 0.88, W * 0.27, H * 0.1, random),
    blobD(W * 0.94, H * 0.88, W * 0.27, H * 0.1, random),
    blobD(W * 0.55, H * 0.14, W * 0.22, H * 0.07, random),
  ].join(' ');

  // 2. 柔光、光束、光尘
  const lightShafts = [
    `M ${fmt(W * 0.52)} 0 L ${fmt(W * 0.69)} 0 L ${fmt(W * 0.36)} ${fmt(H * 0.9)} L ${fmt(W * 0.08)} ${fmt(H * 0.82)} Z`,
    `M ${fmt(W * 0.74)} 0 L ${fmt(W * 0.83)} 0 L ${fmt(W * 0.62)} ${fmt(H * 0.82)} L ${fmt(W * 0.43)} ${fmt(H * 0.88)} Z`,
  ].join(' ');

  let pollen = '';
  const pollenCount = 14;

  for (let index = 0; index < pollenCount; index += 1) {
    const x = random() * W;
    const y = random() * H * 0.88;
    const radius = (0.9 + random() * 1.5) * u;
    pollen += circleD(x, y, radius);
  }

  // 3. 围栏
  let backFence = '';
  let backFenceShade = '';
  const picketWidth = 14 * u;
  const fenceBottom = H * 0.118;

  if (isFirstBed) {
    const spacing = 31 * u;
    const count = Math.max(7, Math.ceil(W / spacing) + 1);

    for (let index = 0; index < count; index += 1) {
      const x = (index / (count - 1)) * W;
      const arch = 8.5 * u * Math.pow((x / W) * 2 - 1, 2);
      const top = H * 0.03 + arch;

      backFence += picketD(x, top, fenceBottom, picketWidth);
      backFenceShade += picketD(
        x + 3.2 * u,
        top + 3.2 * u,
        fenceBottom + 2 * u,
        picketWidth,
      );
    }

    const railHeight = 5.2 * u;
    const railOneY = H * 0.052 + 3 * u;
    const railTwoY = H * 0.09 + 2 * u;

    backFence +=
      rectD(0, railOneY, W, railHeight) +
      ' ' +
      rectD(0, railTwoY, W, railHeight);
    backFenceShade +=
      rectD(2.4 * u, railOneY + 3 * u, W, railHeight);
  }

  let sideFence = '';
  let sideFenceShade = '';
  const sidePostWidth = 7 * u;
  const sideRailWidth = 3.2 * u;

  sideFence +=
    rectD(4.6 * u, 0, sideRailWidth, H) +
    ' ' +
    rectD(W - 4.6 * u - sideRailWidth, 0, sideRailWidth, H);

  const sidePostCount = 4;
  const sidePostHeight = 34 * u;

  for (let index = 0; index < sidePostCount; index += 1) {
    const y = H * 0.14 + index * H * 0.22;
    const leftX = 7.5 * u;
    const rightX = W - 7.5 * u;

    sideFence +=
      ' ' +
      picketD(leftX, y, y + sidePostHeight, sidePostWidth) +
      ' ' +
      picketD(rightX, y, y + sidePostHeight, sidePostWidth);
    sideFenceShade +=
      ' ' +
      picketD(leftX - 2.2 * u, y + 2.2 * u, y + sidePostHeight + 2 * u, sidePostWidth) +
      ' ' +
      picketD(rightX + 2.2 * u, y + 2.2 * u, y + sidePostHeight + 2 * u, sidePostWidth);
  }

  // 4. 小径
  const pathPoints: Point[] = [];
  const sampleCount = 20;
  const overscan = 34 * u;

  for (let index = 0; index <= sampleCount; index += 1) {
    const y =
      -overscan + (index / sampleCount) * (H + overscan * 2);
    pathPoints.push({
      x: getGardenPathCenterX(y / H, W),
      y,
    });
  }

  const pathD = smoothOpenD(pathPoints);

  // 5. 踏石
  let steppingStones = '';
  let steppingStonesShade = '';
  const stoneStep = 74 * u;
  const stoneCount = Math.max(4, Math.floor((H * 0.86) / stoneStep));
  const lateralOffsets = [16, -17, 9, -11];

  for (let index = 0; index < stoneCount; index += 1) {
    const progress = 0.075 + (index / stoneCount) * 0.85;
    const y = H * progress + (random() - 0.5) * 6 * u;
    const lateral =
      lateralOffsets[index % lateralOffsets.length] *
      u *
      (0.75 + random() * 0.4);
    let x = getGardenPathCenterX(y / H, W) + lateral;

    x = Math.min(W - 26 * u, Math.max(26 * u, x));

    const rx = (15 + random() * 6) * u;
    const ry = (7.4 + random() * 2.6) * u;
    const rotation = (random() - 0.5) * 0.36;

    steppingStones += ellipseD(x, y, rx, ry, rotation) + ' ';
    steppingStonesShade += ellipseD(x + 1.8 * u, y + 2.8 * u, rx, ry, rotation) + ' ';
  }

  // 6. 草丛与叶丛
  const anchors: FoliageAnchor[] = [
    { x: W * 0.055, y: H * 0.16, radiusFactor: 1.05 },
    { x: W * 0.945, y: H * 0.2, radiusFactor: 1.0 },
    { x: W * 0.04, y: H * 0.38, radiusFactor: 0.95 },
    { x: W * 0.955, y: H * 0.42, radiusFactor: 0.9 },
    { x: W * 0.055, y: H * 0.6, radiusFactor: 0.95 },
    { x: W * 0.945, y: H * 0.64, radiusFactor: 1.0 },
    { x: W * 0.05, y: H * 0.82, radiusFactor: 1.05 },
    { x: W * 0.95, y: H * 0.86, radiusFactor: 1.05 },
    { x: W * 0.28, y: H * 0.95, radiusFactor: 0.95 },
    { x: W * 0.72, y: H * 0.96, radiusFactor: 0.95 },
    { x: W * 0.11, y: H * 0.035, radiusFactor: 0.85 },
    { x: W * 0.89, y: H * 0.04, radiusFactor: 0.85 },
  ];

  const buildClusters = (
    count: number,
    radius: number,
    leafCount: number,
  ) => {
    const selected = shuffleWithRandom(anchors, random).slice(0, count);
    let d = '';

    for (const anchor of selected) {
      const cx = Math.min(
        W + 8 * u,
        Math.max(-8 * u, anchor.x + (random() - 0.5) * 24 * u),
      );
      const cy = anchor.y + (random() - 0.5) * 28 * u;
      const clusterRadius = radius * anchor.radiusFactor;

      d +=
        leafClusterD(cx, cy, clusterRadius, random, leafCount) + ' ';
    }

    return d;
  };

  const foliageDeep = buildClusters(6, 48 * u, 5);
  const foliageMid = buildClusters(7, 35 * u, 4);
  const foliageLight = buildClusters(6, 25 * u, 4);
  const foliageHighlight = buildClusters(4, 15 * u, 3);

  const grassDeepParts: string[] = [];
  const grassLightParts: string[] = [];

  for (let index = 0; index < 16; index += 1) {
    const onLeft = index % 2 === 0;
    const x = onLeft
      ? W * (0.015 + random() * 0.12)
      : W * (0.865 + random() * 0.12);
    const y = H * (0.14 + random() * 0.82);
    const height = (24 + random() * 16) * u;
    const blades = 3 + Math.floor(random() * 2);
    const tuft = grassTuftD(x, y, height, u, random, blades);

    if (index % 3 === 0) {
      grassLightParts.push(tuft);
    } else {
      grassDeepParts.push(tuft);
    }
  }

  const bottomTufts: Array<[number, number]> = [
    [0.2, 0.965],
    [0.36, 0.985],
    [0.64, 0.985],
    [0.8, 0.965],
  ];

  for (let index = 0; index < bottomTufts.length; index += 1) {
    const [xRatio, yRatio] = bottomTufts[index];
    const height = (22 + random() * 12) * u;
    const tuft = grassTuftD(
      W * xRatio,
      H * yRatio,
      height,
      u,
      random,
      4,
    );

    grassDeepParts.push(tuft);
  }

  const grassDeep = grassDeepParts.join(' ');
  const grassLight = grassLightParts.join(' ');

  // 7. 小野花
  const wildflowerWhite: string[] = [];
  const wildflowerPink: string[] = [];
  const wildflowerYellow: string[] = [];
  const wildflowerLavender: string[] = [];
  const wildflowerCenters: string[] = [];
  const wildflowerTones = [
    wildflowerWhite,
    wildflowerWhite,
    wildflowerPink,
    wildflowerLavender,
    wildflowerYellow,
  ];
  const wildflowerClusters = 7;

  for (let cluster = 0; cluster < wildflowerClusters; cluster += 1) {
    const onLeft = cluster % 2 === 0;
    const cx = onLeft
      ? W * (0.04 + random() * 0.12)
      : W * (0.84 + random() * 0.12);
    const cy = H * (0.12 + random() * 0.76);
    const flowerCount = 1 + Math.floor(random() * 3);
    const targetTone = wildflowerTones[cluster % wildflowerTones.length];

    for (let flower = 0; flower < flowerCount; flower += 1) {
      const fx = cx + (random() - 0.5) * 18 * u;
      const fy = cy + (random() - 0.5) * 22 * u;
      const petalRadius = (2.1 + random() * 1.1) * u;
      const orbit = petalRadius * 1.55;
      const baseAngle = random() * TAU;
      let petals = '';

      for (let petal = 0; petal < 5; petal += 1) {
        const angle = baseAngle + (petal / 5) * TAU;
        const point = polar(fx, fy, orbit, angle);
        petals += circleD(point.x, point.y, petalRadius);
      }

      targetTone.push(petals);
      wildflowerCenters.push(circleD(fx, fy, petalRadius * 0.72));
    }
  }

  // 不再在每片底部追加横向压暗带，避免相邻花圃之间出现明显接缝。

  return {
    groundContourLight,
    groundContourMid,
    groundContourDeep,
    lightShafts,
    pollen,
    backFenceShade,
    backFence,
    sideFenceShade,
    sideFence,
    pathShadow: pathD,
    pathBase: pathD,
    pathHighlight: pathD,
    steppingStonesShade,
    steppingStones,
    foliageDeep,
    foliageMid,
    foliageLight,
    foliageHighlight,
    grassDeep,
    grassLight,
    wildflowerWhite: wildflowerWhite.join(' '),
    wildflowerPink: wildflowerPink.join(' '),
    wildflowerYellow: wildflowerYellow.join(' '),
    wildflowerLavender: wildflowerLavender.join(' '),
    wildflowerCenters: wildflowerCenters.join(' '),
  };
}

export type BedFrontFoliageArt = {
  deep: string;
  mid: string;
  light: string;
  highlight: string;
};

export type BedFrontFoliageInput = {
  bedIndex: number;
  sceneWidth: number;
  bedHeight: number;
  unit: number;
};

/**
 * 叠在花朵之上的前景叶片：只出现在每片花圃底部两角与最外侧窄边，
 * 不会遮住花心和花瓣主体，用来制造层次。
 */
export function buildBedFrontFoliageArt({
  bedIndex,
  sceneWidth,
  bedHeight,
  unit,
}: BedFrontFoliageInput): BedFrontFoliageArt {
  const W = Math.max(1, sceneWidth);
  const H = Math.max(1, bedHeight);
  const u = Math.max(0.1, unit);
  const seed =
    hashGardenString(`front|${bedIndex}`) ^ 0x3c6ef372;
  const random = createSeededRandom(seed);

  let deep = '';
  let mid = '';
  let light = '';
  let highlight = '';

  // 底部两角大叶丛
  deep +=
    leafClusterD(
      W * 0.045,
      H * 1.005,
      86 * u,
      random,
      5,
      -Math.PI * 0.94,
      -Math.PI * 0.2,
    ) + ' ';
  deep +=
    leafClusterD(
      W * 0.955,
      H * 1.005,
      84 * u,
      random,
      5,
      -Math.PI * 0.8,
      -Math.PI * 0.06,
    ) + ' ';

  // 中间层叶片
  mid +=
    leafClusterD(
      W * 0.115,
      H * 1.0,
      62 * u,
      random,
      4,
      -Math.PI * 0.88,
      -Math.PI * 0.24,
    ) + ' ';
  mid +=
    leafClusterD(
      W * 0.885,
      H * 1.0,
      60 * u,
      random,
      4,
      -Math.PI * 0.76,
      -Math.PI * 0.12,
    ) + ' ';

  // 小径两侧的矮草，避免遮挡小径中央
  mid +=
    leafClusterD(
      W * 0.37,
      H * 1.0,
      40 * u,
      random,
      3,
      -Math.PI * 0.78,
      -Math.PI * 0.4,
    ) + ' ';
  mid +=
    leafClusterD(
      W * 0.63,
      H * 1.0,
      40 * u,
      random,
      3,
      -Math.PI * 0.6,
      -Math.PI * 0.22,
    ) + ' ';

  // 浅色小叶片
  light +=
    leafClusterD(
      W * 0.075,
      H * 1.002,
      44 * u,
      random,
      3,
      -Math.PI * 0.84,
      -Math.PI * 0.3,
    ) + ' ';
  light +=
    leafClusterD(
      W * 0.925,
      H * 1.002,
      42 * u,
      random,
      3,
      -Math.PI * 0.7,
      -Math.PI * 0.16,
    ) + ' ';

  // 高光短叶
  highlight +=
    leafClusterD(
      W * 0.095,
      H * 1.0,
      27 * u,
      random,
      3,
      -Math.PI * 0.8,
      -Math.PI * 0.34,
    ) + ' ';
  highlight +=
    leafClusterD(
      W * 0.905,
      H * 1.0,
      26 * u,
      random,
      3,
      -Math.PI * 0.66,
      -Math.PI * 0.2,
    ) + ' ';

  // 左右最外侧窄边细草
  for (let index = 0; index < 8; index += 1) {
    const onLeft = index % 2 === 0;
    const y = H * (0.28 + (index / 8) * 0.58);
    const baseX = onLeft ? 5 * u : W - 5 * u;
    const height = (24 + random() * 12) * u;
    const lean = (random() - 0.5) * 0.35;
    const angle = (onLeft ? -Math.PI * 0.44 : -Math.PI * 0.56) + lean;

    light +=
      leafD(baseX, y, height, 2.6 * u, angle) + ' ';
  }

  return { deep, mid, light, highlight };
}
