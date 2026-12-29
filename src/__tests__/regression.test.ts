import * as fs from 'fs';
import * as path from 'path';

import { StyleSheet } from 'react-native';

import {
  analyzeAndroidStrokeColors,
  analyzeLegacyAndroidDrawing,
  type AndroidStroke,
} from '../utils/androidStrokeColors';
import {
  VELOCITY_DEFAULT_PRESSURE,
  getDefaultVelocityPressure,
  getVelocityFactor,
  getVelocityPressure,
  getWidthFactorFromPressure,
  normalizePressure,
  smoothPressure,
  velocityFactorToPressure,
} from '../utils/androidBrushPressure';
import {
  brushCatalog,
  getBrushPreset,
  isBrushType,
} from '../data/brushCatalog';
import {
  buildBrushPrimitives,
  countBrushPrimitives,
  mixHexColor,
  resampleBrushPoints,
  type BrushRenderStroke,
} from '../utils/androidBrushRenderer';
import {
  PENCIL_PAPER_SOFTNESS,
  PENCIL_TEXELS_PER_DP,
  buildPencilCoverageGrid,
  buildPencilTexturePixels,
  samplePencilPaper,
} from '../utils/pencilTextureRenderer';
import {
  TABLET_MIN_SHORT_SIDE,
  getResponsiveLayout,
} from '../styles/responsive';
import { createLoginStyles } from '../styles/loginStyles';
import {
  SECRET_GARDEN_DEFAULT_TAB,
  SECRET_GARDEN_FOCUS_DURATION_MS,
  SECRET_GARDEN_FOCUS_LIFT,
  SECRET_GARDEN_FOCUS_SCALE,
  SECRET_GARDEN_PAGE_ORDER,
  buildSecretGardenPlan,
  findFlowerAtContentPoint,
  getContentPointFromFinger,
  getGardenPageIndex,
  getInitialScrollOffset,
  shouldStartVerticalDrag,
} from '../screens/Garden/secretGardenModel';
import {
  buildSecretGardenFlowerMeta,
  formatSecretGardenDate,
  getRelativeLuminance,
  getSecretGardenNote,
  getSecretGardenPalette,
  getSecretGardenTitle,
  lighten,
  mixHex,
  normalizeHexColor,
} from '../screens/Garden/secretGardenPresentation';
import {
  buildBedBackdropArt,
  buildBedFrontFoliageArt,
  buildGardenStemArt,
  buildPetalArt,
  getGardenPathCenterX,
} from '../screens/Garden/secretGardenArt';
import {
  createCreationSession,
  type CreationSession,
} from '../types/creationSession';
import type { GardenTab } from '../screens/Garden/gardenUtils';
import type {
  SavedArtwork,
  SavedArtworkAnalysis,
  SavedArtworkColorAnalysis,
} from '../storage/savedArtworkStore';

const projectRoot = path.resolve(__dirname, '../..');

function readProjectFile(relativePath: string) {
  return fs.readFileSync(
    path.join(projectRoot, relativePath),
    'utf8',
  );
}

describe('响应式布局适配回归', () => {
  it('360×740 小屏手机使用紧凑布局，网格 2 列', () => {
    const layout = getResponsiveLayout(360, 740);

    expect(layout.isTablet).toBe(false);
    expect(layout.isCompactPhone).toBe(true);
    expect(layout.gridColumns).toBe(2);
    expect(layout.contentMaxWidth).toBe(430);
    expect(layout.contentPadding).toBeGreaterThanOrEqual(18);
    expect(layout.contentPadding).toBeLessThanOrEqual(22);
  });

  it('390×844 基准手机按设计稿尺寸输出', () => {
    const layout = getResponsiveLayout(390, 844);

    expect(layout.isTablet).toBe(false);
    expect(layout.isLandscape).toBe(false);
    expect(layout.widthScale).toBe(1);
    expect(layout.heightScale).toBe(1);
    expect(layout.contentMaxWidth).toBe(430);
    expect(layout.contentPadding).toBe(22);
    expect(layout.gridColumns).toBe(2);
    expect(layout.topBarHeight).toBe(44);
    expect(layout.buttonHeight).toBe(50);
    expect(layout.tabBarHeight).toBe(74);
    expect(layout.sectionGap).toBe(16);
  });

  it('430×932 大屏手机不放大到平板尺寸', () => {
    const layout = getResponsiveLayout(430, 932);

    expect(layout.isTablet).toBe(false);
    expect(layout.widthScale).toBeLessThanOrEqual(1.08);
    expect(layout.contentMaxWidth).toBe(430);
    expect(layout.gridColumns).toBe(2);
  });

  it('768×1024 平板竖屏使用 3 列内容网格', () => {
    const layout = getResponsiveLayout(768, 1024);

    expect(layout.isTablet).toBe(true);
    expect(layout.isLandscape).toBe(false);
    expect(layout.gridColumns).toBe(3);
    expect(layout.contentMaxWidth).toBe(704);
    expect(layout.contentPadding).toBe(32);
    expect(layout.gridGap).toBe(18);
    expect(layout.widthScale).toBe(1.08);
    expect(layout.fontScale).toBe(1.06);
  });

  it('1024×768 平板横屏使用 4 列并扩大内容宽度', () => {
    const layout = getResponsiveLayout(1024, 768);

    expect(layout.isTablet).toBe(true);
    expect(layout.isLandscape).toBe(true);
    expect(layout.gridColumns).toBe(4);
    expect(layout.contentMaxWidth).toBe(928);
    expect(layout.contentPadding).toBe(40);
    expect(layout.gridGap).toBe(18);
  });

  it('1366×1024 超大平板横屏内容最大宽度封顶 960', () => {
    const layout = getResponsiveLayout(1366, 1024);

    expect(layout.isTablet).toBe(true);
    expect(layout.isLandscape).toBe(true);
    expect(layout.contentMaxWidth).toBe(960);
    expect(layout.gridColumns).toBe(4);
  });

  it('短边 600 是平板断点边界', () => {
    expect(TABLET_MIN_SHORT_SIDE).toBe(600);
    expect(
      getResponsiveLayout(599, 960).isTablet,
    ).toBe(false);
    expect(
      getResponsiveLayout(600, 960).isTablet,
    ).toBe(true);
  });

  it('同一平板旋转后布局指标正确切换', () => {
    const portrait = getResponsiveLayout(768, 1024);
    const landscape = getResponsiveLayout(1024, 768);

    expect(portrait.isTablet).toBe(true);
    expect(landscape.isTablet).toBe(true);
    expect(portrait.isLandscape).toBe(false);
    expect(landscape.isLandscape).toBe(true);
    expect(portrait.gridColumns).toBeLessThan(
      landscape.gridColumns,
    );
    expect(portrait.gridGap).toBe(landscape.gridGap);
  });

  it('所有手机与平板尺寸下布局指标均为有限数值', () => {
    const sizes = [
      [320, 568],
      [360, 740],
      [390, 844],
      [430, 932],
      [768, 1024],
      [1024, 768],
      [1366, 1024],
    ];

    sizes.forEach(([width, height]) => {
      const layout = getResponsiveLayout(
        width,
        height,
      );
      const numericValues = Object.values(
        layout,
      ).filter(
        (value): value is number =>
          typeof value === 'number',
      );

      expect(numericValues.length).toBeGreaterThan(
        0,
      );
      numericValues.forEach((value) => {
        expect(Number.isFinite(value)).toBe(true);
      });
      expect(layout.contentMaxWidth).toBeGreaterThanOrEqual(
        320,
      );
      expect([2, 3, 4]).toContain(
        layout.gridColumns,
      );
    });
  });
});

