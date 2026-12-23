import { inflate } from 'pako';

import type {
  SavedArtworkColorAnalysis,
  SavedArtworkColorGroupKey,
} from '../storage/savedArtworkStore';


type DecodedPng = {
  width: number;
  height: number;
  bytesPerPixel: number;
  pixels: Uint8Array;
};


const BASE64_ALPHABET =
  'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';


function decodeBase64(
  input: string,
) {
  const payload =
    input
      .replace(
        /^data:image\/[^;]+;base64,/i,
        '',
      )
      .replace(/\s/g, '');

  const output: number[] = [];

  let buffer = 0;
  let bits = 0;

  for (
    let index = 0;
    index < payload.length;
    index += 1
  ) {
    const character =
      payload[index];

    if (character === '=') {
      break;
    }

    const value =
      BASE64_ALPHABET.indexOf(
        character,
      );

    if (value < 0) {
      continue;
    }

    buffer =
      (buffer << 6) |
      value;

    bits += 6;

    if (bits >= 8) {
      bits -= 8;

      output.push(
        (buffer >> bits) &
          0xff,
      );
    }
  }

  return Uint8Array.from(
    output,
  );
}


function readUint32(
  bytes: Uint8Array,
  offset: number,
) {
  return (
    (
      (bytes[offset] << 24) |
      (bytes[offset + 1] << 16) |
      (bytes[offset + 2] << 8) |
      bytes[offset + 3]
    ) >>> 0
  );
}


function getChunkType(
  bytes: Uint8Array,
  offset: number,
) {
  return String.fromCharCode(
    bytes[offset],
    bytes[offset + 1],
    bytes[offset + 2],
    bytes[offset + 3],
  );
}


function concatBytes(
  chunks: Uint8Array[],
) {
  const total =
    chunks.reduce(
      (sum, chunk) =>
        sum + chunk.length,
      0,
    );

  const result =
    new Uint8Array(total);

  let offset = 0;

  for (const chunk of chunks) {
    result.set(
      chunk,
      offset,
    );

    offset +=
      chunk.length;
  }

  return result;
}


function paeth(
  left: number,
  up: number,
  upperLeft: number,
) {
  const prediction =
    left + up - upperLeft;

  const distanceLeft =
    Math.abs(
      prediction - left,
    );

  const distanceUp =
    Math.abs(
      prediction - up,
    );

  const distanceUpperLeft =
    Math.abs(
      prediction -
        upperLeft,
    );

  if (
    distanceLeft <=
      distanceUp &&
    distanceLeft <=
      distanceUpperLeft
  ) {
    return left;
  }

  if (
    distanceUp <=
    distanceUpperLeft
  ) {
    return up;
  }

  return upperLeft;
}


