import { deflate } from 'pako';

import {
  getWidthFactorFromPressure,
  type BrushPressureMode,
} from './androidBrushPressure';

export type PencilTexturePoint = {
  x: number;
  y: number;
  pressure?: number;
};

export type PencilTextureStroke = {
  id: string;
  color: string;
  width: number;
  points: ReadonlyArray<PencilTexturePoint>;
  pressureMode?: BrushPressureMode;
};

export type PencilTexturePrimitive = {
  x: number;
  y: number;
  width: number;
  height: number;
  href: string;
};

/**
 * 每 dp 用 2 个纹素采样，贴图按 dp 尺寸放回画布。
 * 纸纹与采样网格都固定在画布 dp 坐标上，不随笔触移动。
 */
export const PENCIL_TEXELS_PER_DP = 2;
/** 纸纹阈值过渡宽度，控制颗粒软硬（0.15~0.35）。 */
export const PENCIL_PAPER_SOFTNESS = 0.18;

const PENCIL_FLOW_MIN = 0.05;
const PENCIL_FLOW_MAX = 0.15;
/** stamp 间距为 stamp 直径的 6.5%。 */
const PENCIL_STAMP_SPACING_RATIO = 0.065;
const PENCIL_STAMP_JITTER_RATIO = 0.1;
const PENCIL_STAMP_INNER_RATIO = 0.45;
const PENCIL_DEFAULT_PRESSURE = 0.62;

/**
 * 纸纹取值上限比 1 - s 略小，保证覆盖度为 0 时阈值判定 alpha 精确为 0，
 * 不会在笔触之外凭空出现纸纹噪点。
 */
const PAPER_MIN = 0.02;
const PAPER_MAX =
  1 - PENCIL_PAPER_SOFTNESS - 0.02;

const CACHE_LIMIT = 6;
const textureCache = new Map<
  string,
  PencilTexturePrimitive | null
>();

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

function smoothstep(edge0: number, edge1: number, value: number) {
  if (edge1 <= edge0) {
    return value >= edge1 ? 1 : 0;
  }

  const t = clamp((value - edge0) / (edge1 - edge0), 0, 1);

  return t * t * (3 - 2 * t);
}

function hashString(value: string) {
  let hash = 2166136261;

  for (let index = 0; index < value.length; index++) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16777619) >>> 0;
  }

  return hash;
}

function hashLattice(ix: number, iy: number, seed: number) {
  let hash =
    Math.imul(ix | 0, 374761393) ^
    Math.imul(iy | 0, 668265263) ^
    Math.imul(seed | 0, 2147483647);

  hash = Math.imul(hash ^ (hash >>> 13), 1274126177);
  hash ^= hash >>> 16;

  return (hash >>> 0) / 4294967296;
}

function fade(t: number) {
  return t * t * t * (t * (t * 6 - 15) + 10);
}

function valueNoise(x: number, y: number) {
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const fx = x - x0;
  const fy = y - y0;
  const u = fade(fx);
  const v = fade(fy);
  const a = hashLattice(x0, y0, 101);
  const b = hashLattice(x0 + 1, y0, 101);
  const c = hashLattice(x0, y0 + 1, 101);
  const d = hashLattice(x0 + 1, y0 + 1, 101);

  return (
    a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v
  );
}

/**
 * 可平铺（无重复周期）的灰度纸纹 paper(x, y)，输入为画布 dp 坐标，返回 0~1。
 * 由高频白噪声 + 多尺度轻微平滑 + 提高对比度构成，纯确定性计算。
 */
export function samplePencilPaper(x: number, y: number) {
  const n1 = valueNoise(x / 1.15, y / 1.15);
  const n2 = valueNoise(x / 0.52 + 17.3, y / 0.52 + 9.1);
  const n3 = valueNoise(x / 2.6 + 5.7, y / 2.6 + 3.9);
  let value = (0.55 * n1 + 0.3 * n2 + 0.15 * n3 - 0.5) * 1.65 + 0.5;

  value = clamp(value, 0, 1);

  return PAPER_MIN + value * (PAPER_MAX - PAPER_MIN);
}

