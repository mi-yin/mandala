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

export type BrushPrimitive =
  | BrushPathPrimitive
  | BrushCirclePrimitive;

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

function deterministicRandom(
  seed: string,
  index: number,
) {
  const hash = hashString(
    `${seed}:${index}`,
  );

  return (hash % 10000) / 10000;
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

function getSinglePointRadius(
  stroke: BrushRenderStroke,
  factor: number,
) {
  return Math.max(
    1,
    (getSafeBaseWidth(stroke) * factor) / 2,
  );
}

function buildSolidPrimitives(
  stroke: BrushRenderStroke,
  options: {
    opacity: number;
    widthRatio?: number;
    lineCap?: 'round' | 'butt' | 'square';
    dasharray?: string;
    taper?: boolean;
  },
): BrushPrimitive[] {
  const points = stroke.points;
  const baseWidth = getSafeBaseWidth(stroke);
  const widthRatio = options.widthRatio ?? 1;
  const lineCap = options.lineCap ?? 'round';

  if (!points.length) {
    return [];
  }

  if (points.length === 1) {
    const first = points[0];
    const factor = getPointFactor(
      stroke,
      first,
    );

    return [
      {
        kind: 'circle',
        cx: first.x,
        cy: first.y,
        r: getSinglePointRadius(
          stroke,
          factor,
        ) * widthRatio,
        fill: stroke.color,
        opacity: options.opacity,
      },
    ];
  }

  const preset = getBrushPreset(
    stroke.brushType,
  );
  const hasPressure =
    preset.usesPressure &&
    (stroke.pressureMode === 'stylus' ||
      stroke.pressureMode === 'velocity');

  if (!hasPressure && !options.taper) {
    return [
      {
        kind: 'path',
        d: pathFromPoints(points),
        stroke: stroke.color,
        strokeWidth: baseWidth * widthRatio,
        opacity: options.opacity,
        strokeLinecap: lineCap,
        strokeLinejoin: 'round',
        ...(options.dasharray
          ? {
              strokeDasharray:
                options.dasharray,
            }
          : {}),
      },
    ];
  }

  const taperLength = options.taper
    ? Math.max(
        1,
        Math.floor(points.length * 0.12),
      )
    : 0;

  const primitives: BrushPrimitive[] = [];

  for (
    let index = 1;
    index < points.length;
    index++
  ) {
    const previousPoint = points[index - 1];
    const currentPoint = points[index];
    const previousFactor =
      getPointFactor(
        stroke,
        previousPoint,
      );
    const currentFactor = getPointFactor(
      stroke,
      currentPoint,
    );
    let factor =
      (previousFactor + currentFactor) / 2;

    if (options.taper && taperLength > 0) {
      const edgeDistance = Math.min(
        index - 1,
        points.length - 1 - index,
      );
      const taper =
        0.45 +
        clamp(
          edgeDistance / taperLength,
          0,
          1,
        ) *
          0.55;

      factor *= taper;
    }

    primitives.push({
      kind: 'path',
      d: `M ${roundCoordinate(previousPoint.x)} ${roundCoordinate(previousPoint.y)} L ${roundCoordinate(currentPoint.x)} ${roundCoordinate(currentPoint.y)}`,
      stroke: stroke.color,
      strokeWidth: Math.max(
        0.8,
        baseWidth * factor * widthRatio,
      ),
      opacity: options.opacity,
      strokeLinecap: lineCap,
      strokeLinejoin: 'round',
      ...(options.dasharray
        ? {
            strokeDasharray:
              options.dasharray,
          }
        : {}),
    });
  }

  return primitives;
}

function buildGrainPrimitives(
  stroke: BrushRenderStroke,
  options: {
    maxDots: number;
    opacityMin: number;
    opacityMax: number;
    radiusRatio: number;
    spreadRatio: number;
  },
): BrushPrimitive[] {
  const points = stroke.points;

  if (points.length < 2) {
    return [];
  }

  const baseWidth = getSafeBaseWidth(stroke);
  const step = Math.max(
    1,
    Math.floor(
      points.length / options.maxDots,
    ),
  );
  const primitives: BrushPrimitive[] = [];

  for (
    let index = 0;
    index < points.length;
    index += step
  ) {
    const point = points[index];
    const factor = getPointFactor(stroke, point);
    const angle =
      deterministicRandom(
        `${stroke.id}:angle`,
        index,
      ) *
      Math.PI *
      2;
    const distance =
      deterministicRandom(
        `${stroke.id}:distance`,
        index,
      ) *
      baseWidth *
      options.spreadRatio;
    const radius =
      Math.max(
        0.5,
        baseWidth *
          options.radiusRatio *
          (0.5 +
            deterministicRandom(
              `${stroke.id}:radius`,
              index,
            )),
      ) * factor;
    const opacity =
      options.opacityMin +
      deterministicRandom(
        `${stroke.id}:opacity`,
        index,
      ) *
        (options.opacityMax -
          options.opacityMin);

    primitives.push({
      kind: 'circle',
      cx: point.x + Math.cos(angle) * distance,
      cy: point.y + Math.sin(angle) * distance,
      r: radius,
      fill: stroke.color,
      opacity: clamp(opacity, 0, 1),
    });
  }

  return primitives;
}

function buildLayeredPaths(
  stroke: BrushRenderStroke,
  options: {
    widthRatios: number[];
    opacities: number[];
  },
): BrushPrimitive[] {
  const points = stroke.points;

  if (!points.length) {
    return [];
  }

  const baseWidth = getSafeBaseWidth(stroke);
  const averageFactor = getAverageFactor(stroke);

  if (points.length === 1) {
    const point = points[0];

    return options.widthRatios.map(
      (widthRatio, index) => ({
        kind: 'circle' as const,
        cx: point.x,
        cy: point.y,
        r: Math.max(
          1,
          (baseWidth *
            averageFactor *
            widthRatio) /
            2,
        ),
        fill: stroke.color,
        opacity: options.opacities[index],
      }),
    );
  }

  const d = pathFromPoints(points);

  return options.widthRatios.map(
    (widthRatio, index) => ({
      kind: 'path' as const,
      d,
      stroke: stroke.color,
      strokeWidth: Math.max(
        0.8,
        baseWidth *
          averageFactor *
          widthRatio,
      ),
      opacity: options.opacities[index],
      strokeLinecap: 'round' as const,
      strokeLinejoin: 'round' as const,
    }),
  );
}

function buildSoftBlots(
  stroke: BrushRenderStroke,
  options: {
    maxBlots: number;
    radiusRatio: number;
    opacity: number;
  },
): BrushPrimitive[] {
  const points = stroke.points;

  if (!points.length) {
    return [];
  }

  const baseWidth = getSafeBaseWidth(stroke);
  const averageFactor = getAverageFactor(stroke);
  const step = Math.max(
    1,
    Math.floor(
      points.length / options.maxBlots,
    ),
  );
  const primitives: BrushPrimitive[] = [];

  for (
    let index = 0;
    index < points.length;
    index += step
  ) {
    const point = points[index];
    const jitterX =
      (deterministicRandom(
        `${stroke.id}:blotX`,
        index,
      ) -
        0.5) *
      baseWidth;
    const jitterY =
      (deterministicRandom(
        `${stroke.id}:blotY`,
        index,
      ) -
        0.5) *
      baseWidth;

    primitives.push({
      kind: 'circle',
      cx: point.x + jitterX,
      cy: point.y + jitterY,
      r: Math.max(
        0.8,
        baseWidth *
          averageFactor *
          options.radiusRatio *
          (0.6 +
            deterministicRandom(
              `${stroke.id}:blotR`,
              index,
            )),
      ),
      fill: stroke.color,
      opacity: options.opacity,
    });
  }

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

  switch (preset.id) {
    case 'marker':
      return buildSolidPrimitives(stroke, {
        opacity: preset.opacity,
        widthRatio: 1,
      });

    case 'pencil': {
      const base = buildSolidPrimitives(
        stroke,
        {
          opacity: preset.opacity,
        },
      );
      const grain = buildGrainPrimitives(
        stroke,
        {
          maxDots: 80,
          opacityMin: 0.2,
          opacityMax: 0.45,
          radiusRatio: 0.09,
          spreadRatio: 0.42,
        },
      );

      return [...base, ...grain];
    }

    case 'watercolor': {
      const layers = buildLayeredPaths(
        stroke,
        {
          widthRatios: [1.5, 1.1, 0.72],
          opacities: [0.14, 0.18, 0.22],
        },
      );
      const blots = buildSoftBlots(stroke, {
        maxBlots: 24,
        radiusRatio: 0.32,
        opacity: 0.08,
      });

      return [...layers, ...blots];
    }

    case 'inkBrush':
      return buildSolidPrimitives(stroke, {
        opacity: preset.opacity,
        taper: true,
      });

    case 'crayon': {
      const base = buildSolidPrimitives(
        stroke,
        {
          opacity: preset.opacity,
        },
      );
      const rough = buildSolidPrimitives(
        stroke,
        {
          opacity: 0.3,
          widthRatio: 0.8,
          dasharray: '2 5',
        },
      );
      const grain = buildGrainPrimitives(
        stroke,
        {
          maxDots: 100,
          opacityMin: 0.18,
          opacityMax: 0.4,
          radiusRatio: 0.12,
          spreadRatio: 0.5,
        },
      );

      return [...base, ...rough, ...grain];
    }

    case 'airbrush': {
      const layers = buildLayeredPaths(
        stroke,
        {
          widthRatios: [1.8, 1.4, 1.0, 0.6],
          opacities: [
            0.06, 0.08, 0.1, 0.12,
          ],
        },
      );
      const fog = buildSoftBlots(stroke, {
        maxBlots: 30,
        radiusRatio: 0.36,
        opacity: 0.05,
      });

      return [...layers, ...fog];
    }

    case 'pen':
    default:
      return buildSolidPrimitives(stroke, {
        opacity: preset.opacity,
      });
  }
}

export function countBrushPrimitives(
  stroke: BrushRenderStroke,
) {
  return buildBrushPrimitives(stroke).length;
}
