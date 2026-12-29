import {
  getBrushPreset,
  type BrushType,
} from '../data/brushCatalog';
import {
  getWidthFactorFromPressure,
  type BrushPressureMode,
} from './androidBrushPressure';

export type BrushRenderPoint = {
  x: number;
  y: number;
  pressure?: number;
};

export type BrushRenderStroke = {
  id: string;
  color: string;
  width: number;
  points: BrushRenderPoint[];
  pressureMode?: BrushPressureMode;
  brushType?: BrushType | string;
};

export type BrushPathPrimitive = {
  kind: 'path';
  d: string;
  stroke: string;
  strokeWidth: number;
  opacity: number;
  strokeLinecap: 'round' | 'butt' | 'square';
  strokeLinejoin: 'round' | 'bevel' | 'miter';
  strokeDasharray?: string;
};

export type BrushCirclePrimitive = {
  kind: 'circle';
  cx: number;
  cy: number;
  r: number;
  fill: string;
  opacity: number;
};

export type BrushRibbonPrimitive = {
  kind: 'ribbon';
  d: string;
  fill: string;
  opacity: number;
};

export type BrushPrimitive =
  | BrushPathPrimitive
  | BrushCirclePrimitive
  | BrushRibbonPrimitive;

const RIBBON_MIN_HALF_WIDTH = 0.45;

function clamp(
  value: number,
  min: number,
  max: number,
) {
  return Math.min(max, Math.max(min, value));
}

function hashString(value: string) {
  let hash = 2166136261;

  for (let i = 0; i < value.length; i++) {
    hash ^= value.charCodeAt(i);
    hash =
      Math.imul(hash, 16777619) >>> 0;
  }

  return hash;
}

function createRandom(seed: string) {
  return (key: string | number) =>
    (hashString(`${seed}:${key}`) % 10000) / 10000;
}

function roundCoordinate(value: number) {
  return value.toFixed(1);
}

export function pathFromPoints(
  points: BrushRenderPoint[],
) {
  if (!points.length) {
    return '';
  }

  const [first, ...rest] = points;

  return [
    `M ${roundCoordinate(first.x)} ${roundCoordinate(first.y)}`,
    ...rest.map(
      (point) =>
        `L ${roundCoordinate(point.x)} ${roundCoordinate(point.y)}`,
    ),
  ].join(' ');
}

function getSafeBaseWidth(stroke: BrushRenderStroke) {
  return Number.isFinite(stroke.width)
    ? Math.max(1, stroke.width)
    : 1;
}

function getPointFactor(
  stroke: BrushRenderStroke,
  point: BrushRenderPoint,
) {
  return getWidthFactorFromPressure(
    point.pressure,
    stroke.pressureMode,
    stroke.brushType,
  );
}

function getAverageFactor(
  stroke: BrushRenderStroke,
) {
  if (!stroke.points.length) {
    return 1;
  }

  const total = stroke.points.reduce(
    (sum, point) =>
      sum + getPointFactor(stroke, point),
    0,
  );

  return total / stroke.points.length;
}

function interpolatePressure(
  previous: number | undefined,
  next: number | undefined,
  t: number,
) {
  if (
    typeof previous === 'number' &&
    typeof next === 'number'
  ) {
    return previous + (next - previous) * t;
  }

  if (typeof previous === 'number') {
    return previous;
  }

  if (typeof next === 'number') {
    return next;
  }

  return undefined;
}

/**
 * 按折线弧长等距重采样，让颗粒/晕染密度只与笔迹长度有关，
 * 不再受鼠标与手写笔输入事件点数量差异影响。
 */