describe('Android 画笔压力与速度换算回归', () => {
  it('normalizePressure 处理正常值与异常值', () => {
    expect(normalizePressure(0.4)).toBe(0.4);
    expect(normalizePressure(-1)).toBe(0);
    expect(normalizePressure(2)).toBe(1);
    expect(normalizePressure(Number.NaN)).toBe(
      0.5,
    );
    expect(
      normalizePressure(
        Number.POSITIVE_INFINITY,
        0.7,
      ),
    ).toBe(0.7);
  });

  it('smoothPressure 做 EMA 平滑并夹紧到 0..1', () => {
    expect(smoothPressure(undefined, 0.6)).toBe(
      0.6,
    );
    expect(
      smoothPressure(0.2, 0.6, 0.5),
    ).toBeCloseTo(0.4, 5);
    expect(
      smoothPressure(0.2, 0.8),
    ).toBeCloseTo(0.41, 5);
    expect(smoothPressure(0.9, 2)).toBeCloseTo(
      0.935,
      5,
    );
    expect(smoothPressure(0.1, -1)).toBeCloseTo(
      0.065,
      5,
    );
  });

  it('getVelocityFactor 满足慢粗快细与边界夹紧', () => {
    expect(getVelocityFactor(0)).toBe(1.25);
    expect(getVelocityFactor(0.5)).toBeCloseTo(
      0.95,
      5,
    );
    expect(getVelocityFactor(100)).toBe(0.55);
    expect(getVelocityFactor(Number.NaN)).toBe(
      1.25,
    );

    const speeds = [0, 0.25, 0.5, 0.8, 1.2, 2];
    const factors = speeds.map((speed) =>
      getVelocityFactor(speed),
    );

    for (let i = 1; i < factors.length; i++) {
      expect(factors[i]).toBeLessThanOrEqual(
        factors[i - 1],
      );
    }
  });

  it('速度压力与宽度倍率往返一致', () => {
    const speed = 0.5;
    const factor = getVelocityFactor(speed);
    const pressure =
      getVelocityPressure(speed);

    expect(
      getWidthFactorFromPressure(
        pressure,
        'velocity',
      ),
    ).toBeCloseTo(factor, 6);
    expect(
      velocityFactorToPressure(factor),
    ).toBeCloseTo(pressure, 6);
    expect(velocityFactorToPressure(-5)).toBe(0);
    expect(velocityFactorToPressure(5)).toBe(1);
  });

  it('默认速度压力对应基础宽度倍率 1', () => {
    expect(
      getWidthFactorFromPressure(
        VELOCITY_DEFAULT_PRESSURE,
        'velocity',
      ),
    ).toBeCloseTo(1, 6);
  });

  it('手写笔压力线性映射到 0.3~1.6 宽度倍率', () => {
    expect(
      getWidthFactorFromPressure(0, 'stylus'),
    ).toBeCloseTo(0.3, 6);
    expect(
      getWidthFactorFromPressure(0.5, 'stylus'),
    ).toBeCloseTo(0.95, 6);
    expect(
      getWidthFactorFromPressure(1, 'stylus'),
    ).toBeCloseTo(1.6, 6);
    expect(
      getWidthFactorFromPressure(-2, 'stylus'),
    ).toBeCloseTo(0.3, 6);
    expect(
      getWidthFactorFromPressure(2, 'stylus'),
    ).toBeCloseTo(1.6, 6);
  });

  it('手指与手写笔倍率范围不同且压力越大越粗', () => {
    expect(
      getWidthFactorFromPressure(0, 'velocity'),
    ).toBeCloseTo(0.55, 6);
    expect(
      getWidthFactorFromPressure(1, 'velocity'),
    ).toBeCloseTo(1.25, 6);

    const samples = [0, 0.25, 0.5, 0.75, 1];
    const stylusFactors = samples.map((pressure) =>
      getWidthFactorFromPressure(
        pressure,
        'stylus',
      ),
    );

    for (
      let i = 1;
      i < stylusFactors.length;
      i++
    ) {
      expect(
        stylusFactors[i],
      ).toBeGreaterThan(
        stylusFactors[i - 1],
      );
    }
  });

  it('旧笔迹无压力或 none 模式时保持等比宽度', () => {
    expect(
      getWidthFactorFromPressure(
        undefined,
        'stylus',
      ),
    ).toBe(1);
    expect(
      getWidthFactorFromPressure(0.5, undefined),
    ).toBe(1);
    expect(
      getWidthFactorFromPressure(0.5, 'none'),
    ).toBe(1);
    expect(
      getWidthFactorFromPressure(
        Number.NaN,
        'stylus',
      ),
    ).toBe(1);
  });
});

describe('多画笔目录与压力范围回归', () => {
  it('提供 7 种画笔且 id 唯一、字段合法', () => {
    expect(brushCatalog).toHaveLength(7);

    const ids = brushCatalog.map(
      (preset) => preset.id,
    );

    expect(new Set(ids).size).toBe(7);
    expect(ids).toEqual(
      expect.arrayContaining([
        'pen',
        'pencil',
        'watercolor',
        'marker',
        'inkBrush',
        'crayon',
        'airbrush',
      ]),
    );

    brushCatalog.forEach((preset) => {
      expect(preset.name.length).toBeGreaterThan(0);
      expect(preset.description.length).toBeGreaterThan(
        0,
      );
      expect(preset.widthScale).toBeGreaterThan(0);
      expect(preset.opacity).toBeGreaterThan(0);
      expect(preset.opacity).toBeLessThanOrEqual(1);
      expect(preset.stylusRange[0]).toBeLessThanOrEqual(
        preset.stylusRange[1],
      );
      expect(preset.velocityRange[0]).toBeLessThanOrEqual(
        preset.velocityRange[1],
      );
      expect(
        [
          'pen',
          'pencil',
          'watercolor',
          'marker',
          'fountainPen',
          'crayon',
        ],
      ).toContain(preset.iosInkType);
    });
  });

  it('未知或缺失画笔类型回退到线稿笔', () => {
    expect(getBrushPreset(undefined).id).toBe(
      'pen',
    );
    expect(getBrushPreset(null).id).toBe('pen');
    expect(getBrushPreset('unknown').id).toBe(
      'pen',
    );
    expect(isBrushType('watercolor')).toBe(true);
    expect(isBrushType('unknown')).toBe(false);
  });

  it('各画笔压力倍率按自身范围映射', () => {
    expect(
      getWidthFactorFromPressure(
        0,
        'stylus',
        'inkBrush',
      ),
    ).toBeCloseTo(0.15, 6);
    expect(
      getWidthFactorFromPressure(
        1,
        'stylus',
        'inkBrush',
      ),
    ).toBeCloseTo(2, 6);
    expect(
      getWidthFactorFromPressure(
        0,
        'stylus',
        'watercolor',
      ),
    ).toBeCloseTo(0.75, 6);
    expect(
      getWidthFactorFromPressure(
        1,
        'stylus',
        'watercolor',
      ),
    ).toBeCloseTo(1.35, 6);
    expect(
      getWidthFactorFromPressure(
        0,
        'velocity',
        'pencil',
      ),
    ).toBeCloseTo(0.7, 6);
    expect(
      getWidthFactorFromPressure(
        1,
        'velocity',
        'pencil',
      ),
    ).toBeCloseTo(1.15, 6);
  });

  it('马克笔不响应压力，始终返回固定倍率 1', () => {
    expect(
      getWidthFactorFromPressure(
        0,
        'stylus',
        'marker',
      ),
    ).toBe(1);
    expect(
      getWidthFactorFromPressure(
        1,
        'velocity',
        'marker',
      ),
    ).toBe(1);
    expect(
      getDefaultVelocityPressure('marker'),
    ).toBe(0.5);
  });

  it('各画笔默认速度压力都能还原基础宽度倍率 1', () => {
    brushCatalog.forEach((preset) => {
      const pressure =
        getDefaultVelocityPressure(preset.id);
      const factor =
        getWidthFactorFromPressure(
          pressure,
          'velocity',
          preset.id,
        );

      if (preset.usesPressure) {
        expect(factor).toBeCloseTo(1, 5);
      } else {
        expect(factor).toBe(1);
      }
    });
  });
});

