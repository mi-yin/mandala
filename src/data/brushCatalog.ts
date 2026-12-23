import { Ionicons } from '@expo/vector-icons';

export type BrushType =
  | 'pen'
  | 'pencil'
  | 'watercolor'
  | 'marker'
  | 'inkBrush'
  | 'crayon'
  | 'airbrush';

export type IosInkType =
  | 'pen'
  | 'pencil'
  | 'watercolor'
  | 'marker'
  | 'fountainPen'
  | 'crayon';

export type BrushPressureRange =
  readonly [number, number];

type IoniconName =
  keyof typeof Ionicons.glyphMap;

export type BrushPreset = {
  id: BrushType;
  name: string;
  description: string;
  icon: IoniconName;
  widthScale: number;
  opacity: number;
  usesPressure: boolean;
  stylusRange: BrushPressureRange;
  velocityRange: BrushPressureRange;
  iosInkType: IosInkType;
};

export const brushCatalog: BrushPreset[] = [
  {
    id: 'pen',
    name: '线稿笔',
    description:
      '清晰流畅的线稿笔，适合勾勒曼陀罗轮廓',
    icon: 'pencil-outline',
    widthScale: 1,
    opacity: 1,
    usesPressure: true,
    stylusRange: [0.3, 1.6],
    velocityRange: [0.55, 1.25],
    iosInkType: 'pen',
  },
  {
    id: 'pencil',
    name: '彩铅',
    description:
      '细腻颗粒的彩铅质感，适合轻柔排线',
    icon: 'create-outline',
    widthScale: 0.82,
    opacity: 0.68,
    usesPressure: true,
    stylusRange: [0.55, 1.25],
    velocityRange: [0.7, 1.15],
    iosInkType: 'pencil',
  },
  {
    id: 'watercolor',
    name: '水彩',
    description:
      '轻柔叠加的水彩晕染，让情绪慢慢散开',
    icon: 'water-outline',
    widthScale: 1.25,
    opacity: 0.35,
    usesPressure: true,
    stylusRange: [0.75, 1.35],
    velocityRange: [0.8, 1.2],
    iosInkType: 'watercolor',
  },
  {
    id: 'marker',
    name: '马克笔',
    description:
      '均匀宽笔幅的马克笔，适合平涂与铺色',
    icon: 'color-fill-outline',
    widthScale: 1.55,
    opacity: 0.72,
    usesPressure: false,
    stylusRange: [1, 1],
    velocityRange: [1, 1],
    iosInkType: 'marker',
  },
  {
    id: 'inkBrush',
    name: '毛笔',
    description:
      '粗细变化明显的毛笔，适合表达流动情绪',
    icon: 'brush-outline',
    widthScale: 1,
    opacity: 1,
    usesPressure: true,
    stylusRange: [0.15, 2],
    velocityRange: [0.35, 1.45],
    iosInkType: 'fountainPen',
  },
  {
    id: 'crayon',
    name: '蜡笔',
    description:
      '粗糙颗粒的蜡笔触感，适合自由涂抹',
    icon: 'color-palette-outline',
    widthScale: 1.15,
    opacity: 0.55,
    usesPressure: true,
    stylusRange: [0.65, 1.4],
    velocityRange: [0.75, 1.25],
    iosInkType: 'crayon',
  },
  {
    id: 'airbrush',
    name: '柔雾喷枪',
    description:
      '边缘柔和的雾化笔触，适合铺陈氛围',
    icon: 'sparkles-outline',
    widthScale: 1.6,
    opacity: 0.24,
    usesPressure: true,
    stylusRange: [0.8, 1.4],
    velocityRange: [0.85, 1.2],
    iosInkType: 'marker',
  },
];

const brushMap = new Map<string, BrushPreset>(
  brushCatalog.map((preset) => [preset.id, preset]),
);

export const DEFAULT_BRUSH_TYPE: BrushType = 'pen';

export function getBrushPreset(
  brushType?: string | null,
): BrushPreset {
  if (brushType) {
    const matched = brushMap.get(brushType);

    if (matched) {
      return matched;
    }
  }

  return brushMap.get(DEFAULT_BRUSH_TYPE)!;
}

export function getBrushPressureRange(
  brushType: string | null | undefined,
  mode: 'stylus' | 'velocity',
): BrushPressureRange {
  const preset = getBrushPreset(brushType);

  if (!preset.usesPressure) {
    return [1, 1];
  }

  return mode === 'stylus'
    ? preset.stylusRange
    : preset.velocityRange;
}

export function isBrushType(
  value: unknown,
): value is BrushType {
  return (
    typeof value === 'string' &&
    brushMap.has(value)
  );
}