export function resampleBrushPoints(
  points: BrushRenderPoint[],
  spacing: number,
): BrushRenderPoint[] {
  if (points.length <= 1) {
    return points.map((point) => ({ ...point }));
  }

  const safeSpacing = Math.max(
    0.2,
    Number.isFinite(spacing) ? spacing : 1,
  );
  const result: BrushRenderPoint[] = [
    { ...points[0] },
  ];
  let carried = 0;

  for (let index = 1; index < points.length; index++) {
    const previous = points[index - 1];
    const current = points[index];
    const dx = current.x - previous.x;
    const dy = current.y - previous.y;
    const segmentLength = Math.hypot(dx, dy);

    if (segmentLength <= 0) {
      continue;
    }

    let position = safeSpacing - carried;

    while (position <= segmentLength) {
      const t = position / segmentLength;
      const pressure = interpolatePressure(
        previous.pressure,
        current.pressure,
        t,
      );
      const sample: BrushRenderPoint = {
        x: previous.x + dx * t,
        y: previous.y + dy * t,
      };

      if (typeof pressure === 'number') {
        sample.pressure = pressure;
      }

      result.push(sample);
      position += safeSpacing;
    }

    carried =
      segmentLength - (position - safeSpacing);
  }

  const last = points[points.length - 1];
  const lastSample = result[result.length - 1];

  if (
    Math.hypot(
      last.x - lastSample.x,
      last.y - lastSample.y,
    ) >
    safeSpacing * 0.25
  ) {
    result.push({ ...last });
  }

  return result;
}

const HEX_COLOR_PATTERN =
  /^#([0-9a-f]{3}|[0-9a-f]{6})$/i;

/**
 * 将十六进制颜色向黑或白混合，用于生成与主线有明暗对比的纹理。
 * 非法颜色原样返回，避免渲染异常。
 */
export function mixHexColor(
  color: string,
  target: 'black' | 'white',
  amount: number,
) {
  if (typeof color !== 'string') {
    return color;
  }

  const match = HEX_COLOR_PATTERN.exec(
    color.trim(),
  );

  if (!match) {
    return color;
  }

  const raw = match[1];
  const full =
    raw.length === 3
      ? raw
          .split('')
          .map((char) => char + char)
          .join('')
      : raw;
  const ratio = clamp(
    Number.isFinite(amount) ? amount : 0,
    0,
    1,
  );
  const targetChannel =
    target === 'white' ? 255 : 0;
  let output = '#';

  for (let index = 0; index < 3; index++) {
    const channel = parseInt(
      full.slice(index * 2, index * 2 + 2),
      16,
    );
    const mixed = Math.round(
      channel + (targetChannel - channel) * ratio,
    );

    output += mixed
      .toString(16)
      .padStart(2, '0');
  }

  return output.toUpperCase();
}

function computeTotalLength(
  points: BrushRenderPoint[],
) {
  let total = 0;

  for (let index = 1; index < points.length; index++) {
    total += Math.hypot(
      points[index].x - points[index - 1].x,
      points[index].y - points[index - 1].y,
    );
  }

  return total;
}

function filterDistinctPoints(
  points: BrushRenderPoint[],
) {
  const result: BrushRenderPoint[] = [];

  points.forEach((point) => {
    const previous = result[result.length - 1];

    if (
      !previous ||
      Math.hypot(
        point.x - previous.x,
        point.y - previous.y,
      ) > 0.05
    ) {
      result.push(point);
    }
  });

  return result;
}

type LayerColorOptions = {
  color?: string;
  darken?: number;
  lighten?: number;
};

type RibbonLayerOptions = LayerColorOptions & {
  widthRatio?: number;
  opacity: number;
  taperRatio?: number;
  minTaper?: number;
};

function resolveLayerColor(
  stroke: BrushRenderStroke,
  options: LayerColorOptions,
) {
  if (options.color) {
    return options.color;
  }

  if (typeof options.darken === 'number') {
    return mixHexColor(
      stroke.color,
      'black',
      options.darken,
    );
  }

  if (typeof options.lighten === 'number') {
    return mixHexColor(
      stroke.color,
      'white',
      options.lighten,
    );
  }

  return stroke.color;
}

