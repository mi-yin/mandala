import { Ionicons } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import { useMemo, useRef, useState, type ReactNode } from 'react';
import {
  Alert,
  Image,
  PanResponder,
  StyleSheet,
  Text,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from 'react-native';
import Svg from 'react-native-svg';
import { captureRef } from 'react-native-view-shot';

import {
  AndroidStylusCanvas,
  isNativeStylusInputAvailable,
} from '../components/AndroidStylusCanvas';
import { AndroidBrushStroke } from '../components/AndroidBrushStroke';
import { AndroidPencilLayer } from '../components/AndroidPencilLayer';
import { BrushPicker } from '../components/BrushPicker';
import { ScreenContainer } from '../components/layout/ScreenContainer';
import type { StylusInputPayload } from '../../modules/expo-stylus-input';
import {
  getBrushPreset,
  type BrushType,
} from '../data/brushCatalog';
import {
  getDefaultVelocityPressure,
  getVelocityPressure,
  normalizePressure,
  smoothPressure,
  type BrushPressureMode,
} from '../utils/androidBrushPressure';
import { saveFinishedArtwork } from '../utils/saveFinishedArtwork';
import { analyzeAndroidStrokeColors } from '../utils/androidStrokeColors';
import { getPatternById } from '../data/patternCatalog';
import {
  type SavedArtwork,
} from '../storage/savedArtworkStore';
import {
  mobileColors,
  mobileLayout,
  mobileRadius,
  mobileSpacing,
  mobileTypography,
} from '../styles/mobileTokens';
import { fs, s, vs, useResponsiveLayout } from '../styles/responsive';
import type {
  CreationSelectedPattern,
  CreationSession,
} from '../types/creationSession';
import type { DrawingDraftPayload } from '../storage/drawingDraftStore';

type Point = {
  x: number;
  y: number;
  pressure?: number;
};

type Stroke = {
  id: string;
  color: string;
  width: number;
  points: Point[];
  pressureMode?: BrushPressureMode;
  brushType?: BrushType;
};

type BrushInputSample = {
  x: number;
  y: number;
  pressure: number;
  isStylus: boolean;
  timestamp: number;
};

type InputHandlers = {
  begin: (sample: BrushInputSample) => void;
  extend: (sample: BrushInputSample) => void;
  finish: () => void;
  cancel: () => void;
};

type PencilKitDrawingScreenProps = {
  onBack: () => void;
  onSaved: (artwork: SavedArtwork) => void;
  pattern: CreationSelectedPattern | null;
  creationSession?: CreationSession | null;
  initialDraft?: DrawingDraftPayload | null;
};

const palette = [
  '#18B7AA',
  '#36A3FF',
  '#FF9F43',
  '#EF476F',
  '#7357FF',
  '#39C27F',
  '#263238',
];

const brushSizes = [
  { label: '细笔', width: 3 },
  { label: '中笔', width: 6 },
  { label: '粗笔', width: 11 },
];

type StrokeBounds = {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
};

function getStrokeBounds(stroke: Stroke): StrokeBounds {
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;

  stroke.points.forEach((point) => {
    minX = Math.min(minX, point.x);
    maxX = Math.max(maxX, point.x);
    minY = Math.min(minY, point.y);
    maxY = Math.max(maxY, point.y);
  });

  if (!Number.isFinite(minX)) {
    return { minX: 0, maxX: 0, minY: 0, maxY: 0 };
  }

  const padding = stroke.width * 0.9 + 2;

  return {
    minX: minX - padding,
    maxX: maxX + padding,
    minY: minY - padding,
    maxY: maxY + padding,
  };
}

function boundsIntersect(
  a: StrokeBounds,
  b: StrokeBounds,
) {
  return (
    a.minX <= b.maxX &&
    a.maxX >= b.minX &&
    a.minY <= b.maxY &&
    a.maxY >= b.minY
  );
}

export function PencilKitDrawingScreen({
  onBack,
  onSaved,
  pattern,
  creationSession,
}: PencilKitDrawingScreenProps) {
  const [strokes, setStrokes] = useState<Stroke[]>([]);
  const [redoStack, setRedoStack] = useState<Stroke[]>([]);
  const [activeStrokeId, setActiveStrokeId] = useState<string | null>(null);
  const [currentColor, setCurrentColor] = useState(
    creationSession?.selectedPattern?.color ??
      pattern?.color ??
      '#18B7AA',
  );
  const [brushWidth, setBrushWidth] = useState(6);
  const [selectedBrush, setSelectedBrush] =
    useState<BrushType>('pen');
  const [stylusDetected, setStylusDetected] = useState(false);
  const activeBrushPreset =
    getBrushPreset(selectedBrush);
  const { width: screenWidth, height: screenHeight } = useWindowDimensions();
  const layout = useResponsiveLayout();
  const isWideLayout = layout.isTablet && layout.isLandscape;
  const contentWidth = Math.min(screenWidth, layout.contentMaxWidth);
  const canvasSize = isWideLayout
    ? Math.min(
        Math.max(260, screenHeight - vs(150)),
        Math.max(220, contentWidth - s(360)),
      )
    : Math.min(
        contentWidth - layout.contentPadding * 2,
        Math.max(220, screenHeight - vs(450)),
      );

  const activeStrokeRef = useRef<Stroke | null>(null);
  const canvasOriginRef = useRef<{ x: number; y: number } | null>(null);
  const lastInputRef = useRef<{
    x: number;
    y: number;
    time: number;
    pressure: number;
  } | null>(null);
  const creationStartedAtRef = useRef(Date.now());
  const captureTargetRef = useRef<View>(null);

  const patternAsset = useMemo(
    () =>
      pattern?.id
        ? getPatternById(pattern.id)?.asset
        : undefined,
    [pattern?.id],
  );

  const beginStroke = (sample: BrushInputSample) => {
    const x = Math.max(0, Math.min(canvasSize, sample.x));
    const y = Math.max(0, Math.min(canvasSize, sample.y));
    const brushPreset =
      getBrushPreset(selectedBrush);
    const mode: BrushPressureMode =
      !brushPreset.usesPressure
        ? 'none'
        : sample.isStylus
          ? 'stylus'
          : 'velocity';
    const initialPressure = sample.isStylus
      ? normalizePressure(sample.pressure)
      : getDefaultVelocityPressure(
          brushPreset.id,
        );
    const timestamp = Number.isFinite(sample.timestamp)
      ? sample.timestamp
      : Date.now();

    const stroke: Stroke = {
      id: `${Date.now()}-${Math.random()}`,
      color: currentColor,
      width: s(
        brushWidth *
          brushPreset.widthScale,
      ),
      points: [
        {
          x,
          y,
          pressure:
            mode === 'none'
              ? undefined
              : initialPressure,
        },
      ],
      pressureMode: mode,
      brushType: brushPreset.id,
    };

    activeStrokeRef.current = stroke;
    lastInputRef.current = {
      x,
      y,
      time: timestamp,
      pressure: initialPressure,
    };

    if (sample.isStylus) {
      setStylusDetected(true);
    }

    setRedoStack([]);
    setActiveStrokeId(stroke.id);
    setStrokes((current) => [...current, stroke]);
  };

  const extendStroke = (sample: BrushInputSample) => {
    const active = activeStrokeRef.current;

    if (!active) {
      return;
    }

    const x = Math.max(0, Math.min(canvasSize, sample.x));
    const y = Math.max(0, Math.min(canvasSize, sample.y));
    const last = lastInputRef.current;
    const distanceFromLast = last
      ? Math.hypot(x - last.x, y - last.y)
      : 0;

    if (last && distanceFromLast < 0.6) {
      return;
    }

    const timestamp = Number.isFinite(sample.timestamp)
      ? sample.timestamp
      : Date.now();
    const previousPressure = last?.pressure;
    let nextPressure: number | undefined;

    if (active.pressureMode === 'none') {
      nextPressure = undefined;
    } else if (active.pressureMode === 'velocity') {
      const previousTime = last?.time ?? timestamp;
      const deltaTime = Math.max(1, timestamp - previousTime);
      const speed = distanceFromLast / deltaTime;
      const targetPressure = getVelocityPressure(speed);

      nextPressure = smoothPressure(
        previousPressure,
        targetPressure,
        0.35,
      );
    } else {
      const normalized = normalizePressure(
        sample.pressure,
        previousPressure ?? 0.5,
      );

      nextPressure = smoothPressure(
        previousPressure,
        normalized,
        0.35,
      );
    }

    const point: Point = {
      x,
      y,
      ...(typeof nextPressure === 'number'
        ? {
            pressure: nextPressure,
          }
        : {}),
    };

    active.points = [...active.points, point];
    lastInputRef.current = {
      x,
      y,
      time: timestamp,
      pressure: nextPressure ?? 0.5,
    };

    setStrokes((current) =>
      current.map((stroke) =>
        stroke.id === active.id
          ? {
              ...active,
              points: [...active.points],
            }
          : stroke,
      ),
    );
  };

  const finishStroke = () => {
    activeStrokeRef.current = null;
    lastInputRef.current = null;
    canvasOriginRef.current = null;
    setActiveStrokeId(null);
  };

  const inputHandlersRef = useRef<InputHandlers>({
    begin: beginStroke,
    extend: extendStroke,
    finish: finishStroke,
    cancel: finishStroke,
  });

  inputHandlersRef.current = {
    begin: beginStroke,
    extend: extendStroke,
    finish: finishStroke,
    cancel: finishStroke,
  };

  const handleStylusDown = (payload: StylusInputPayload) => {
    inputHandlersRef.current.begin(payload);
  };

  const handleStylusMove = (payload: StylusInputPayload) => {
    inputHandlersRef.current.extend(payload);
  };

  const handleStylusUp = (_payload: StylusInputPayload) => {
    inputHandlersRef.current.finish();
  };

  const handleStylusCancel = () => {
    inputHandlersRef.current.cancel();
  };

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: () => true,

        onPanResponderGrant: (event) => {
          const { pageX, pageY, locationX, locationY } = event.nativeEvent;
          canvasOriginRef.current = {
            x: pageX - locationX,
            y: pageY - locationY,
          };
          inputHandlersRef.current.begin({
            x: locationX,
            y: locationY,
            pressure: 0.5,
            isStylus: false,
            timestamp: Date.now(),
          });
        },

        onPanResponderMove: (event) => {
          const origin = canvasOriginRef.current;
          if (!origin) {
            return;
          }

          inputHandlersRef.current.extend({
            x: event.nativeEvent.pageX - origin.x,
            y: event.nativeEvent.pageY - origin.y,
            pressure: 0.5,
            isStylus: false,
            timestamp: Date.now(),
          });
        },

        onPanResponderRelease: () => {
          inputHandlersRef.current.finish();
        },

        onPanResponderTerminate: () => {
          inputHandlersRef.current.cancel();
        },
      }),
    [],
  );

  const handleUndo = () => {
    setStrokes((current) => {
      if (!current.length) {
        return current;
      }

      const last = current[current.length - 1];
      setRedoStack((redo) => [...redo, last]);
      return current.slice(0, -1);
    });
  };

  const handleRedo = () => {
    setRedoStack((redo) => {
      if (!redo.length) {
        return redo;
      }

      const last = redo[redo.length - 1];
      setStrokes((current) => [...current, last]);

      return redo.slice(0, -1);
    });
  };

  const handleClear = () => {
    Alert.alert(
      '清空当前作品？',
      '当前所有笔迹将被删除。',
      [
        {
          text: '取消',
          style: 'cancel',
        },
        {
          text: '清空',
          style: 'destructive',
          onPress: () => {
            inputHandlersRef.current.finish();
            setStrokes([]);
            setRedoStack([]);
          },
        },
      ],
    );
  };

  const handleSave = async () => {
    if (!strokes.length) {
      Alert.alert(
        '还没有可保存的作品',
        '请先在曼陀罗上画几笔，再点击完成。',
      );
      return;
    }

    try {
      if (!captureTargetRef.current) {
        Alert.alert(
          '保存失败',
          '画布还没有准备好，请稍后再试。',
        );
        return;
      }

      const previewBase64 = await captureRef(
        captureTargetRef,
        {
          format: 'png',
          quality: 1,
          result: 'base64',
        },
      );

      if (!previewBase64) {
        Alert.alert(
          '保存失败',
          '没有生成作品预览，请稍后再试。',
        );
        return;
      }

      const creationEndedAt = Date.now();

      const drawingPayload = JSON.stringify({
        platform: 'android-svg-v2',
        version: 2,
        strokes,
      });

      const artwork = await saveFinishedArtwork({
        drawingData: drawingPayload,
        previewBase64,
        pattern,
        creationSession,
        creationStartedAt:
          creationStartedAtRef.current,
        creationEndedAt,
        colorAnalysis: analyzeAndroidStrokeColors(strokes),
      });

      onSaved(artwork);
    } catch (error) {
      console.warn(
        '[drawing] Android save failed',
        error,
      );

      Alert.alert(
        '保存失败',
        '没有成功生成作品图片，请稍后再试。',
      );
    }
  };

  /*
   * 连续、同色且空间相邻的铅笔迹合并成一层按纸纹阈值渲染，
   * 让来回叠涂共享覆盖度；正在绘制的那一笔单独渲染，松手后再合并加深。
   */
  const strokeLayers: ReactNode[] = [];
  {
    let pencilGroup: Stroke[] = [];
    let pencilColor: string | null = null;
    let pencilBounds: StrokeBounds | null = null;

    const flushPencilGroup = () => {
      if (!pencilGroup.length) {
        return;
      }

      strokeLayers.push(
        <AndroidPencilLayer
          key={`pencil-${pencilGroup[0].id}`}
          strokes={pencilGroup}
        />,
      );
      pencilGroup = [];
      pencilColor = null;
      pencilBounds = null;
    };

    strokes.forEach((stroke) => {
      const isPencil =
        getBrushPreset(stroke.brushType).id ===
        'pencil';

      if (!isPencil) {
        flushPencilGroup();
        strokeLayers.push(
          <AndroidBrushStroke
            key={stroke.id}
            stroke={stroke}
          />,
        );
        return;
      }

      if (stroke.id === activeStrokeId) {
        flushPencilGroup();
        strokeLayers.push(
          <AndroidBrushStroke
            key={stroke.id}
            stroke={stroke}
          />,
        );
        return;
      }

      const bounds = getStrokeBounds(stroke);

      if (
        pencilGroup.length &&
        (pencilColor !== stroke.color ||
          !pencilBounds ||
          !boundsIntersect(pencilBounds, bounds))
      ) {
        flushPencilGroup();
      }

      pencilColor = stroke.color;
      pencilGroup.push(stroke);
      pencilBounds = pencilBounds
        ? {
            minX: Math.min(
              pencilBounds.minX,
              bounds.minX,
            ),
            maxX: Math.max(
              pencilBounds.maxX,
              bounds.maxX,
            ),
            minY: Math.min(
              pencilBounds.minY,
              bounds.minY,
            ),
            maxY: Math.max(
              pencilBounds.maxY,
              bounds.maxY,
            ),
          }
        : bounds;
    });

    flushPencilGroup();
  }

  return (
    <ScreenContainer
      horizontalPadding={false}
      backgroundColor="#F7FAFA"
    >
      <StatusBar style="dark" />

      <View
        style={[
          styles.container,
          { paddingHorizontal: layout.contentPadding },
        ]}
      >
        <View style={styles.topBar}>
          <TouchableOpacity
            style={styles.iconButton}
            onPress={onBack}
            activeOpacity={0.75}
          >
            <Ionicons
              name="arrow-back"
              size={s(24)}
              color={mobileColors.text}
            />
          </TouchableOpacity>

          <View style={styles.titleWrap}>
            <Text
              style={styles.title}
              numberOfLines={1}
            >
              {pattern?.name ?? '曼陀罗创作'}
            </Text>

            <Text style={styles.subtitle}>
              在每一笔中，遇见更柔软的自己
            </Text>
          </View>

          <TouchableOpacity
            style={styles.doneButton}
            onPress={() => void handleSave()}
            activeOpacity={0.82}
          >
            <Ionicons
              name="checkmark"
              size={s(18)}
              color="#FFFFFF"
            />
            <Text style={styles.doneText}>完成</Text>
          </TouchableOpacity>
        </View>

        <View
          style={[
            styles.workspace,
            {
              flexDirection: isWideLayout ? 'row' : 'column',
              gap: isWideLayout ? s(18) : 0,
            },
          ]}
        >
        <View
          ref={captureTargetRef}
          collapsable={false}
          style={[styles.canvasShell, { width: canvasSize, height: canvasSize }]}
        >
          {patternAsset ? (
            <Image
              source={patternAsset}
              style={[
                styles.patternImage,
                pattern?.draftColor
                  ? {
                      tintColor: pattern.draftColor,
                    }
                  : null,
              ]}
              resizeMode="contain"
            />
          ) : (
            <View style={styles.patternFallback}>
              <Ionicons
                name="flower-outline"
                size={s(64)}
                color="#B7C9CE"
              />
              <Text style={styles.patternFallbackText}>
                没有找到当前图案
              </Text>
            </View>
          )}

          <View
            style={StyleSheet.absoluteFill}
            {...(isNativeStylusInputAvailable
              ? {}
              : panResponder.panHandlers)}
          >
            <Svg
              width="100%"
              height="100%"
              pointerEvents="none"
            >
              {strokeLayers}
            </Svg>

            {isNativeStylusInputAvailable ? (
              <AndroidStylusCanvas
                style={StyleSheet.absoluteFill}
                onDown={handleStylusDown}
                onMove={handleStylusMove}
                onUp={handleStylusUp}
                onCancel={handleStylusCancel}
              />
            ) : null}
          </View>
        </View>


        <View
          style={[
            styles.sidePanel,
            isWideLayout && { width: s(290) },
          ]}
        >
        <View style={styles.studioPanel}>
          <Text style={styles.sectionLabel}>颜色</Text>
          <View style={styles.swatchRow}>
            {palette.map((color) => (
              <TouchableOpacity
                key={color}
                accessibilityRole="button"
                accessibilityLabel={`选择颜色 ${color}`}
                onPress={() => setCurrentColor(color)}
                style={[styles.colorDot, { backgroundColor: color }, currentColor === color && styles.colorDotSelected]}
              />
            ))}
          </View>
          <Text
            style={[
              styles.sectionLabel,
              styles.sectionLabelSpaced,
            ]}
          >
            画笔类型
          </Text>
          <BrushPicker
            value={selectedBrush}
            onChange={setSelectedBrush}
          />

          <Text
            style={[
              styles.sectionLabel,
              styles.sectionLabelSpaced,
            ]}
          >
            画笔 · 线条粗细
          </Text>
          <View style={styles.brushRow}>
            {brushSizes.map((brush) => (
              <TouchableOpacity
                key={brush.label}
                style={[styles.brushOption, brushWidth === brush.width && styles.brushOptionSelected]}
                onPress={() => setBrushWidth(brush.width)}
                accessibilityRole="button"
                accessibilityLabel={`${brush.label}，${brush.width}号`}
              >
                <View style={[styles.brushSample, { height: s(brush.width) }]} />
                <Text style={styles.brushLabel}>{brush.label}</Text>
              </TouchableOpacity>
            ))}
          </View>
          <Text style={styles.pressureHint}>
            {!activeBrushPreset.usesPressure
              ? '马克笔保持均匀笔幅'
              : stylusDetected
                ? '已识别手写笔压力'
                : '手写笔支持压感，手指可慢画变粗'}
          </Text>
        </View>

        <View style={styles.toolbar}>
          <ToolButton
            icon="arrow-undo-outline"
            label="撤销"
            disabled={!strokes.length}
            onPress={handleUndo}
          />

          <ToolButton
            icon="arrow-redo-outline"
            label="重做"
            disabled={!redoStack.length}
            onPress={handleRedo}
          />

          <ToolButton
            icon="trash-outline"
            label="清空"
            danger
            disabled={!strokes.length}
            onPress={handleClear}
          />
        </View>
        </View>
        </View>
      </View>
    </ScreenContainer>
  );
}