describe('Android 多画笔质感渲染回归', () => {
  const baseStroke: BrushRenderStroke = {
    id: 'brush-test',
    color: '#18B7AA',
    width: 8,
    points: [
      { x: 10, y: 20, pressure: 0.2 },
      { x: 30, y: 20, pressure: 0.5 },
      { x: 50, y: 30, pressure: 0.8 },
    ],
    pressureMode: 'stylus',
  };

  function makeStroke(
    brushType: string,
    overrides: Partial<BrushRenderStroke> = {},
  ): BrushRenderStroke {
    return {
      ...baseStroke,
      brushType,
      ...overrides,
    };
  }

  it('旧笔迹缺少 brushType 时按线稿笔渲染', () => {
    const legacy = makeStroke('');
    const pen = makeStroke('pen');

    expect(buildBrushPrimitives(legacy)).toEqual(
      buildBrushPrimitives(pen),
    );
  });

  it('无压力旧笔迹渲染为单条等宽 Path', () => {
    const primitives = buildBrushPrimitives({
      ...baseStroke,
      brushType: 'pen',
      pressureMode: undefined,
      points: [
        { x: 0, y: 0 },
        { x: 20, y: 20 },
      ],
    });

    expect(primitives).toHaveLength(1);
    expect(primitives[0].kind).toBe('path');

    if (primitives[0].kind === 'path') {
      expect(primitives[0].strokeWidth).toBe(
        8,
      );
      expect(primitives[0].opacity).toBe(1);
    }
  });

  it('马克笔忽略压力变化，生成等宽路径与高光层', () => {
    const primitives = buildBrushPrimitives(
      makeStroke('marker'),
    );
    const paths = primitives.filter(
      (item) => item.kind === 'path',
    );
    const ribbons = primitives.filter(
      (item) => item.kind === 'ribbon',
    );

    expect(paths).toHaveLength(1);
    expect(ribbons).toHaveLength(1);

    if (paths[0].kind === 'path') {
      expect(paths[0].strokeWidth).toBe(
        8,
      );
      expect(paths[0].opacity).toBeCloseTo(
        0.72,
        6,
      );
    }

    if (ribbons[0].kind === 'ribbon') {
      expect(ribbons[0].fill).toBe(
        mixHexColor('#18B7AA', 'white', 0.35),
      );
      expect(ribbons[0].opacity).toBeCloseTo(
        0.2,
        6,
      );
    }
  });

  it('水彩生成多层半透明路径与晕染点', () => {
    const primitives = buildBrushPrimitives(
      makeStroke('watercolor'),
    );
    const ribbons = primitives.filter(
      (item) => item.kind === 'ribbon',
    );
    const blots = primitives.filter(
      (item) => item.kind === 'circle',
    );

    expect(ribbons.length).toBeGreaterThanOrEqual(
      3,
    );
    expect(blots.length).toBeGreaterThan(0);
    primitives.forEach((item) => {
      if (item.kind === 'image') {
        return;
      }

      expect(item.opacity).toBeGreaterThan(0);
      expect(item.opacity).toBeLessThanOrEqual(1);
    });
    blots.forEach((item) => {
      if (item.kind === 'circle') {
        expect(item.r).toBeGreaterThanOrEqual(
          1.2,
        );
      }
    });
  });

  it('彩铅输出单张纸纹贴图，不再叠加深色圆点', () => {
    const first = buildBrushPrimitives(
      makeStroke('pencil'),
    );
    const second = buildBrushPrimitives(
      makeStroke('pencil'),
    );

    expect(first).toHaveLength(1);
    expect(first[0].kind).toBe('image');

    if (first[0].kind === 'image') {
      expect(
        first[0].href.startsWith(
          'data:image/png;base64,',
        ),
      ).toBe(true);
      expect(first[0].width).toBeGreaterThan(0);
      expect(first[0].height).toBeGreaterThan(0);
    }

    expect(first).toEqual(second);
    expect(
      first.some(
        (item) =>
          item.kind === 'circle' ||
          item.kind === 'ribbon',
      ),
    ).toBe(false);
  });

  it('蜡笔包含虚线粗糙层与颗粒', () => {
    const primitives = buildBrushPrimitives(
      makeStroke('crayon'),
    );

    expect(
      primitives.some(
        (item) =>
          item.kind === 'path' &&
          Boolean(item.strokeDasharray),
      ),
    ).toBe(true);
    expect(
      primitives.some(
        (item) => item.kind === 'circle',
      ),
    ).toBe(true);
  });

  it('毛笔首尾收笔并保持宽度合法', () => {
    const primitives = buildBrushPrimitives(
      makeStroke('inkBrush'),
    );

    expect(primitives).toHaveLength(1);
    expect(primitives[0].kind).toBe('ribbon');

    if (primitives[0].kind === 'ribbon') {
      expect(primitives[0].d.startsWith('M ')).toBe(
        true,
      );
      expect(primitives[0].d.endsWith(' Z')).toBe(
        true,
      );
      const numbers =
        primitives[0].d.match(/-?\d+(\.\d+)?/g) ??
        [];

      expect(numbers.length).toBeGreaterThan(0);
      numbers.forEach((value) => {
        expect(Number.isFinite(Number(value))).toBe(
          true,
        );
      });
    }
  });

  it('柔雾喷枪生成多层柔和路径与雾化点', () => {
    const primitives = buildBrushPrimitives(
      makeStroke('airbrush'),
    );
    const ribbons = primitives.filter(
      (item) => item.kind === 'ribbon',
    );
    const mist = primitives.filter(
      (item) => item.kind === 'circle',
    );

    expect(ribbons.length).toBeGreaterThanOrEqual(
      4,
    );
    expect(mist.length).toBeGreaterThan(0);
    primitives.forEach((item) => {
      if (item.kind === 'image') {
        return;
      }

      expect(item.opacity).toBeLessThanOrEqual(
        0.2,
      );
    });
    mist.forEach((item) => {
      if (item.kind === 'circle') {
        expect(item.r).toBeGreaterThanOrEqual(
          1.5,
        );
      }
    });
  });

  it('蜡笔颗粒半径不低于可见阈值且与主线有对比', () => {
    const circles = buildBrushPrimitives(
      makeStroke('crayon'),
    ).filter((item) => item.kind === 'circle');

    expect(circles.length).toBeGreaterThan(0);
    circles.forEach((item) => {
      if (item.kind === 'circle') {
        expect(item.r).toBeGreaterThanOrEqual(
          0.65,
        );
        expect(item.fill).not.toBe('#18B7AA');
      }
    });
  });

  it('彩铅按弧长推进 stamp，结果不受输入点数量影响', () => {
    const sparsePoints = Array.from(
      { length: 8 },
      (_, index) => ({
        x: (index * 200) / 7,
        y: 20,
        pressure: 0.6,
      }),
    );
    const densePoints = Array.from(
      { length: 81 },
      (_, index) => ({
        x: (index * 200) / 80,
        y: 20,
        pressure: 0.6,
      }),
    );
    const render = (points: typeof sparsePoints) =>
      buildPencilTexturePixels([
        makeStroke('pencil', {
          points,
          pressureMode: 'velocity',
        }),
      ]);
    const sparse = render(sparsePoints);
    const dense = render(densePoints);

    expect(sparse).not.toBeNull();
    expect(dense).not.toBeNull();

    if (sparse && dense) {
      expect(sparse.widthPx).toBe(
        dense.widthPx,
      );
      expect(sparse.heightPx).toBe(
        dense.heightPx,
      );

      let different = 0;

      for (
        let index = 0;
        index < sparse.rgba.length;
        index += 4
      ) {
        if (
          Math.abs(
            sparse.rgba[index + 3] -
              dense.rgba[index + 3],
          ) > 12
        ) {
          different++;
        }
      }

      expect(
        different / (sparse.rgba.length / 4),
      ).toBeLessThan(0.02);
    }
  });

  it('蜡笔虚线层为单条连续路径且虚线间隔随笔宽缩放', () => {
    const getDashed = (width: number) =>
      buildBrushPrimitives(
        makeStroke('crayon', { width }),
      ).filter(
        (item) =>
          item.kind === 'path' &&
          Boolean(item.strokeDasharray),
      );
    const narrow = getDashed(4);
    const wide = getDashed(12);

    expect(narrow).toHaveLength(1);
    expect(wide).toHaveLength(1);

    if (
      narrow[0].kind === 'path' &&
      wide[0].kind === 'path'
    ) {
      expect(narrow[0].strokeDasharray).toBe(
        '2 3',
      );
      expect(wide[0].strokeDasharray).toBe(
        '6 9',
      );
    }
  });

  it('带压力笔迹只生成单个 ribbon，不再逐段拆分', () => {
    const points = Array.from(
      { length: 60 },
      (_, index) => ({
        x: index * 3,
        y: 20 + Math.sin(index / 5) * 6,
        pressure: 0.5,
      }),
    );
    const pen = buildBrushPrimitives(
      makeStroke('pen', {
        points,
        pressureMode: 'stylus',
      }),
    );
    const pencil = buildBrushPrimitives(
      makeStroke('pencil', {
        points,
        pressureMode: 'stylus',
      }),
    );

    expect(pen).toHaveLength(1);
    expect(pen[0].kind).toBe('ribbon');
    expect(pencil).toHaveLength(1);
    expect(pencil[0].kind).toBe('image');
  });

  it('mixHexColor 支持混色、边界与非法输入回退', () => {
    expect(
      mixHexColor('#FFFFFF', 'black', 0.5),
    ).toBe('#808080');
    expect(
      mixHexColor('#000', 'white', 1),
    ).toBe('#FFFFFF');
    expect(
      mixHexColor('#18B7AA', 'black', 0),
    ).toBe('#18B7AA');
    expect(
      mixHexColor('#18B7AA', 'black', 5),
    ).toBe('#000000');
    expect(
      mixHexColor('not-a-color', 'black', 0.5),
    ).toBe('not-a-color');
  });

  it('resampleBrushPoints 按弧长等距采样并保留端点', () => {
    const samples = resampleBrushPoints(
      [
        { x: 0, y: 0, pressure: 0 },
        { x: 10, y: 0, pressure: 1 },
      ],
      5,
    );

    expect(samples.map((point) => point.x)).toEqual(
      [0, 5, 10],
    );
    expect(samples[1].pressure).toBeCloseTo(
      0.5,
      5,
    );
  });

  it('单点笔迹生成圆形，空笔迹安全返回空数组', () => {
    const singlePoint = buildBrushPrimitives(
      makeStroke('pen', {
        points: [
          { x: 12, y: 18, pressure: 0.6 },
        ],
      }),
    );
    const emptyStroke = buildBrushPrimitives(
      makeStroke('pen', {
        points: [],
      }),
    );

    expect(singlePoint).toHaveLength(1);
    expect(singlePoint[0].kind).toBe('circle');
    expect(emptyStroke).toEqual([]);
    expect(
      countBrushPrimitives(makeStroke('pencil')),
    ).toBe(
      buildBrushPrimitives(
        makeStroke('pencil'),
      ).length,
    );
  });

  it('所有画笔对示例笔迹都能生成合法渲染元素', () => {
    brushCatalog.forEach((preset) => {
      const primitives = buildBrushPrimitives(
        makeStroke(preset.id),
      );

      expect(primitives.length).toBeGreaterThan(
        0,
      );
      primitives.forEach((item) => {
        if (item.kind === 'image') {
          expect(item.width).toBeGreaterThan(0);
          expect(item.height).toBeGreaterThan(0);
          expect(
            item.href.startsWith(
              'data:image/png;base64,',
            ),
          ).toBe(true);
          return;
        }

        expect(item.opacity).toBeGreaterThan(0);
        expect(item.opacity).toBeLessThanOrEqual(1);

        if (item.kind === 'path') {
          expect(
            Number.isFinite(item.strokeWidth),
          ).toBe(true);
          expect(item.strokeWidth).toBeGreaterThan(
            0,
          );
        } else if (item.kind === 'circle') {
          expect(item.r).toBeGreaterThanOrEqual(
            0.6,
          );
        } else {
          expect(item.d.startsWith('M ')).toBe(true);
        }
      });
    });
  });
});