/**
 * 将带压力的笔迹生成为单个闭合填充路径（含两端圆帽），
 * 避免逐段描边的圆帽重叠变深与大量 SVG 节点。
 */
function buildRibbonLayer(
  stroke: BrushRenderStroke,
  options: RibbonLayerOptions,
): BrushPrimitive[] {
  const points = filterDistinctPoints(
    stroke.points,
  );

  if (!points.length) {
    return [];
  }

  const baseWidth = getSafeBaseWidth(stroke);
  const widthRatio = options.widthRatio ?? 1;
  const fill = resolveLayerColor(stroke, options);

  if (points.length === 1) {
    const point = points[0];
    const factor = getPointFactor(stroke, point);

    return [
      {
        kind: 'circle',
        cx: point.x,
        cy: point.y,
        r: Math.max(
          RIBBON_MIN_HALF_WIDTH,
          (baseWidth * factor * widthRatio) / 2,
        ),
        fill,
        opacity: options.opacity,
      },
    ];
  }

  const cumulative: number[] = [0];

  for (let index = 1; index < points.length; index++) {
    cumulative.push(
      cumulative[index - 1] +
        Math.hypot(
          points[index].x - points[index - 1].x,
          points[index].y - points[index - 1].y,
        ),
    );
  }

  const totalLength =
    cumulative[cumulative.length - 1];

  if (totalLength <= 0.0001) {
    return [];
  }

  const taperRatio = options.taperRatio ?? 0;
  const minTaper = options.minTaper ?? 0.35;
  const taperSpan = Math.max(
    1,
    totalLength * taperRatio,
  );

  const left: Array<{ x: number; y: number }> = [];
  const right: Array<{ x: number; y: number }> = [];
  const halfWidths: number[] = [];

  points.forEach((point, index) => {
    const previous =
      points[Math.max(0, index - 1)];
    const next =
      points[Math.min(points.length - 1, index + 1)];
    let tangentX = next.x - previous.x;
    let tangentY = next.y - previous.y;
    const tangentLength = Math.hypot(
      tangentX,
      tangentY,
    );

    if (tangentLength <= 0.0001) {
      tangentX = 1;
      tangentY = 0;
    } else {
      tangentX /= tangentLength;
      tangentY /= tangentLength;
    }

    const factor = getPointFactor(stroke, point);
    let taper = 1;

    if (taperRatio > 0) {
      const distanceFromEnd = Math.min(
        cumulative[index],
        totalLength - cumulative[index],
      );

      taper =
        minTaper +
        (1 - minTaper) *
          clamp(distanceFromEnd / taperSpan, 0, 1);
    }

    const halfWidth = Math.max(
      RIBBON_MIN_HALF_WIDTH,
      (baseWidth * factor * widthRatio * taper) /
        2,
    );
    const normalX = -tangentY;
    const normalY = tangentX;

    halfWidths.push(halfWidth);
    left.push({
      x: point.x + normalX * halfWidth,
      y: point.y + normalY * halfWidth,
    });
    right.push({
      x: point.x - normalX * halfWidth,
      y: point.y - normalY * halfWidth,
    });
  });

  const lastIndex = points.length - 1;
  const parts: string[] = [
    `M ${roundCoordinate(left[0].x)} ${roundCoordinate(left[0].y)}`,
  ];

  for (let index = 1; index <= lastIndex; index++) {
    parts.push(
      `L ${roundCoordinate(left[index].x)} ${roundCoordinate(left[index].y)}`,
    );
  }

  parts.push(
    `A ${roundCoordinate(halfWidths[lastIndex])} ${roundCoordinate(halfWidths[lastIndex])} 0 0 0 ${roundCoordinate(right[lastIndex].x)} ${roundCoordinate(right[lastIndex].y)}`,
  );

  for (let index = lastIndex - 1; index >= 0; index--) {
    parts.push(
      `L ${roundCoordinate(right[index].x)} ${roundCoordinate(right[index].y)}`,
    );
  }

  parts.push(
    `A ${roundCoordinate(halfWidths[0])} ${roundCoordinate(halfWidths[0])} 0 0 0 ${roundCoordinate(left[0].x)} ${roundCoordinate(left[0].y)}`,
  );
  parts.push('Z');

  return [
    {
      kind: 'ribbon',
      d: parts.join(' '),
      fill,
      opacity: options.opacity,
    },
  ];
}

