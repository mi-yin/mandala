import type { SavedArtwork } from '../../storage/savedArtworkStore';

/**
 * 作品 → 花园花朵展示信息的纯函数。
 */

const FALLBACK_PRIMARY = '#E39AA8';
const FALLBACK_HEX = '#E39AA8';

function parseHexColor(value: unknown): string | null {
  if (typeof value !== 'string') {
    return null;
  }

  let hex = value.trim();

  if (hex.startsWith('#')) {
    hex = hex.slice(1);
  }

  if (/^[0-9a-fA-F]{3}$/.test(hex)) {
    hex = hex
      .split('')
      .map((char) => `${char}${char}`)
      .join('');
  }

  if (!/^[0-9a-fA-F]{6}$/.test(hex)) {
    return null;
  }

  return `#${hex.toUpperCase()}`;
}

export function normalizeHexColor(
  value: unknown,
  fallback = FALLBACK_HEX,
) {
  return parseHexColor(value) ?? normalizeLooseFallback(fallback);
}

function normalizeLooseFallback(fallback: string) {
  return parseHexColor(fallback) ?? FALLBACK_HEX;
}

function hexToRgb(hex: string) {
  const normalized = normalizeHexColor(hex);
  return {
    r: parseInt(normalized.slice(1, 3), 16),
    g: parseInt(normalized.slice(3, 5), 16),
    b: parseInt(normalized.slice(5, 7), 16),
  };
}

function rgbToHex(r: number, g: number, b: number) {
  const toHex = (value: number) =>
    Math.round(Math.min(255, Math.max(0, value)))
      .toString(16)
      .padStart(2, '0')
      .toUpperCase();

  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

export function mixHex(
  colorA: string,
  colorB: string,
  amount: number,
) {
  const mix = Math.min(1, Math.max(0, amount));
  const a = hexToRgb(colorA);
  const b = hexToRgb(colorB);

  return rgbToHex(
    a.r + (b.r - a.r) * mix,
    a.g + (b.g - a.g) * mix,
    a.b + (b.b - a.b) * mix,
  );
}

export function lighten(color: string, amount: number) {
  return mixHex(color, '#FFFFFF', amount);
}

export function darken(color: string, amount: number) {
  return mixHex(color, '#000000', amount);
}

export function getRelativeLuminance(color: string) {
  const { r, g, b } = hexToRgb(color);
  const channel = (value: number) => {
    const normalized = value / 255;
    return normalized <= 0.03928
      ? normalized / 12.92
      : Math.pow((normalized + 0.055) / 1.055, 2.4);
  };

  return (
    0.2126 * channel(r) +
    0.7152 * channel(g) +
    0.0722 * channel(b)
  );
}

export function hashGardenString(value: string) {
  let hash = 0x811c9dc5;

  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 0x01000193);
  }

  return hash >>> 0;
}

export function getSecretGardenTitle(artwork: SavedArtwork) {
  if (artwork.creationSession?.creationMode === 'paper') {
    return '纸质曼陀罗';
  }

  const patternName = artwork.pattern?.name?.trim();

  if (patternName) {
    return patternName;
  }

  const flowerLanguageTitle =
    artwork.analysis?.flowerLanguage?.title?.trim();

  if (flowerLanguageTitle) {
    return flowerLanguageTitle;
  }

  const title = artwork.title?.trim();

  return title || '我的曼陀罗';
}

export function formatSecretGardenDate(createdAt: number) {
  const date = new Date(createdAt);

  if (!Number.isFinite(date.getTime())) {
    return '未知日期';
  }

  return `${date.getMonth() + 1}月${date.getDate()}日`;
}

export function getSecretGardenNote(artwork: SavedArtwork) {
  const moodAfter = artwork.creationSession?.moodAfter;

  if (moodAfter && !moodAfter.skipped) {
    const moodText = moodAfter.text?.trim();

    if (moodText) {
      return moodText;
    }
  }

  const title = getSecretGardenTitle(artwork);
  const flowerLanguageTitle =
    artwork.analysis?.flowerLanguage?.title?.trim();

  if (flowerLanguageTitle && flowerLanguageTitle !== title) {
    return flowerLanguageTitle;
  }

  return null;
}

export type SecretGardenFlowerPalette = {
  primary: string;
  secondary: string;
  inner: string;
  accent: string;
  centerRing: string;
};

export type SecretGardenFlowerMeta = {
  id: string;
  title: string;
  dateLabel: string;
  note: string | null;
  palette: SecretGardenFlowerPalette;
  seed: number;
  hash: string;
  petalCount: 8 | 10 | 12;
  petalVariant: number;
  rotation: number;
};

function collectArtworkColors(artwork: SavedArtwork) {
  const analysisColor = artwork.analysis?.color;
  const rawColors: Array<unknown> = [
    analysisColor?.dominantColor,
    ...(analysisColor?.palette ?? []).map((item) => item.color),
    artwork.pattern?.color,
  ];
  const colors: string[] = [];

  for (const rawColor of rawColors) {
    const parsed = parseHexColor(rawColor);

    if (parsed && !colors.includes(parsed)) {
      colors.push(parsed);
    }
  }

  return colors;
}

export function getSecretGardenPalette(
  artwork: SavedArtwork,
): SecretGardenFlowerPalette {
  const colors = collectArtworkColors(artwork);
  let primary = colors[0] ?? FALLBACK_PRIMARY;

  if (getRelativeLuminance(primary) > 0.88) {
    primary = mixHex(primary, FALLBACK_PRIMARY, 0.55);
  }

  const secondary =
    colors[1] ?? lighten(primary, 0.18);
  const inner =
    colors[2] ?? lighten(primary, 0.36);
  const accent =
    colors[3] ?? mixHex(primary, '#F4DFA0', 0.45);

  return {
    primary,
    secondary,
    inner,
    accent,
    centerRing: '#FFF6DF',
  };
}

export function buildSecretGardenFlowerMeta(
  artwork: SavedArtwork,
): SecretGardenFlowerMeta {
  const seed = hashGardenString(`${artwork.id}|${artwork.createdAt}`);
  const petalCounts = [8, 10, 12] as const;

  return {
    id: artwork.id,
    title: getSecretGardenTitle(artwork),
    dateLabel: formatSecretGardenDate(artwork.createdAt),
    note: getSecretGardenNote(artwork),
    palette: getSecretGardenPalette(artwork),
    seed,
    hash: seed.toString(36),
    petalCount: petalCounts[seed % petalCounts.length],
    petalVariant: (seed >>> 3) % 2,
    rotation: seed % 360,
  };
}