type ToolButtonProps = {
  icon:
    | 'arrow-undo-outline'
    | 'arrow-redo-outline'
    | 'brush-outline'
    | 'color-palette-outline'
    | 'trash-outline';
  label: string;
  onPress: () => void;
  disabled?: boolean;
  danger?: boolean;
  active?: boolean;
  color?: string;
};

function ToolButton({
  icon,
  label,
  onPress,
  disabled = false,
  danger = false,
  active = false,
  color,
}: ToolButtonProps) {
  return (
    <TouchableOpacity
      style={styles.toolButton}
      activeOpacity={0.75}
      disabled={disabled}
      onPress={onPress}
    >
      <View
        style={[
          styles.toolIconCircle,
          active && styles.toolIconCircleActive,
          danger && styles.toolIconCircleDanger,
          disabled && styles.toolDisabled,
        ]}
      >
        <Ionicons
          name={icon}
          size={s(22)}
          color={
            disabled
              ? '#BAC7CC'
              : danger
                ? '#EF476F'
                : color ?? mobileColors.text
          }
        />
      </View>

      <Text
        style={[
          styles.toolLabel,
          active && styles.toolLabelActive,
          danger && styles.toolLabelDanger,
          disabled && styles.toolLabelDisabled,
        ]}
      >
        {label}
      </Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: mobileLayout.screenHorizontal,
    paddingTop: mobileSpacing.xs,
    paddingBottom: mobileSpacing.xs,
    backgroundColor: '#F7FAFA',
  },

  workspace: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'space-evenly',
  },

  sidePanel: {
    width: '100%',
    justifyContent: 'center',
    gap: vs(12),
  },

  topBar: {
    minHeight: mobileLayout.topBarHeight,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: mobileSpacing.sm,
  },

  iconButton: {
    width: mobileLayout.iconButton,
    height: mobileLayout.iconButton,
    borderRadius: mobileLayout.iconButton / 2,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E3E8EA',
  },

  titleWrap: {
    flex: 1,
    alignItems: 'center',
    paddingHorizontal: mobileSpacing.xs,
  },

  title: {
    fontSize: fs(18),
    lineHeight: fs(23),
    fontWeight: '700',
    color: mobileColors.text,
  },

  subtitle: {
    marginTop: 1,
    fontSize: fs(11),
    lineHeight: fs(15),
    color: mobileColors.muted,
  },

  doneButton: {
    height: vs(40),
    minWidth: s(78),
    borderRadius: mobileRadius.pill,
    paddingHorizontal: mobileSpacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
    backgroundColor: '#8EA76D',
  },

  doneText: {
    fontSize: fs(14),
    fontWeight: '700',
    color: '#FFFFFF',
  },

  canvasShell: {
    alignSelf: 'center',
    position: 'relative',
    borderRadius: mobileRadius.lg,
    overflow: 'hidden',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#DFE8EA',
  },

  patternImage: {
    ...StyleSheet.absoluteFillObject,
    width: '100%',
    height: '100%',
  },

  patternFallback: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },

  patternFallbackText: {
    marginTop: mobileSpacing.sm,
    ...mobileTypography.body,
    color: mobileColors.muted,
  },

  brushOverlay: {
    position: 'absolute',
    left: mobileLayout.screenHorizontal,
    right: mobileLayout.screenHorizontal,
    height: vs(62),
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    borderRadius: mobileRadius.md,
    borderWidth: 1,
    borderColor: '#E0E8EA',
    backgroundColor: '#FFFFFF',
    zIndex: 50,
    elevation: 20,
  },
  brushOption: { flex: 1, alignItems: 'center', justifyContent: 'center', height: '100%' },
  brushOptionSelected: { backgroundColor: '#EAF8F6' },
  brushSample: { width: s(40), borderRadius: s(6), backgroundColor: '#263238' },
  brushLabel: { marginTop: 5, fontSize: fs(11), color: mobileColors.text },

  studioPanel: {
    marginTop: 0,
    paddingHorizontal: s(16),
    paddingVertical: vs(12),
    borderRadius: mobileRadius.lg,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#EBE4D8',
  },
  sectionLabel: { fontSize: fs(12), fontWeight: '700', color: '#78735F', marginBottom: vs(8) },
  sectionLabelSpaced: { marginTop: vs(12) },
  pressureHint: {
    marginTop: vs(8),
    fontSize: fs(11),
    lineHeight: fs(15),
    color: mobileColors.muted,
  },
  swatchRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: vs(12) },
  brushRow: { flexDirection: 'row', gap: s(8), height: vs(50) },

  paletteOverlay: {
    position: 'absolute',
    left: mobileLayout.screenHorizontal,
    right: mobileLayout.screenHorizontal,
    minHeight: vs(48),
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    borderRadius: mobileRadius.md,
    borderWidth: 1,
    borderColor: '#E0E8EA',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: mobileSpacing.xs,
    zIndex: 50,
    elevation: 20,
  },

  colorDot: {
    width: s(34),
    height: s(34),
    borderRadius: s(17),
  },

  colorDotSelected: {
    borderWidth: 3,
    borderColor: '#FFFFFF',
    elevation: 3,
  },

  toolbar: {
    marginTop: 0,
    minHeight: vs(62),
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    borderRadius: mobileRadius.md,
    borderWidth: 1,
    borderColor: '#E0E8EA',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: mobileSpacing.xxs,
  },

  toolButton: {
    minWidth: s(52),
    alignItems: 'center',
    justifyContent: 'center',
  },

  toolIconCircle: {
    width: s(42),
    height: s(42),
    borderRadius: s(21),
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F2F6F6',
  },

  toolIconCircleActive: {
    backgroundColor: '#EAF8F6',
  },

  toolIconCircleDanger: {
    backgroundColor: '#FFF0F3',
  },

  toolDisabled: {
    opacity: 0.55,
  },

  toolLabel: {
    marginTop: 2,
    fontSize: fs(11),
    lineHeight: fs(15),
    color: mobileColors.text,
  },

  toolLabelActive: {
    color: mobileColors.primary,
    fontWeight: '700',
  },

  toolLabelDanger: {
    color: '#EF476F',
  },

  toolLabelDisabled: {
    color: '#BAC7CC',
  },
});