type FlatStrokePathOptions = LayerColorOptions & {
  opacity: number;
  widthRatio?: number;
  lineCap?: 'round' | 'butt' | 'square';
  dasharray?: string;
};

function buildFlatStrokePath(
  stroke: BrushRenderStroke,
  options: FlatStrokePathOptions,
): BrushPrimitive[] {
  const points = stroke.points;

  if (!points.length) {
    return [];
  }

  const baseWidth = getSafeBaseWidth(stroke);
  const widthRatio = options.widthRatio ?? 1;
  const color = resolveLayerColor(stroke, options);

  if (points.length === 1) {
    const factor = getPointFactor(
      stroke,
      points[0],
    );

    return [
      {
        kind: 'circle',
        cx: points[0].x,
        cy: points[0].y,
        r: Math.max(
          1,
          (baseWidth * factor * widthRatio) / 2,
        ),
        fill: color,
        opacity: options.opacity,
      },
    ];
  }

  const averageFactor = getAverageFactor(stroke);

  return [
    {
      kind: 'path',
      d: pathFromPoints(points),
      stroke: color,
      strokeWidth: Math.max(
        0.8,
        baseWidth * averageFactor * widthRatio,
      ),
      opacity: options.opacity,
      strokeLinecap: options.lineCap ?? 'round',
      strokeLinejoin: 'round',
      ...(options.dasharray
        ? {
            strokeDasharray: options.dasharray,
          }
        : {}),
    },
  ];
}

type GrainOptions = LayerColorOptions & {
  spacing: number;
  spreadRatio: number;
  radiusRatioMin: number;
  radiusRatioMax: number;
  radiusMin: number;
  radiusMax: number;
  opacityMin: number;
  opacityMax: number;
  maxDots: number;
  seed: string;
};

function buildGrainPrimitives(
  stroke: BrushRenderStroke,
  options: GrainOptions,
): BrushPrimitive[] {
  const points = stroke.points;

  if (!points.length) {
    return [];
  }

  const baseWidth = getSafeBaseWidth(stroke);
  const totalLength = computeTotalLength(points);
  const maxSamples = Math.max(1, options.maxDots);
  const spacing =
    totalLength > 0
      ? Math.max(
          options.spacing,
          totalLength / Math.max(1, maxSamples - 1),
        )
      : options.spacing;
  const samples = resampleBrushPoints(
    points,
    spacing,
  );
  const random = createRandom(
    `${stroke.id}:${options.seed}`,
  );
  const color = resolveLayerColor(stroke, options);
  const primitives: BrushPrimitive[] = [];

  samples.forEach((sample, index) => {
    const angle =
      random(`${index}:angle`) * Math.PI * 2;
    const distance =
      random(`${index}:distance`) *
      baseWidth *
      options.spreadRatio;
    const ratio =
      options.radiusRatioMin +
      random(`${index}:ratio`) *
        (options.radiusRatioMax -
          options.radiusRatioMin);
    const factor = clamp(
      getPointFactor(stroke, sample),
      0.5,
      1.5,
    );
    const radius = clamp(
      baseWidth * ratio * factor,
      options.radiusMin,
      options.radiusMax,
    );
    const opacity =
      options.opacityMin +
      random(`${index}:opacity`) *
        (options.opacityMax - options.opacityMin);

    primitives.push({
      kind: 'circle',
      cx: sample.x + Math.cos(angle) * distance,
      cy: sample.y + Math.sin(angle) * distance,
      r: radius,
      fill: color,
      opacity: clamp(opacity, 0, 1),
    });
  });

  return primitives;
}

