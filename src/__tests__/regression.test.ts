import * as fs from 'fs';
import * as path from 'path';

import {
  analyzeAndroidStrokeColors,
  analyzeLegacyAndroidDrawing,
  type AndroidStroke,
} from '../utils/androidStrokeColors';
import {
  VELOCITY_DEFAULT_PRESSURE,
  getVelocityFactor,
  getVelocityPressure,
  getWidthFactorFromPressure,
  normalizePressure,
  smoothPressure,
  velocityFactorToPressure,
} from '../utils/androidBrushPressure';
import {
  TABLET_MIN_SHORT_SIDE,
  getResponsiveLayout,
} from '../styles/responsive';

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

  it('带 pressure 与 pressureMode 的新笔迹不影响色彩分析', () => {
    const pressureStrokes = [
      {
        color: '#18B7AA',
        width: 6,
        pressureMode: 'stylus',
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