describe('登录页横屏与平板布局回归', () => {
  it('宽屏下按实际容器宽度留白，登录表单不会被压扁', () => {
    const cases = [
      {
        layout: getResponsiveLayout(914, 411),
        minInnerWidth: 300,
      },
      {
        layout: getResponsiveLayout(1280, 800),
        minInnerWidth: 420,
      },
    ];

    cases.forEach(({ layout, minInnerWidth }) => {
      const content = StyleSheet.flatten(
        createLoginStyles(layout).content,
      );
      const containerWidth = Math.min(
        layout.width,
        layout.contentMaxWidth,
      );
      const horizontalPadding = Number(
        content.paddingHorizontal ?? 0,
      );
      const innerWidth =
        containerWidth - horizontalPadding * 2;

      expect(innerWidth).toBeGreaterThanOrEqual(
        minInnerWidth,
      );
      expect(innerWidth).toBeLessThanOrEqual(460);
    });
  });
});

describe('彩铅纸纹阈值渲染回归', () => {
  const PENCIL_COLOR = '#3F6FD8';

  const makePencil = (
    overrides: Partial<BrushRenderStroke> = {},
  ): BrushRenderStroke => ({
    id: 'pencil-paper-test',
    color: PENCIL_COLOR,
    width: 8,
    pressureMode: 'stylus',
    points: [
      { x: 40, y: 40, pressure: 0.6 },
      { x: 140, y: 40, pressure: 0.6 },
    ],
    brushType: 'pencil',
    ...overrides,
  });

  const getBandStats = (
    pixels: NonNullable<
      ReturnType<typeof buildPencilTexturePixels>
    >,
    topDp: number,
    bottomDp: number,
  ) => {
    const scale = PENCIL_TEXELS_PER_DP;
    const startY = Math.max(
      0,
      Math.ceil((topDp - pixels.originY) * scale),
    );
    const endY = Math.min(
      pixels.heightPx - 1,
      Math.floor((bottomDp - pixels.originY) * scale),
    );
    let total = 0;
    let colored = 0;
    let holes = 0;
    let inkSum = 0;

    for (let y = startY; y <= endY; y++) {
      for (let x = 0; x < pixels.widthPx; x++) {
        const alpha =
          pixels.rgba[(y * pixels.widthPx + x) * 4 + 3];
        total++;
        inkSum += alpha;

        if (alpha > 8) {
          colored++;
        } else {
          holes++;
        }
      }
    }

    return {
      total,
      coloredRatio: colored / total,
      holeRatio: holes / total,
      inkSum,
    };
  };

  it('纸纹固定在画布坐标上且连续可复现', () => {
    expect(samplePencilPaper(12.34, 56.78)).toBe(
      samplePencilPaper(12.34, 56.78),
    );

    let min = 1;
    let max = 0;
    let sum = 0;
    let sumSq = 0;
    let count = 0;

    for (let gy = 0; gy < 40; gy++) {
      for (let gx = 0; gx < 40; gx++) {
        const value = samplePencilPaper(
          gx * 0.37,
          gy * 0.41,
        );

        min = Math.min(min, value);
        max = Math.max(max, value);
        sum += value;
        sumSq += value * value;
        count++;
      }
    }

    expect(min).toBeGreaterThanOrEqual(0.02);
    expect(max).toBeLessThanOrEqual(
      1 - PENCIL_PAPER_SOFTNESS + 0.0001,
    );

    const variance = sumSq / count - (sum / count) ** 2;

    expect(Math.sqrt(variance)).toBeGreaterThan(0.05);
  });

  it('采样网格对齐全局画布坐标，不随笔触包围盒偏移', () => {
    const gridA = buildPencilCoverageGrid([
      makePencil(),
    ]);
    const gridB = buildPencilCoverageGrid([
      makePencil({
        id: 'pencil-paper-test-b',
        points: [
          { x: 40.3, y: 40, pressure: 0.6 },
          { x: 140, y: 40, pressure: 0.6 },
        ],
      }),
    ]);

    expect(gridA).not.toBeNull();
    expect(gridB).not.toBeNull();

    [gridA, gridB].forEach((grid) => {
      if (!grid) {
        return;
      }

      const texelX =
        grid.originX * PENCIL_TEXELS_PER_DP + 0.5;
      const texelY =
        grid.originY * PENCIL_TEXELS_PER_DP + 0.5;

      expect(
        Math.abs(texelX - Math.round(texelX)) -
          0.5,
      ).toBeCloseTo(0, 6);
      expect(
        Math.abs(texelY - Math.round(texelY)) -
          0.5,
      ).toBeCloseTo(0, 6);
    });
  });

  it('轻压单遍稀疏露白，笔压同时控制半径与流量', () => {
    const light = buildPencilTexturePixels([
      makePencil({
        id: 'pencil-light',
        points: [
          { x: 40, y: 40, pressure: 0.1 },
          { x: 140, y: 40, pressure: 0.1 },
        ],
      }),
    ]);
    const heavy = buildPencilTexturePixels([
      makePencil({
        id: 'pencil-heavy',
        points: [
          { x: 40, y: 40, pressure: 0.92 },
          { x: 140, y: 40, pressure: 0.92 },
        ],
      }),
    ]);

    expect(light).not.toBeNull();
    expect(heavy).not.toBeNull();

    if (light && heavy) {
      const lightStats = getBandStats(light, 38, 42);
      const heavyStats = getBandStats(
        heavy,
        36,
        44,
      );

      expect(lightStats.holeRatio).toBeGreaterThan(
        0.45,
      );
      expect(heavyStats.coloredRatio).toBeGreaterThan(
        lightStats.coloredRatio,
      );
      expect(heavyStats.inkSum).toBeGreaterThan(
        lightStats.inkSum * 1.8,
      );
      expect(heavy.heightPx).toBeGreaterThan(
        light.heightPx,
      );

      for (
        let index = 0;
        index < heavy.rgba.length;
        index += 4
      ) {
        if (heavy.rgba[index + 3] === 0) {
          continue;
        }

        expect(heavy.rgba[index]).toBeGreaterThanOrEqual(
          55,
        );
        expect(
          heavy.rgba[index + 1],
        ).toBeGreaterThanOrEqual(97);
        expect(
          heavy.rgba[index + 2],
        ).toBeGreaterThanOrEqual(190);
      }
    }
  });

  it('纸纹空隙完全透明露白，不产生深色圆点', () => {
    const pixels = buildPencilTexturePixels([
      makePencil(),
    ]);

    expect(pixels).not.toBeNull();

    if (!pixels) {
      return;
    }

    const stats = getBandStats(pixels, 39, 41);
    let transparentPixels = 0;

    for (
      let index = 0;
      index < pixels.rgba.length;
      index += 4
    ) {
      if (pixels.rgba[index + 3] === 0) {
        transparentPixels++;
      }
    }

    expect(stats.holeRatio).toBeGreaterThan(0.2);
    expect(transparentPixels).toBeGreaterThan(0);
  });

  it('来回叠涂三遍交叠处明显加深且纸纹仍可见', () => {
    const single = buildPencilTexturePixels([
      makePencil(),
    ]);
    const multiPoints: BrushRenderStroke['points'] =
      [];

    for (let pass = 0; pass < 3; pass++) {
      for (let index = 0; index <= 20; index++) {
        const t =
          pass % 2 === 0
            ? index / 20
            : 1 - index / 20;

        multiPoints.push({
          x: 40 + t * 100,
          y: 40,
          pressure: 0.6,
        });
      }
    }

    const multi = buildPencilTexturePixels([
      makePencil({
        id: 'pencil-multi',
        points: multiPoints,
      }),
    ]);

    expect(single).not.toBeNull();
    expect(multi).not.toBeNull();

    if (single && multi) {
      const singleStats = getBandStats(
        single,
        39,
        41,
      );
      const multiStats = getBandStats(
        multi,
        39,
        41,
      );

      expect(multiStats.inkSum).toBeGreaterThan(
        singleStats.inkSum * 1.35,
      );
      expect(multiStats.holeRatio).toBeGreaterThan(
        0.03,
      );
      expect(multiStats.holeRatio).toBeLessThan(
        singleStats.holeRatio,
      );
    }
  });

  it('同组多遍同色笔触共享覆盖度并保持确定性', () => {
    const first = buildPencilTexturePixels([
      makePencil({ id: 'pencil-finish-1' }),
    ]);
    const stacked = buildPencilTexturePixels([
      makePencil({ id: 'pencil-finish-1' }),
      makePencil({ id: 'pencil-finish-2' }),
    ]);
    const repeated = buildPencilTexturePixels([
      makePencil({ id: 'pencil-finish-1' }),
      makePencil({ id: 'pencil-finish-2' }),
    ]);

    expect(first).not.toBeNull();
    expect(stacked).not.toBeNull();

    if (first && stacked) {
      expect(
        getBandStats(stacked, 39, 41).inkSum,
      ).toBeGreaterThan(
        getBandStats(first, 39, 41).inkSum * 1.3,
      );
      expect(stacked.rgba).toEqual(
        repeated?.rgba,
      );
    }
  });
});

