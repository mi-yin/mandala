import type { SavedArtworkColorAnalysis, SavedArtworkColorGroupKey } from '../storage/savedArtworkStore';

type Point = { x: number; y: number };
export type AndroidStroke = { color: string; width: number; points: Point[] };

function groupForColor(color: string): SavedArtworkColorGroupKey {
  const hex = color.replace('#', '');
  const r = parseInt(hex.slice(0, 2), 16) / 255;
  const g = parseInt(hex.slice(2, 4), 16) / 255;
  const b = parseInt(hex.slice(4, 6), 16) / 255;
  const high = Math.max(r, g, b);
  const low = Math.min(r, g, b);
  const range = high - low;
  if (range < 0.13 || high < 0.25) return 'neutral';
  let hue = 0;
  if (high === r) hue = ((g - b) / range) % 6;
  else if (high === g) hue = (b - r) / range + 2;
  else hue = (r - g) / range + 4;
  hue = (hue * 60 + 360) % 360;
  if (hue < 45 || hue >= 345) return 'warm';
  if (hue < 165) return 'greenBlue';
  if (hue < 255) return 'cool';
  return 'soft';
}

export function analyzeAndroidStrokeColors(strokes: AndroidStroke[]): SavedArtworkColorAnalysis | null {
  const totals = new Map<string, number>();
  for (const stroke of strokes) {
    const color = stroke.color?.toUpperCase();
    if (!/^#[0-9A-F]{6}$/.test(color) || !Array.isArray(stroke.points)) continue;
    const width = Number.isFinite(stroke.width) ? Math.max(1, stroke.width) : 1;
    let length = width;
    for (let i = 1; i < stroke.points.length; i++) {
      const a = stroke.points[i - 1];
      const b = stroke.points[i];
      if (Number.isFinite(a?.x) && Number.isFinite(a?.y) && Number.isFinite(b?.x) && Number.isFinite(b?.y)) {
        length += Math.hypot(b.x - a.x, b.y - a.y);
      }
    }
    if (stroke.points.length) totals.set(color, (totals.get(color) ?? 0) + length * width);
  }
  if (!totals.size) return null;

  const sorted = [...totals].sort((a, b) => b[1] - a[1]);
  const total = sorted.reduce((sum, [, amount]) => sum + amount, 0);
  const groups: SavedArtworkColorAnalysis['groups'] = {
    warm: 0, cool: 0, soft: 0, greenBlue: 0, neutral: 0,
  };
  for (const [color, amount] of sorted) groups[groupForColor(color)] += amount / total;
  const dominantGroup = (Object.keys(groups) as SavedArtworkColorGroupKey[])
    .reduce((best, group) => groups[group] > groups[best] ? group : best, groupForColor(sorted[0][0]));
  return {
    dominantColor: sorted[0][0],
    dominantGroup,
    groups,
    palette: sorted.slice(0, 6).map(([color, amount]) => ({
      color, group: groupForColor(color), weight: amount / total,
    })),
  };
}

export function analyzeLegacyAndroidDrawing(data: string): SavedArtworkColorAnalysis | null {
  if (!data.startsWith('{')) return null;
  try {
    const parsed = JSON.parse(data) as { platform?: string; strokes?: AndroidStroke[] };
    return parsed.platform?.startsWith('android-svg-') && Array.isArray(parsed.strokes)
      ? analyzeAndroidStrokeColors(parsed.strokes)
      : null;
  } catch {
    return null;
  }
}