type PencilStamp = {
  x: number;
  y: number;
  radius: number;
  flow: number;
};

function getPointPressure(
  point: PencilTexturePoint,
  mode: BrushPressureMode | undefined,
) {
  if (
    typeof point.pressure === 'number' &&
    Number.isFinite(point.pressure)
  ) {
    return clamp(point.pressure, 0, 1);
  }

  return mode === 'stylus' ? 0.5 : PENCIL_DEFAULT_PRESSURE;
}

function getStampSpacing(
  width: number,
  pressure: number,
  mode: BrushPressureMode | undefined,
) {
  const factor = getWidthFactorFromPressure(
    pressure,
    mode,
    'pencil',
  );

  return Math.max(0.24, width * factor * PENCIL_STAMP_SPACING_RATIO);
}

function getStampRadius(
  width: number,
  pressure: number,
  mode: BrushPressureMode | undefined,
) {
  const factor = getWidthFactorFromPressure(
    pressure,
    mode,
    'pencil',
  );

  return Math.max(0.55, (width * factor) / 2);
}

function getStampFlow(pressure: number) {
  return (
    PENCIL_FLOW_MIN +
    (PENCIL_FLOW_MAX - PENCIL_FLOW_MIN) * pressure
  );
}

function appendStrokeStamps(
  stroke: PencilTextureStroke,
  stamps: PencilStamp[],
  seed: number,
) {
  const points = stroke.points;

  if (!points.length) {
    return;
  }

  const width = Number.isFinite(stroke.width)
    ? Math.max(1, stroke.width)
    : 1;
  const mode = stroke.pressureMode;
  const pushStamp = (
    x: number,
    y: number,
    pressure: number,
    index: number,
  ) => {
    const radius = getStampRadius(width, pressure, mode);
    const flow = getStampFlow(pressure);
    const jitterX =
      (hashLattice(index, 1, seed) - 0.5) *
      2 *
      radius *
      PENCIL_STAMP_JITTER_RATIO;
    const jitterY =
      (hashLattice(index, 2, seed) - 0.5) *
      2 *
      radius *
      PENCIL_STAMP_JITTER_RATIO;

    stamps.push({
      x: x + jitterX,
      y: y + jitterY,
      radius,
      flow,
    });
  };

  if (points.length === 1) {
    const center = points[0];
    const pressure = getPointPressure(center, mode);
    const radius = getStampRadius(width, pressure, mode);

    for (let index = 0; index < 10; index++) {
      const angle =
        hashLattice(index, 3, seed) * Math.PI * 2;
      const distance =
        hashLattice(index, 4, seed) * 0.45 * radius;

      pushStamp(
        center.x + Math.cos(angle) * distance,
        center.y + Math.sin(angle) * distance,
        pressure,
        index,
      );
    }

    return;
  }

  let stampIndex = 0;
  let nextStampAt = 0;
  let cumulative = 0;
  let lastStampArc = -Infinity;
  let spacing = getStampSpacing(
    width,
    getPointPressure(points[0], mode),
    mode,
  );

  for (let index = 1; index < points.length; index++) {
    const previous = points[index - 1];
    const current = points[index];
    const dx = current.x - previous.x;
    const dy = current.y - previous.y;
    const segmentLength = Math.hypot(dx, dy);

    if (segmentLength <= 0) {
      continue;
    }

    const previousPressure = getPointPressure(previous, mode);
    const currentPressure = getPointPressure(current, mode);
    const segmentEnd = cumulative + segmentLength;
    let cursor = nextStampAt;

    while (cursor <= segmentEnd) {
      const t = (cursor - cumulative) / segmentLength;
      const pressure =
        previousPressure +
        (currentPressure - previousPressure) * t;

      pushStamp(
        previous.x + dx * t,
        previous.y + dy * t,
        pressure,
        stampIndex,
      );
      stampIndex++;
      lastStampArc = cursor;
      spacing = getStampSpacing(width, pressure, mode);
      cursor += spacing;
    }

    nextStampAt = cursor;
    cumulative = segmentEnd;
  }

  const lastPoint = points[points.length - 1];
  const lastPressure = getPointPressure(lastPoint, mode);

  if (
    stampIndex === 0 ||
    cumulative - lastStampArc > spacing * 0.35
  ) {
    pushStamp(
      lastPoint.x,
      lastPoint.y,
      lastPressure,
      stampIndex,
    );
  }
}