type BlotOptions = LayerColorOptions & {
  spacing: number;
  spreadMinRatio: number;
  spreadMaxRatio: number;
  radiusRatioMin: number;
  radiusRatioMax: number;
  radiusMin: number;
  radiusMax: number;
  opacityMin: number;
  opacityMax: number;
  maxBlots: number;
  perSample: number;
  seed: string;
};

function buildBlotPrimitives(
  stroke: BrushRenderStroke,
  options: BlotOptions,
): BrushPrimitive[] {
  const points = stroke.points;

  if (!points.length) {
    return [];
  }

  const baseWidth = getSafeBaseWidth(stroke);
  const totalLength = computeTotalLength(points);
  const perSample = Math.max(1, options.perSample);
  const maxSamples = Math.max(
    1,
    Math.floor(options.maxBlots / perSample),
  );
  const spacing =
    totalLength > 0
      ? Math.max(
          options.spacing,
          totalLength / Math.max(1, maxSamples - 1),
        )
      : options.spacing;
  const samples = resampleBrushPoints(
    points,
    spacing,
  );
  const random = createRandom(
    `${stroke.id}:${options.seed}`,
  );
  const color = resolveLayerColor(stroke, options);
  const averageFactor = clamp(
    getAverageFactor(stroke),
    0.5,
    1.5,
  );
  const primitives: BrushPrimitive[] = [];

  samples.forEach((sample, index) => {
    for (let k = 0; k < perSample; k++) {
      const key = `${index}:${k}`;
      const angle =
        random(`${key}:angle`) * Math.PI * 2;
      const spreadRatio =
        options.spreadMinRatio +
        random(`${key}:spread`) *
          (options.spreadMaxRatio -
            options.spreadMinRatio);
      const distance =
        baseWidth * spreadRatio;
      const ratio =
        options.radiusRatioMin +
        random(`${key}:ratio`) *
          (options.radiusRatioMax -
            options.radiusRatioMin);
      const radius = clamp(
        baseWidth * ratio * averageFactor,
        options.radiusMin,
        options.radiusMax,
      );
      const opacity =
        options.opacityMin +
        random(`${key}:opacity`) *
          (options.opacityMax - options.opacityMin);

      primitives.push({
        kind: 'circle',
        cx: sample.x + Math.cos(angle) * distance,
        cy: sample.y + Math.sin(angle) * distance,
        r: radius,
        fill: color,
        opacity: clamp(opacity, 0, 1),
      });
    }
  });

  return primitives;
}