describe('Android 新旧笔迹数据兼容回归', () => {
  const baseStrokes: AndroidStroke[] = [
    {
      color: '#18B7AA',
      width: 6,
      points: [
        { x: 10, y: 10 },
        { x: 40, y: 10 },
      ],
    },
  ];

  it('analyzeAndroidStrokeColors 识别主色与色彩分组', () => {
    const analysis =
      analyzeAndroidStrokeColors(baseStrokes);

    expect(analysis).not.toBeNull();
    expect(analysis?.dominantColor).toBe(
      '#18B7AA',
    );
    expect(analysis?.dominantGroup).toBe(
      'cool',
    );
    expect(analysis?.palette[0].color).toBe(
      '#18B7AA',
    );
    expect(analysis?.palette[0].weight).toBe(1);
  });

  it('空笔迹与非法颜色返回 null', () => {
    expect(
      analyzeAndroidStrokeColors([]),
    ).toBeNull();
    expect(
      analyzeAndroidStrokeColors([
        {
          color: 'not-a-color',
          width: 6,
          points: [{ x: 0, y: 0 }],
        },
      ]),
    ).toBeNull();
  });

  it('带 pressure、pressureMode 与 brushType 的新笔迹不影响色彩分析', () => {
    const pressureStrokes = [
      {
        color: '#18B7AA',
        width: 6,
        pressureMode: 'stylus',
        brushType: 'watercolor',
        points: [
          {
            x: 10,
            y: 10,
            pressure: 0.2,
          },
          {
            x: 40,
            y: 10,
            pressure: 0.8,
          },
        ],
      },
    ] as unknown as AndroidStroke[];

    expect(
      analyzeAndroidStrokeColors(
        pressureStrokes,
      ),
    ).toEqual(
      analyzeAndroidStrokeColors(baseStrokes),
    );
  });

  it('analyzeLegacyAndroidDrawing 兼容含压力字段的 v2 数据', () => {
    const payload = JSON.stringify({
      platform: 'android-svg-v2',
      version: 2,
      strokes: [
        {
          id: 'stroke-1',
          color: '#18B7AA',
          width: 6,
          pressureMode: 'velocity',
          points: [
            {
              x: 10,
              y: 10,
              pressure: 0.4,
            },
            {
              x: 40,
              y: 10,
              pressure: 0.7,
            },
          ],
        },
      ],
    });

    const analysis =
      analyzeLegacyAndroidDrawing(payload);

    expect(analysis).not.toBeNull();
    expect(analysis?.dominantColor).toBe(
      '#18B7AA',
    );
  });

  it('analyzeLegacyAndroidDrawing 对非法数据安全返回 null', () => {
    expect(
      analyzeLegacyAndroidDrawing('{bad-json'),
    ).toBeNull();
    expect(
      analyzeLegacyAndroidDrawing(''),
    ).toBeNull();
    expect(
      analyzeLegacyAndroidDrawing(
        JSON.stringify({
          platform: 'other-platform',
          strokes: baseStrokes,
        }),
      ),
    ).toBeNull();
    expect(
      analyzeLegacyAndroidDrawing(
        JSON.stringify({
          platform: 'android-svg-v2',
          strokes: [],
        }),
      ),
    ).toBeNull();
  });

  it('保存 payload 序列化后保留基础宽度与逐点压力', () => {
    const payload = {
      platform: 'android-svg-v2',
      version: 2,
      strokes: [
        {
          id: 'stroke-2',
          color: '#36A3FF',
          width: 9,
          pressureMode: 'stylus',
          brushType: 'pencil',
          points: [
            {
              x: 1.5,
              y: 2.5,
              pressure: 0.35,
            },
            {
              x: 8,
              y: 9,
              pressure: 0.9,
            },
          ],
        },
      ],
    };

    const parsed = JSON.parse(
      JSON.stringify(payload),
    );

    expect(parsed.platform).toBe(
      'android-svg-v2',
    );
    expect(parsed.version).toBe(2);
    expect(parsed.strokes[0].width).toBe(9);
    expect(parsed.strokes[0].pressureMode).toBe(
      'stylus',
    );
    expect(parsed.strokes[0].brushType).toBe(
      'pencil',
    );
    expect(
      parsed.strokes[0].points[0].pressure,
    ).toBe(0.35);
    expect(
      parsed.strokes[0].points[1].pressure,
    ).toBe(0.9);
  });
});

describe('原生压感模块 JS 边界回归', () => {
  afterEach(() => {
    jest.resetModules();
    jest.dontMock('react-native');
    jest.dontMock('expo-modules-core');
  });

  it('Android 且原生视图可用时启用模块', () => {
    jest.resetModules();
    const fakeView = () => null;
    const requireNativeViewManager =
      jest.fn(() => fakeView);

    jest.doMock('react-native', () => ({
      Platform: { OS: 'android' },
    }));
    jest.doMock('expo-modules-core', () => ({
      requireNativeViewManager,
    }));

    const stylusModule = require('../../modules/expo-stylus-input');

    expect(
      requireNativeViewManager,
    ).toHaveBeenCalledWith(
      'ExpoStylusInputModule',
    );
    expect(stylusModule.isAvailable).toBe(true);
    expect(
      stylusModule.StylusInputView,
    ).toBeDefined();
  });

  it('原生模块未编译时安全降级为不可用', () => {
    jest.resetModules();
    const requireNativeViewManager = jest.fn(
      () => {
        throw new Error(
          'Native view manager not found',
        );
      },
    );

    jest.doMock('react-native', () => ({
      Platform: { OS: 'android' },
    }));
    jest.doMock('expo-modules-core', () => ({
      requireNativeViewManager,
    }));

    let stylusModule: {
      isAvailable: boolean;
    } = { isAvailable: true };
    let loadError: unknown = null;

    try {
      stylusModule = require('../../modules/expo-stylus-input');
    } catch (error) {
      loadError = error;
    }

    expect(loadError).toBeNull();
    expect(stylusModule.isAvailable).toBe(
      false,
    );
  });

  it('非 Android 平台不请求原生视图且不可用', () => {
    jest.resetModules();
    const requireNativeViewManager = jest.fn();

    jest.doMock('react-native', () => ({
      Platform: { OS: 'ios' },
    }));
    jest.doMock('expo-modules-core', () => ({
      requireNativeViewManager,
    }));

    const stylusModule = require('../../modules/expo-stylus-input');

    expect(
      requireNativeViewManager,
    ).not.toHaveBeenCalled();
    expect(stylusModule.isAvailable).toBe(false);
  });
});