export type PencilCoverageGrid = {
  originX: number;
  originY: number;
  widthPx: number;
  heightPx: number;
  coverage: Float32Array;
};

/**
 * 把所有同色彩铅笔迹的 stamp 累积到同一张画布坐标覆盖度场上：
 * cov = 1 - (1 - cov) * (1 - stampCov)，重叠笔触会自动叠加填色。
 */
export function buildPencilCoverageGrid(
  strokes: ReadonlyArray<PencilTextureStroke>,
): PencilCoverageGrid | null {
  const stamps: PencilStamp[] = [];

  strokes.forEach((stroke) => {
    appendStrokeStamps(stroke, stamps, hashString(stroke.id));
  });

  if (!stamps.length) {
    return null;
  }

  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;

  stamps.forEach((stamp) => {
    const margin = stamp.radius * 1.12;

    minX = Math.min(minX, stamp.x - margin);
    maxX = Math.max(maxX, stamp.x + margin);
    minY = Math.min(minY, stamp.y - margin);
    maxY = Math.max(maxY, stamp.y + margin);
  });

  const scale = PENCIL_TEXELS_PER_DP;
  const originX = Math.floor(minX * scale) / scale;
  const originY = Math.floor(minY * scale) / scale;
  const widthPx =
    Math.ceil((maxX - originX) * scale) + 1;
  const heightPx =
    Math.ceil((maxY - originY) * scale) + 1;
  const coverage = new Float32Array(widthPx * heightPx);

  stamps.forEach((stamp) => {
    const cx = (stamp.x - originX) * scale;
    const cy = (stamp.y - originY) * scale;
    const radiusPx = stamp.radius * scale;
    const innerPx = radiusPx * PENCIL_STAMP_INNER_RATIO;
    const x0 = Math.max(
      0,
      Math.floor(cx - radiusPx),
    );
    const x1 = Math.min(
      widthPx - 1,
      Math.ceil(cx + radiusPx),
    );
    const y0 = Math.max(
      0,
      Math.floor(cy - radiusPx),
    );
    const y1 = Math.min(
      heightPx - 1,
      Math.ceil(cy + radiusPx),
    );

    for (let py = y0; py <= y1; py++) {
      const dy = py + 0.5 - cy;

      for (let px = x0; px <= x1; px++) {
        const dx = px + 0.5 - cx;
        const distance = Math.hypot(dx, dy);

        if (distance >= radiusPx) {
          continue;
        }

        const falloff = smoothstep(
          radiusPx,
          innerPx,
          distance,
        );
        const stampCoverage = stamp.flow * falloff;

        if (stampCoverage <= 0) {
          continue;
        }

        const offset = py * widthPx + px;

        coverage[offset] =
          1 -
          (1 - coverage[offset]) *
            (1 - stampCoverage);
      }
    }
  });

  return {
    originX,
    originY,
    widthPx,
    heightPx,
    coverage,
  };
}

function parseHexColor(
  color: string,
): [number, number, number] {
  const match = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(
    (color ?? '').trim(),
  );

  if (!match) {
    return [63, 111, 216];
  }

  const raw = match[1];
  const hex =
    raw.length === 3
      ? raw
          .split('')
          .map((char) => char + char)
          .join('')
      : raw;

  return [
    parseInt(hex.slice(0, 2), 16),
    parseInt(hex.slice(2, 4), 16),
    parseInt(hex.slice(4, 6), 16),
  ];
}

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);

  for (let n = 0; n < 256; n++) {
    let value = n;

    for (let k = 0; k < 8; k++) {
      value =
        value & 1
          ? 0xedb88320 ^ (value >>> 1)
          : value >>> 1;
    }

    table[n] = value >>> 0;
  }

  return table;
})();