function decodePng(
  base64: string,
): DecodedPng {
  const bytes =
    decodeBase64(base64);

  const signature = [
    137,
    80,
    78,
    71,
    13,
    10,
    26,
    10,
  ];

  if (
    bytes.length < 24 ||
    !signature.every(
      (value, index) =>
        bytes[index] === value,
    )
  ) {
    throw new Error(
      'NOT_PNG',
    );
  }

  let width = 0;
  let height = 0;
  let bitDepth = 0;
  let colorType = -1;
  let interlace = -1;

  const idatChunks:
    Uint8Array[] = [];

  let offset = 8;

  while (
    offset + 12 <=
    bytes.length
  ) {
    const length =
      readUint32(
        bytes,
        offset,
      );

    const type =
      getChunkType(
        bytes,
        offset + 4,
      );

    const dataStart =
      offset + 8;

    const dataEnd =
      dataStart + length;

    if (
      dataEnd + 4 >
      bytes.length
    ) {
      throw new Error(
        'INVALID_PNG',
      );
    }

    const data =
      bytes.slice(
        dataStart,
        dataEnd,
      );

    if (type === 'IHDR') {
      width =
        readUint32(
          data,
          0,
        );

      height =
        readUint32(
          data,
          4,
        );

      bitDepth =
        data[8];

      colorType =
        data[9];

      interlace =
        data[12];
    }

    if (type === 'IDAT') {
      idatChunks.push(
        data,
      );
    }

    if (type === 'IEND') {
      break;
    }

    offset =
      dataEnd + 4;
  }

  /*
   * expo-image-manipulator 输出 PNG
   * 一般为 RGB 或 RGBA。
   */
  if (
    width <= 0 ||
    height <= 0 ||
    bitDepth !== 8 ||
    interlace !== 0 ||
    (
      colorType !== 2 &&
      colorType !== 6
    ) ||
    idatChunks.length === 0
  ) {
    throw new Error(
      'UNSUPPORTED_PNG',
    );
  }

  const bytesPerPixel =
    colorType === 6
      ? 4
      : 3;

  const scanlineLength =
    width *
    bytesPerPixel;

  const inflated =
    inflate(
      concatBytes(
        idatChunks,
      ),
    );

  const expectedLength =
    height *
    (
      scanlineLength + 1
    );

  if (
    inflated.length <
    expectedLength
  ) {
    throw new Error(
      'INVALID_PNG_DATA',
    );
  }

  const pixels =
    new Uint8Array(
      height *
      scanlineLength,
    );

  for (
    let row = 0;
    row < height;
    row += 1
  ) {
    const sourceRow =
      row *
      (
        scanlineLength + 1
      );

    const filter =
      inflated[sourceRow];

    const sourceStart =
      sourceRow + 1;

    const targetStart =
      row *
      scanlineLength;

    const previousStart =
      (row - 1) *
      scanlineLength;

    for (
      let column = 0;
      column <
      scanlineLength;
      column += 1
    ) {
      const raw =
        inflated[
          sourceStart +
          column
        ];

      const left =
        column >= bytesPerPixel
          ? pixels[
              targetStart +
              column -
              bytesPerPixel
            ]
          : 0;

      const up =
        row > 0
          ? pixels[
              previousStart +
              column
            ]
          : 0;

      const upperLeft =
        (
          row > 0 &&
          column >=
            bytesPerPixel
        )
          ? pixels[
              previousStart +
              column -
              bytesPerPixel
            ]
          : 0;

      let value = raw;

      if (filter === 1) {
        value =
          raw + left;
      } else if (
        filter === 2
      ) {
        value =
          raw + up;
      } else if (
        filter === 3
      ) {
        value =
          raw +
          Math.floor(
            (
              left + up
            ) / 2,
          );
      } else if (
        filter === 4
      ) {
        value =
          raw +
          paeth(
            left,
            up,
            upperLeft,
          );
      } else if (
        filter !== 0
      ) {
        throw new Error(
          'UNKNOWN_FILTER',
        );
      }

      pixels[
        targetStart +
        column
      ] =
        value & 0xff;
    }
  }

  return {
    width,
    height,
    bytesPerPixel,
    pixels,
  };
}


function rgbToHsl(
  rByte: number,
  gByte: number,
  bByte: number,
) {
  const r =
    rByte / 255;

  const g =
    gByte / 255;

  const b =
    bByte / 255;

  const max =
    Math.max(
      r,
      g,
      b,
    );

  const min =
    Math.min(
      r,
      g,
      b,
    );

  const lightness =
    (
      max + min
    ) / 2;

  const delta =
    max - min;

  if (delta === 0) {
    return {
      hue: 0,
      saturation: 0,
      lightness,
    };
  }

  const saturation =
    delta /
    (
      1 -
      Math.abs(
        2 *
          lightness -
          1,
      )
    );

  let hue = 0;

  if (max === r) {
    hue =
      60 *
      (
        (
          (
            g - b
          ) /
          delta
        ) %
        6
      );
  } else if (
    max === g
  ) {
    hue =
      60 *
      (
        (
          b - r
        ) /
        delta +
        2
      );
  } else {
    hue =
      60 *
      (
        (
          r - g
        ) /
        delta +
        4
      );
  }

  if (hue < 0) {
    hue += 360;
  }

  return {
    hue,
    saturation,
    lightness,
  };
}


function classifyColor(
  r: number,
  g: number,
  b: number,
): SavedArtworkColorGroupKey {
  const {
    hue,
    saturation,
    lightness,
  } =
    rgbToHsl(
      r,
      g,
      b,
    );

  if (
    saturation < 0.14 ||
    lightness < 0.10
  ) {
    return 'neutral';
  }

  /*
   * 淡粉、浅玫红、淡紫
   * 单独归到柔粉系。
   */
  if (
    (
      hue >= 285 ||
      hue < 25
    ) &&
    lightness >= 0.58 &&
    saturation <= 0.58
  ) {
    return 'soft';
  }

  /*
   * 红 / 橙 / 黄。
   */
  if (
    hue < 75 ||
    hue >= 330
  ) {
    return 'warm';
  }

  /*
   * 绿 / 青 / 青蓝。
   */
  if (
    hue >= 75 &&
    hue < 205
  ) {
    return 'greenBlue';
  }

  /*
   * 蓝 / 靛 / 紫。
   */
  return 'cool';
}