describe('平板适配与压感模块配置回归', () => {
  it('app.json 允许原生端旋转', () => {
    const appConfig = JSON.parse(
      readProjectFile('app.json'),
    );

    expect(appConfig.expo.orientation).toBe(
      'default',
    );
  });

  it('AndroidManifest 不再锁定竖屏', () => {
    const manifest = readProjectFile(
      'android/app/src/main/AndroidManifest.xml',
    );

    expect(manifest).not.toContain(
      'android:screenOrientation="portrait"',
    );
  });

  it('expo-stylus-input 声明 Android 模块并被依赖引用', () => {
    const moduleConfig = JSON.parse(
      readProjectFile(
        'modules/expo-stylus-input/expo-module.config.json',
      ),
    );
    const packageJson = JSON.parse(
      readProjectFile('package.json'),
    );

    expect(moduleConfig.platforms).toContain(
      'android',
    );
    expect(moduleConfig.android.modules).toContain(
      'expo.modules.stylusinput.ExpoStylusInputModule',
    );
    expect(
      packageJson.dependencies[
        'expo-stylus-input'
      ],
    ).toBe(
      'file:./modules/expo-stylus-input',
    );
  });
});

function createEmptyArtworkAnalysis(): SavedArtworkAnalysis {
  return {
    color: null,
    flowerLanguage: null,
    report: {
      creationStartedAt: null,
      creationEndedAt: null,
      durationSeconds: null,
      fillRatio: null,
      colorCount: null,
    },
    emotionCurve: null,
    emotion: null,
  };
}

function createArtworkColorAnalysis(
  colors: string[],
): SavedArtworkColorAnalysis {
  return {
    dominantGroup: 'soft',
    dominantColor: colors[0] ?? '#E39AA8',
    groups: {
      warm: 0,
      cool: 0,
      soft: 1,
      greenBlue: 0,
      neutral: 0,
    },
    palette: colors.map((color, index) => ({
      color,
      group: 'soft' as const,
      weight: 1 - index * 0.1,
    })),
  };
}

function createGardenArtwork(
  input: Partial<SavedArtwork> & {
    id: string;
    createdAt: number;
  },
): SavedArtwork {
  const { id, createdAt, ...overrides } = input;

  return {
    id,
    title: `作品-${id}`,
    drawingBase64: '',
    previewBase64: null,
    createdAt,
    updatedAt: createdAt,
    isFavorite: false,
    pattern: {
      id: `pattern-${id}`,
      name: `图案-${id}`,
      color: '#6FA8DC',
      difficulty: 'medium',
    },
    analysis: createEmptyArtworkAnalysis(),
    creationSession: null,
    folderPath: `mandala-artworks/${id}`,
    drawingPath: `mandala-artworks/${id}/drawing.base64`,
    previewPath: `mandala-artworks/${id}/preview.base64`,
    ...overrides,
  };
}

function createGardenArtworks(count: number) {
  return Array.from({ length: count }, (_value, index) =>
    createGardenArtwork({
      id: `work-${String(index).padStart(2, '0')}`,
      createdAt: 1_700_000_000_000 + index * 60_000,
    }),
  );
}

function createArtworkSession(
  overrides: Partial<CreationSession> = {},
): CreationSession {
  return {
    ...createCreationSession(1_700_000_000_000),
    ...overrides,
  };
}