function crc32(bytes: Uint8Array) {
  let crc = 0xffffffff;

  for (let index = 0; index < bytes.length; index++) {
    crc =
      CRC_TABLE[(crc ^ bytes[index]) & 0xff] ^
      (crc >>> 8);
  }

  return (crc ^ 0xffffffff) >>> 0;
}

function writeUint32BE(
  target: Uint8Array,
  offset: number,
  value: number,
) {
  target[offset] = (value >>> 24) & 0xff;
  target[offset + 1] = (value >>> 16) & 0xff;
  target[offset + 2] = (value >>> 8) & 0xff;
  target[offset + 3] = value & 0xff;
}

function buildPngChunk(type: string, data: Uint8Array) {
  const chunk = new Uint8Array(12 + data.length);

  writeUint32BE(chunk, 0, data.length);

  for (let index = 0; index < 4; index++) {
    chunk[4 + index] = type.charCodeAt(index);
  }

  chunk.set(data, 8);
  writeUint32BE(
    chunk,
    8 + data.length,
    crc32(chunk.subarray(4, 8 + data.length)),
  );

  return chunk;
}

function concatBytes(parts: Uint8Array[]) {
  const total = parts.reduce(
    (sum, part) => sum + part.length,
    0,
  );
  const output = new Uint8Array(total);
  let offset = 0;

  parts.forEach((part) => {
    output.set(part, offset);
    offset += part.length;
  });

  return output;
}

function encodePng(
  width: number,
  height: number,
  rgba: Uint8Array,
) {
  const signature = new Uint8Array([
    137, 80, 78, 71, 13, 10, 26, 10,
  ]);
  const header = new Uint8Array(13);

  writeUint32BE(header, 0, width);
  writeUint32BE(header, 4, height);
  header[8] = 8;
  header[9] = 6;
  header[10] = 0;
  header[11] = 0;
  header[12] = 0;

  const stride = width * 4 + 1;
  const raw = new Uint8Array(stride * height);

  for (let y = 0; y < height; y++) {
    raw[y * stride] = 0;
    raw.set(
      rgba.subarray(y * width * 4, (y + 1) * width * 4),
      y * stride + 1,
    );
  }

  const compressed = deflate(raw, { level: 3 });

  return concatBytes([
    signature,
    buildPngChunk('IHDR', header),
    buildPngChunk('IDAT', compressed),
    buildPngChunk('IEND', new Uint8Array(0)),
  ]);
}

const BASE64_CHARS =
  'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

function bytesToBase64(bytes: Uint8Array) {
  const chunks: string[] = [];
  const length = bytes.length;

  for (let index = 0; index < length; index += 3) {
    const b0 = bytes[index];
    const has1 = index + 1 < length;
    const has2 = index + 2 < length;
    const b1 = has1 ? bytes[index + 1] : 0;
    const b2 = has2 ? bytes[index + 2] : 0;

    chunks.push(
      BASE64_CHARS[b0 >> 2] +
        BASE64_CHARS[((b0 & 3) << 4) | (b1 >> 4)] +
        (has1
          ? BASE64_CHARS[((b1 & 15) << 2) | (b2 >> 6)]
          : '=') +
        (has2 ? BASE64_CHARS[b2 & 63] : '='),
    );
  }

  return chunks.join('');
}

function getStrokesSignature(
  strokes: ReadonlyArray<PencilTextureStroke>,
) {
  return strokes
    .map((stroke) => {
      let sumX = 0;
      let sumY = 0;

      stroke.points.forEach((point) => {
        sumX += point.x;
        sumY += point.y;
      });

      return [
        stroke.id,
        stroke.color,
        stroke.width,
        stroke.pressureMode ?? '',
        stroke.points.length,
        sumX.toFixed(2),
        sumY.toFixed(2),
      ].join('|');
    })
    .join(';');
}