export function buildBrushPrimitives(
  stroke: BrushRenderStroke,
): BrushPrimitive[] {
  if (!stroke.points.length) {
    return [];
  }

  const preset = getBrushPreset(
    stroke.brushType,
  );
  const baseWidth = getSafeBaseWidth(stroke);
  const hasPressure =
    preset.usesPressure &&
    (stroke.pressureMode === 'stylus' ||
      stroke.pressureMode === 'velocity');

  switch (preset.id) {
    case 'marker': {
      const base = buildFlatStrokePath(stroke, {
        opacity: preset.opacity,
        widthRatio: 1,
      });
      const highlight = buildRibbonLayer(stroke, {
        widthRatio: 0.42,
        opacity: 0.2,
        lighten: 0.35,
      });

      return [...base, ...highlight];
    }

    case 'pencil': {
      const core = buildRibbonLayer(stroke, {
        widthRatio: 1,
        opacity: 0.52,
      });
      const grain = buildGrainPrimitives(stroke, {
        spacing: clamp(baseWidth * 0.22, 0.8, 2.2),
        spreadRatio: 0.5,
        radiusRatioMin: 0.1,
        radiusRatioMax: 0.26,
        radiusMin: 0.7,
        radiusMax: 2.2,
        opacityMin: 0.28,
        opacityMax: 0.6,
        darken: 0.22,
        maxDots: 140,
        seed: 'pencil-grain',
      });

      return [...core, ...grain];
    }

    case 'watercolor': {
      const layers = [
        { widthRatio: 1.65, opacity: 0.12 },
        { widthRatio: 1.1, opacity: 0.22 },
        {
          widthRatio: 0.68,
          opacity: 0.2,
          darken: 0.08,
        },
      ].flatMap((options) =>
        buildRibbonLayer(stroke, options),
      );
      const blots = buildBlotPrimitives(stroke, {
        spacing: Math.max(1.2, baseWidth * 0.5),
        spreadMinRatio: 0,
        spreadMaxRatio: 0.55,
        radiusRatioMin: 0.3,
        radiusRatioMax: 0.75,
        radiusMin: 1.2,
        radiusMax: 8,
        opacityMin: 0.1,
        opacityMax: 0.18,
        darken: 0.08,
        maxBlots: 60,
        perSample: 1,
        seed: 'watercolor-blot',
      });

      return [...layers, ...blots];
    }

    case 'inkBrush':
      return buildRibbonLayer(stroke, {
        widthRatio: 1,
        opacity: preset.opacity,
        taperRatio: 0.2,
        minTaper: 0.3,
      });

    case 'crayon': {
      const base = buildRibbonLayer(stroke, {
        widthRatio: 1,
        opacity: 0.32,
      });
      const dashOn = Math.max(
        1,
        Math.round(baseWidth * 0.5),
      );
      const dashOff = Math.max(
        1.5,
        Math.round(baseWidth * 0.75),
      );
      const rough = buildFlatStrokePath(stroke, {
        opacity: 0.45,
        widthRatio: 0.88,
        dasharray: `${dashOn} ${dashOff}`,
      });
      const grain = buildGrainPrimitives(stroke, {
        spacing: clamp(baseWidth * 0.14, 0.7, 1.6),
        spreadRatio: 0.6,
        radiusRatioMin: 0.08,
        radiusRatioMax: 0.22,
        radiusMin: 0.65,
        radiusMax: 2.4,
        opacityMin: 0.25,
        opacityMax: 0.55,
        darken: 0.15,
        maxDots: 140,
        seed: 'crayon-grain',
      });

      return [...base, ...rough, ...grain];
    }

    case 'airbrush': {
      const layers = [
        { widthRatio: 2.0, opacity: 0.08 },
        { widthRatio: 1.45, opacity: 0.11 },
        { widthRatio: 1.0, opacity: 0.14 },
        { widthRatio: 0.62, opacity: 0.18 },
      ].flatMap((options) =>
        buildRibbonLayer(stroke, options),
      );
      const mist = buildBlotPrimitives(stroke, {
        spacing: Math.max(1.0, baseWidth * 0.4),
        spreadMinRatio: 0.25,
        spreadMaxRatio: 1.2,
        radiusRatioMin: 0.45,
        radiusRatioMax: 1.2,
        radiusMin: 1.5,
        radiusMax: 12,
        opacityMin: 0.05,
        opacityMax: 0.12,
        maxBlots: 72,
        perSample: 2,
        seed: 'airbrush-mist',
      });

      return [...layers, ...mist];
    }

    case 'pen':
    default: {
      if (stroke.points.length > 1 && hasPressure) {
        return buildRibbonLayer(stroke, {
          widthRatio: 1,
          opacity: preset.opacity,
        });
      }

      return buildFlatStrokePath(stroke, {
        opacity: preset.opacity,
        widthRatio: 1,
      });
    }
  }
}

export function countBrushPrimitives(
  stroke: BrushRenderStroke,
) {
  return buildBrushPrimitives(stroke).length;
}