describe('我的秘密花园布局与生长回归', () => {
  it('四页横滑顺序正确，默认停在时间页，向右滑可露出秘密花园', () => {
    expect(SECRET_GARDEN_PAGE_ORDER).toEqual([
      'secret',
      'time',
      'emotion',
      'color',
    ]);
    expect(SECRET_GARDEN_DEFAULT_TAB).toBe('time');

    const defaultIndex = getGardenPageIndex(
      SECRET_GARDEN_DEFAULT_TAB,
    );

    expect(defaultIndex).toBe(1);
    expect(getGardenPageIndex('secret')).toBe(defaultIndex - 1);
    expect(getGardenPageIndex('emotion')).toBe(2);
    expect(getGardenPageIndex('color')).toBe(3);
    expect(
      getGardenPageIndex('unknown' as GardenTab),
    ).toBe(defaultIndex);
  });

  it('高亮规格满足约 0.25 秒放大 16% 并轻微上浮', () => {
    expect(SECRET_GARDEN_FOCUS_DURATION_MS).toBe(250);
    expect(SECRET_GARDEN_FOCUS_SCALE).toBe(1.16);
    expect(SECRET_GARDEN_FOCUS_LIFT).toBe(6);
  });

  it('作品按创作时间升序种植，同时间按 id 稳定排序且不修改入参', () => {
    const artworks = [
      createGardenArtwork({
        id: 'c',
        createdAt: 300,
      }),
      createGardenArtwork({
        id: 'b',
        createdAt: 200,
      }),
      createGardenArtwork({
        id: 'a',
        createdAt: 100,
      }),
      createGardenArtwork({
        id: 'aa',
        createdAt: 200,
      }),
    ];
    const originalOrder = artworks.map((item) => item.id);
    const plan = buildSecretGardenPlan(artworks, {
      viewportWidth: 390,
      viewportHeight: 580,
    });

    expect(plan.orderedArtworks.map((item) => item.id)).toEqual([
      'a',
      'aa',
      'b',
      'c',
    ]);
    expect(artworks.map((item) => item.id)).toEqual(originalOrder);
    expect(plan.placements.map((item) => item.artworkIndex)).toEqual([
      0, 1, 2, 3,
    ]);
  });

  it('每 6 朵一片花圃，放满后自动开放下一片前沿花圃', () => {
    const expectedBeds: Array<[number, number]> = [
      [0, 1],
      [1, 1],
      [5, 1],
      [6, 2],
      [7, 2],
      [11, 2],
      [12, 3],
      [13, 3],
    ];

    for (const [count, beds] of expectedBeds) {
      const plan = buildSecretGardenPlan(
        createGardenArtworks(count),
        {
          viewportWidth: 390,
          viewportHeight: 580,
        },
      );

      expect(plan.metrics.bedCount).toBe(beds);
      expect(plan.metrics.frontierBedIndex).toBe(beds - 1);
      expect(plan.metrics.frontierIsEmpty).toBe(
        count > 0 && count % 6 === 0,
      );
      expect(plan.nextOpenSpot === null).toBe(
        !(count > 0 && count % 6 === 0),
      );
    }
  });

  it('空花园不预摆任何花朵，第一幅作品正好落在空状态种植位', () => {
    const viewport = {
      viewportWidth: 390,
      viewportHeight: 580,
    };
    const emptyPlan = buildSecretGardenPlan([], viewport);

    expect(emptyPlan.placements).toHaveLength(0);
    expect(emptyPlan.latestPlacement).toBeNull();
    expect(emptyPlan.metrics.bedCount).toBe(1);
    expect(emptyPlan.nextOpenSpot).toBeNull();
    expect(emptyPlan.emptySpot.bedIndex).toBe(0);
    expect(emptyPlan.emptySpot.slotIndex).toBe(0);

    const onePlan = buildSecretGardenPlan(
      createGardenArtworks(1),
      viewport,
    );
    const firstPlacement = onePlan.placements[0];

    expect(onePlan.placements).toHaveLength(1);
    expect(firstPlacement.centerX).toBeCloseTo(
      emptyPlan.emptySpot.centerX,
      6,
    );
    expect(firstPlacement.centerY).toBeCloseTo(
      emptyPlan.emptySpot.centerY,
      6,
    );
    expect(firstPlacement.size).toBeCloseTo(
      emptyPlan.emptySpot.size,
      6,
    );
  });

  it('追加作品不会改变任何已有花朵的位置与尺寸', () => {
    const viewport = {
      viewportWidth: 390,
      viewportHeight: 580,
    };
    const five = createGardenArtworks(5);
    const six = createGardenArtworks(6);
    const planBefore = buildSecretGardenPlan(five, viewport);
    const planAfter = buildSecretGardenPlan(six, viewport);

    for (let index = 0; index < five.length; index += 1) {
      const before = planBefore.placements[index];
      const after = planAfter.placements[index];

      expect(after.artwork.id).toBe(before.artwork.id);
      expect(after.bedIndex).toBe(before.bedIndex);
      expect(after.slotIndex).toBe(before.slotIndex);
      expect(after.centerX).toBeCloseTo(before.centerX, 6);
      expect(after.centerY).toBeCloseTo(before.centerY, 6);
      expect(after.size).toBeCloseTo(before.size, 6);
    }

    expect(planAfter.placements[5].bedIndex).toBe(0);
    expect(planAfter.metrics.bedCount).toBe(2);
    expect(planAfter.nextOpenSpot?.bedIndex).toBe(1);
  });

  it('手机与平板尺寸下布局有限、花朵不越界且最近花不会被卡片遮住', () => {
    const viewports = [
      { width: 360, height: 500 },
      { width: 390, height: 580 },
      { width: 430, height: 660 },
      { width: 704, height: 760 },
      { width: 928, height: 540 },
    ];

    for (const viewport of viewports) {
      for (const count of [1, 5, 7]) {
        const plan = buildSecretGardenPlan(
          createGardenArtworks(count),
          {
            viewportWidth: viewport.width,
            viewportHeight: viewport.height,
          },
        );
        const metrics = plan.metrics;
        const numericMetrics = [
          metrics.sceneWidth,
          metrics.sceneLeft,
          metrics.unit,
          metrics.bedHeight,
          metrics.contentHeight,
          metrics.maxScroll,
        ];

        for (const value of numericMetrics) {
          expect(Number.isFinite(value)).toBe(true);
        }

        expect(metrics.sceneWidth).toBeLessThanOrEqual(640);
        expect(metrics.unit).toBeGreaterThanOrEqual(0.82);
        expect(metrics.unit).toBeLessThanOrEqual(1.28);
        expect(metrics.maxScroll).toBeGreaterThanOrEqual(0);

        for (const placement of plan.placements) {
          expect(placement.centerX - placement.size / 2).toBeGreaterThanOrEqual(
            -0.5,
          );
          expect(placement.centerX + placement.size / 2).toBeLessThanOrEqual(
            metrics.sceneWidth + 0.5,
          );
          expect(placement.centerY).toBeGreaterThan(0);
          expect(placement.centerY).toBeLessThan(metrics.contentHeight);
        }

        const offset = getInitialScrollOffset(plan);
        const latest = plan.latestPlacement;

        if (latest) {
          const viewportY = latest.centerY - offset;

          expect(viewportY).toBeGreaterThanOrEqual(0);
          expect(viewportY).toBeLessThanOrEqual(
            metrics.viewportHeight * 0.7,
          );
          expect(
            viewportY + latest.size / 2,
          ).toBeLessThanOrEqual(metrics.viewportHeight * 0.9);
        }
      }
    }
  });

  it('默认定位到最近创作的花朵附近，并始终夹紧在 0 到 maxScroll', () => {
    const viewport = {
      viewportWidth: 390,
      viewportHeight: 580,
    };

    expect(
      getInitialScrollOffset(
        buildSecretGardenPlan([], viewport),
      ),
    ).toBe(0);
    expect(
      getInitialScrollOffset(
        buildSecretGardenPlan(
          createGardenArtworks(1),
          viewport,
        ),
      ),
    ).toBe(0);

    const sevenPlan = buildSecretGardenPlan(
      createGardenArtworks(7),
      viewport,
    );
    const sevenOffset = getInitialScrollOffset(sevenPlan);
    const latest = sevenPlan.latestPlacement;

    expect(sevenOffset).toBeGreaterThan(0);
    expect(latest).not.toBeNull();
    expect(
      latest!.centerY - sevenOffset,
    ).toBeCloseTo(viewport.viewportHeight * 0.5, 5);

    for (let count = 0; count <= 15; count += 1) {
      const plan = buildSecretGardenPlan(
        createGardenArtworks(count),
        viewport,
      );
      const offset = getInitialScrollOffset(plan);

      expect(offset).toBeGreaterThanOrEqual(0);
      expect(offset).toBeLessThanOrEqual(plan.metrics.maxScroll);
    }
  });

  it('手指坐标换算与命中测试：单朵命中、空处不命中、重叠取最近', () => {
    const viewport = {
      viewportWidth: 390,
      viewportHeight: 580,
    };
    const plan = buildSecretGardenPlan(
      createGardenArtworks(4),
      viewport,
    );
    const first = plan.placements[0];
    const radius = Math.max(first.size * 0.6, 22);

    expect(
      findFlowerAtContentPoint(
        plan.placements,
        first.centerX,
        first.centerY,
      )?.artwork.id,
    ).toBe(first.artwork.id);
    expect(
      findFlowerAtContentPoint(
        plan.placements,
        first.centerX + radius * 0.9,
        first.centerY,
      )?.artwork.id,
    ).toBe(first.artwork.id);
    expect(
      findFlowerAtContentPoint(
        plan.placements,
        first.centerX + radius * 1.05,
        first.centerY,
      ),
    ).toBeNull();
    expect(
      findFlowerAtContentPoint(
        plan.placements,
        plan.metrics.sceneWidth - 4,
        4,
      ),
    ).toBeNull();

    const scrollOffset = 123;
    const point = getContentPointFromFinger({
      pageX: 40 + plan.metrics.sceneLeft + first.centerX,
      pageY: 70 + first.centerY - scrollOffset,
      viewportOriginX: 40,
      viewportOriginY: 70,
      sceneLeft: plan.metrics.sceneLeft,
      scrollOffset,
    });

    expect(point.x).toBeCloseTo(first.centerX, 6);
    expect(point.y).toBeCloseTo(first.centerY, 6);

    const otherArtwork = createGardenArtworks(2)[1];
    const basePlacement = {
      ...first,
      centerX: 100,
      centerY: 100,
      size: 100,
      zIndex: 5,
    };
    const overlapping = [
      basePlacement,
      {
        ...basePlacement,
        artwork: otherArtwork,
        centerX: 130,
        zIndex: 12,
      },
    ];

    expect(
      findFlowerAtContentPoint(overlapping, 115, 100)?.zIndex,
    ).toBe(12);
    expect(
      findFlowerAtContentPoint(overlapping, 104, 100)?.zIndex,
    ).toBe(5);
  });

  it('纵向拖动阈值只在明显纵向移动时触发，横向滑动留给分页', () => {
    expect(shouldStartVerticalDrag(0, 5)).toBe(false);
    expect(shouldStartVerticalDrag(12, 5)).toBe(false);
    expect(shouldStartVerticalDrag(8, 8)).toBe(false);
    expect(shouldStartVerticalDrag(2, 7)).toBe(true);
    expect(shouldStartVerticalDrag(0, -12)).toBe(true);
  });
});