/**
 * 用纸纹阈值把覆盖度场着色成最终 RGBA：
 * threshold = 1 - cov
 * alpha = smoothstep(threshold - s, threshold + s, paper)
 */
export function buildPencilTexturePixels(
  strokes: ReadonlyArray<PencilTextureStroke>,
): {
  originX: number;
  originY: number;
  widthPx: number;
  heightPx: number;
  rgba: Uint8Array;
} | null {
  if (!strokes.length) {
    return null;
  }

  const grid = buildPencilCoverageGrid(strokes);

  if (!grid) {
    return null;
  }

  const {
    originX,
    originY,
    widthPx,
    heightPx,
    coverage,
  } = grid;
  const scale = PENCIL_TEXELS_PER_DP;
  const [colorR, colorG, colorB] = parseHexColor(
    strokes[0].color,
  );
  const rgba = new Uint8Array(widthPx * heightPx * 4);
  let hasInk = false;

  for (let py = 0; py < heightPx; py++) {
    const canvasY = originY + (py + 0.5) / scale;

    for (let px = 0; px < widthPx; px++) {
      const coverageValue =
        coverage[py * widthPx + px];

      if (coverageValue <= 0.0005) {
        continue;
      }

      const canvasX = originX + (px + 0.5) / scale;
      const paper = samplePencilPaper(
        canvasX,
        canvasY,
      );
      const threshold = 1 - coverageValue;
      const alpha = smoothstep(
        threshold - PENCIL_PAPER_SOFTNESS,
        threshold + PENCIL_PAPER_SOFTNESS,
        paper,
      );

      if (alpha <= 0.004) {
        continue;
      }

      const shade =
        0.9 + 0.1 * ((paper - PAPER_MIN) / (PAPER_MAX - PAPER_MIN));
      const offset = (py * widthPx + px) * 4;

      rgba[offset] = Math.min(
        255,
        Math.round(colorR * shade),
      );
      rgba[offset + 1] = Math.min(
        255,
        Math.round(colorG * shade),
      );
      rgba[offset + 2] = Math.min(
        255,
        Math.round(colorB * shade),
      );
      rgba[offset + 3] = Math.round(alpha * 255);
      hasInk = true;
    }
  }

  if (!hasInk) {
    return null;
  }

  return {
    originX,
    originY,
    widthPx,
    heightPx,
    rgba,
  };
}

/**
 * 渲染一组同色彩铅笔迹为单张贴图：纸纹固定在画布坐标上，
 * 同一笔重绘、撤销重做得到完全一致的结果。
 */
export function renderPencilTextureGroup(
  strokes: ReadonlyArray<PencilTextureStroke>,
): PencilTexturePrimitive | null {
  if (!strokes.length) {
    return null;
  }

  const cacheKey = getStrokesSignature(strokes);
  const cached = textureCache.get(cacheKey);

  if (cached !== undefined) {
    return cached;
  }

  const pixels = buildPencilTexturePixels(strokes);
  let primitive: PencilTexturePrimitive | null = null;

  if (pixels) {
    const png = encodePng(
      pixels.widthPx,
      pixels.heightPx,
      pixels.rgba,
    );

    primitive = {
      x: pixels.originX,
      y: pixels.originY,
      width: pixels.widthPx / PENCIL_TEXELS_PER_DP,
      height: pixels.heightPx / PENCIL_TEXELS_PER_DP,
      href: `data:image/png;base64,${bytesToBase64(png)}`,
    };
  }

  textureCache.set(cacheKey, primitive);

  if (textureCache.size > CACHE_LIMIT) {
    const oldestKey = textureCache.keys().next().value;

    if (oldestKey !== undefined) {
      textureCache.delete(oldestKey);
    }
  }

  return primitive;
}