function ignorePixel(
  r: number,
  g: number,
  b: number,
  a: number,
) {
  if (a < 128) {
    return true;
  }

  const {
    saturation,
    lightness,
  } =
    rgbToHsl(
      r,
      g,
      b,
    );

  /*
   * 去掉白纸背景。
   */
  if (
    lightness > 0.93 &&
    saturation < 0.18
  ) {
    return true;
  }

  /*
   * 去掉接近纯黑的底稿线。
   */
  if (
    lightness < 0.055 &&
    saturation < 0.22
  ) {
    return true;
  }

  return false;
}


function quantize(
  value: number,
) {
  return Math.min(
    255,
    Math.max(
      0,
      Math.round(
        value / 32,
      ) * 32,
    ),
  );
}


function toHex(
  r: number,
  g: number,
  b: number,
) {
  return (
    '#' +
    [r, g, b]
      .map((value) =>
        value
          .toString(16)
          .padStart(
            2,
            '0',
          )
          .toUpperCase(),
      )
      .join('')
  );
}


export function analyzePaperArtworkColors(
  base64Png: string,
): SavedArtworkColorAnalysis | null {
  let decoded:
    DecodedPng;

  try {
    decoded =
      decodePng(
        base64Png,
      );
  } catch {
    return null;
  }

  const groups:
    Record<
      SavedArtworkColorGroupKey,
      number
    > = {
      warm: 0,
      cool: 0,
      soft: 0,
      greenBlue: 0,
      neutral: 0,
    };

  const paletteCounts =
    new Map<
      string,
      number
    >();

  let keptPixelCount = 0;

  const totalPixels =
    decoded.width *
    decoded.height;

  for (
    let index = 0;
    index < totalPixels;
    index += 1
  ) {
    const offset =
      index *
      decoded.bytesPerPixel;

    const r =
      decoded.pixels[
        offset
      ];

    const g =
      decoded.pixels[
        offset + 1
      ];

    const b =
      decoded.pixels[
        offset + 2
      ];

    const a =
      decoded.bytesPerPixel === 4
        ? decoded.pixels[
            offset + 3
          ]
        : 255;

    if (
      ignorePixel(
        r,
        g,
        b,
        a,
      )
    ) {
      continue;
    }

    const group =
      classifyColor(
        r,
        g,
        b,
      );

    groups[group] += 1;

    keptPixelCount += 1;

    const color =
      toHex(
        quantize(r),
        quantize(g),
        quantize(b),
      );

    paletteCounts.set(
      color,
      (
        paletteCounts.get(
          color,
        ) ?? 0
      ) + 1,
    );
  }

  /*
   * 几乎只有白纸时不生成假分析。
   */
  if (
    keptPixelCount < 12
  ) {
    return null;
  }

  const groupKeys:
    SavedArtworkColorGroupKey[] = [
      'warm',
      'cool',
      'soft',
      'greenBlue',
      'neutral',
    ];

  let dominantGroup =
    groupKeys[0];

  for (
    const key of groupKeys
  ) {
    if (
      groups[key] >
      groups[
        dominantGroup
      ]
    ) {
      dominantGroup =
        key;
    }
  }

  const palette =
    Array.from(
      paletteCounts.entries(),
    )
      .sort(
        (a, b) =>
          b[1] - a[1],
      )
      .slice(0, 6)
      .map(
        ([color, count]) => {
          const r =
            parseInt(
              color.slice(1, 3),
              16,
            );

          const g =
            parseInt(
              color.slice(3, 5),
              16,
            );

          const b =
            parseInt(
              color.slice(5, 7),
              16,
            );

          return {
            color,

            group:
              classifyColor(
                r,
                g,
                b,
              ),

            weight:
              count /
              keptPixelCount,
          };
        },
      );

  if (
    palette.length === 0
  ) {
    return null;
  }

  const dominantColor =
    palette.find(
      (item) =>
        item.group ===
        dominantGroup,
    )?.color ??
    palette[0].color;

  return {
    dominantGroup,

    dominantColor,

    groups: {
      warm:
        groups.warm /
        keptPixelCount,

      cool:
        groups.cool /
        keptPixelCount,

      soft:
        groups.soft /
        keptPixelCount,

      greenBlue:
        groups.greenBlue /
        keptPixelCount,

      neutral:
        groups.neutral /
        keptPixelCount,
    },

    palette,
  };
}