describe('我的秘密花园表现与矢量绘制回归', () => {
  it('hex 颜色工具处理 3 位、6 位与非法值', () => {
    expect(normalizeHexColor('#abc')).toBe('#AABBCC');
    expect(normalizeHexColor('e39aa8')).toBe('#E39AA8');
    expect(normalizeHexColor('not-a-color')).toBe('#E39AA8');
    expect(
      normalizeHexColor('oops', '#123456'),
    ).toBe('#123456');
    expect(mixHex('#000000', '#FFFFFF', 0.5)).toBe(
      '#808080',
    );
    expect(lighten('#000000', 0.5)).toBe('#808080');
    expect(
      getRelativeLuminance('#FFFFFF'),
    ).toBeCloseTo(1, 5);
    expect(
      getRelativeLuminance('#000000'),
    ).toBe(0);
  });

  it('标题、日期与短记按约定优先级兜底', () => {
    const patternArtwork = createGardenArtwork({
      id: 'pattern',
      createdAt: new Date(2026, 11, 24, 10).getTime(),
      title: '原始标题',
      pattern: {
        id: 'calm-sea',
        name: '宁静之海',
        color: '#36A3FF',
        difficulty: 'medium',
      },
    });

    expect(getSecretGardenTitle(patternArtwork)).toBe(
      '宁静之海',
    );
    expect(
      formatSecretGardenDate(patternArtwork.createdAt),
    ).toBe('12月24日');
    expect(getSecretGardenNote(patternArtwork)).toBeNull();

    const paperArtwork = createGardenArtwork({
      id: 'paper',
      createdAt: 1_700_000_000_000,
      creationSession: createArtworkSession({
        creationMode: 'paper',
      }),
    });

    expect(getSecretGardenTitle(paperArtwork)).toBe(
      '纸质曼陀罗',
    );

    const languageArtwork = createGardenArtwork({
      id: 'language',
      createdAt: 1_700_000_000_000,
      pattern: null,
      title: '原始标题',
      analysis: {
        ...createEmptyArtworkAnalysis(),
        flowerLanguage: {
          title: '宁静之蓝',
          text: '像一片安静的海。',
          tags: ['平静'],
        },
      },
    });

    expect(getSecretGardenTitle(languageArtwork)).toBe(
      '宁静之蓝',
    );
    expect(getSecretGardenNote(languageArtwork)).toBeNull();

    const fallbackTitleArtwork = createGardenArtwork({
      id: 'fallback',
      createdAt: 1_700_000_000_000,
      pattern: null,
      title: '',
    });

    expect(getSecretGardenTitle(fallbackTitleArtwork)).toBe(
      '我的曼陀罗',
    );

    const moodArtwork = createGardenArtwork({
      id: 'mood',
      createdAt: 1_700_000_000_000,
      pattern: null,
      analysis: {
        ...createEmptyArtworkAnalysis(),
        flowerLanguage: {
          title: '温暖之光',
          text: '向外流动。',
          tags: ['活力'],
        },
      },
      creationSession: createArtworkSession({
        moodAfter: {
          label: '平静',
          intensity: 3,
          text: '  留给自己的一点安静  ',
          skipped: false,
          capturedAt: 1_700_000_000_100,
        },
      }),
    });

    expect(getSecretGardenNote(moodArtwork)).toBe(
      '留给自己的一点安静',
    );

    const skippedMoodArtwork = createGardenArtwork({
      id: 'skipped',
      createdAt: 1_700_000_000_000,
      pattern: {
        id: 'calm-sea',
        name: '宁静之海',
        color: '#36A3FF',
        difficulty: 'medium',
      },
      title: '原始标题',
      analysis: {
        ...createEmptyArtworkAnalysis(),
        flowerLanguage: {
          title: '宁静之蓝',
          text: '像一片安静的海。',
          tags: ['平静'],
        },
      },
      creationSession: createArtworkSession({
        moodAfter: {
          label: null,
          intensity: null,
          text: '不记录',
          skipped: true,
          capturedAt: 1_700_000_000_100,
        },
      }),
    });

    expect(getSecretGardenNote(skippedMoodArtwork)).toBe(
      '宁静之蓝',
    );
  });

  it('作品调色板优先真实色彩，缺失或过浅时安全回退', () => {
    const coloredArtwork = createGardenArtwork({
      id: 'colored',
      createdAt: 1_700_000_000_000,
      analysis: {
        ...createEmptyArtworkAnalysis(),
        color: createArtworkColorAnalysis([
          '#3D7DD8',
          '#F0B54A',
          '#A3D8F4',
        ]),
      },
    });
    const colored = getSecretGardenPalette(coloredArtwork);

    expect(colored.primary).toBe('#3D7DD8');
    expect(colored.secondary).toBe('#F0B54A');
    expect(colored.inner).toBe('#A3D8F4');
    expect(colored.centerRing).toBe('#FFF6DF');

    const bareArtwork = createGardenArtwork({
      id: 'bare',
      createdAt: 1_700_000_000_000,
      pattern: {
        id: 'bad-pattern',
        name: '测试',
        color: 'invalid',
        difficulty: 'easy',
      },
    });
    const bare = getSecretGardenPalette(bareArtwork);

    for (const color of Object.values(bare)) {
      expect(color).toMatch(/^#[0-9A-F]{6}$/);
    }

    expect(bare.primary).toBe('#E39AA8');
    expect(bare.secondary).toBe(lighten('#E39AA8', 0.18));

    const paleArtwork = createGardenArtwork({
      id: 'pale',
      createdAt: 1_700_000_000_000,
      analysis: {
        ...createEmptyArtworkAnalysis(),
        color: createArtworkColorAnalysis(['#FFFFFF']),
      },
    });
    const pale = getSecretGardenPalette(paleArtwork);

    expect(pale.primary).not.toBe('#FFFFFF');
    expect(
      getRelativeLuminance(pale.primary),
    ).toBeLessThan(0.88);
  });

  it('花朵元信息确定且花瓣数量只取 8、10、12', () => {
    const artworks = createGardenArtworks(24);
    const allowedCounts = [8, 10, 12];

    for (const artwork of artworks) {
      const first = buildSecretGardenFlowerMeta(artwork);
      const second = buildSecretGardenFlowerMeta(artwork);

      expect(second).toEqual(first);
      expect(allowedCounts).toContain(first.petalCount);
      expect(first.petalVariant === 0 || first.petalVariant === 1).toBe(
        true,
      );
      expect(first.rotation).toBeGreaterThanOrEqual(0);
      expect(first.rotation).toBeLessThan(360);
      expect(first.seed).toBeGreaterThanOrEqual(0);
      expect(first.hash.length).toBeGreaterThan(0);
    }

    const a = buildSecretGardenFlowerMeta(
      createGardenArtwork({
        id: 'same-id',
        createdAt: 100,
      }),
    );
    const b = buildSecretGardenFlowerMeta(
      createGardenArtwork({
        id: 'same-id',
        createdAt: 200,
      }),
    );

    expect(a.seed).not.toBe(b.seed);
  });

  it('花瓣与茎叶矢量路径确定、完整且不含非法数字', () => {
    const invalidNumberPattern = /NaN|undefined|Infinity/;
    const artworks = createGardenArtworks(12);

    for (const artwork of artworks) {
      const meta = buildSecretGardenFlowerMeta(artwork);
      const petals = buildPetalArt(meta);
      const samePetals = buildPetalArt(meta);

      expect(samePetals).toEqual(petals);

      for (const pathD of Object.values(petals)) {
        expect(pathD.length).toBeGreaterThan(0);
        expect(pathD).not.toMatch(invalidNumberPattern);
      }

      const stem = buildGardenStemArt(meta.seed);
      const sameStem = buildGardenStemArt(meta.seed);

      expect(sameStem).toEqual(stem);

      for (const pathD of Object.values(stem)) {
        expect(pathD.length).toBeGreaterThan(0);
        expect(pathD).not.toMatch(invalidNumberPattern);
      }
    }

    const seedA = buildSecretGardenFlowerMeta(
      createGardenArtwork({ id: 'flower-a', createdAt: 1 }),
    );
    const seedB = buildSecretGardenFlowerMeta(
      createGardenArtwork({ id: 'flower-b', createdAt: 2 }),
    );

    expect(buildPetalArt(seedA)).not.toEqual(
      buildPetalArt(seedB),
    );
  });

  it('花圃背景确定、分片有变化，小径首尾在水平中心并连续衔接', () => {
    const invalidNumberPattern = /NaN|undefined|Infinity/;
    const input = {
      bedIndex: 0,
      sceneWidth: 390,
      bedHeight: 580,
      unit: 1,
      isFirstBed: true,
      isLastBed: false,
    };
    const first = buildBedBackdropArt(input);
    const repeat = buildBedBackdropArt(input);

    expect(repeat).toEqual(first);

    for (const pathD of Object.values(first)) {
      expect(pathD).not.toMatch(invalidNumberPattern);
    }

    expect(first.backFence.length).toBeGreaterThan(0);
    expect(first.pathBase.length).toBeGreaterThan(0);
    expect(first.foliageDeep.length).toBeGreaterThan(0);
    expect(first.wildflowerWhite.length).toBeGreaterThan(0);

    const second = buildBedBackdropArt({
      ...input,
      bedIndex: 1,
      isFirstBed: false,
    });

    expect(second.pathBase).toBe(first.pathBase);
    expect(second.backFence).toBe('');
    expect(second.foliageDeep).not.toBe(first.foliageDeep);

    expect(getGardenPathCenterX(0, 390)).toBeCloseTo(195, 6);
    expect(getGardenPathCenterX(1, 390)).toBeCloseTo(195, 6);
    expect(getGardenPathCenterX(0, 640)).toBeCloseTo(320, 6);
    expect(getGardenPathCenterX(1, 640)).toBeCloseTo(320, 6);

    const frontA = buildBedFrontFoliageArt({
      bedIndex: 0,
      sceneWidth: 390,
      bedHeight: 580,
      unit: 1,
    });
    const frontARepeat = buildBedFrontFoliageArt({
      bedIndex: 0,
      sceneWidth: 390,
      bedHeight: 580,
      unit: 1,
    });
    const frontB = buildBedFrontFoliageArt({
      bedIndex: 1,
      sceneWidth: 390,
      bedHeight: 580,
      unit: 1,
    });

    expect(frontARepeat).toEqual(frontA);

    for (const pathD of Object.values(frontA)) {
      expect(pathD.length).toBeGreaterThan(0);
      expect(pathD).not.toMatch(invalidNumberPattern);
    }

    expect(frontB).not.toEqual(frontA);
  });

  it('花园页接入秘密花园分页，默认仍为时间页', () => {
    const gardenScreen = readProjectFile(
      'src/screens/Garden/GardenScreen.tsx',
    );
    const appSource = readProjectFile('App.tsx');

    expect(gardenScreen).toContain('SecretGardenView');
    expect(gardenScreen).toContain('GardenSwipeStatusBar');
    expect(gardenScreen).toContain('pagingEnabled');
    expect(gardenScreen).toContain('SECRET_GARDEN_PAGE_ORDER');
    expect(appSource).toContain(
      "useState<GardenTab>('time')",
    );
  });
});
