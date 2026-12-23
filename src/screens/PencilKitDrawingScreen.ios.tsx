import { Ionicons } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  StyleSheet,
  Text,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from 'react-native';
import { captureRef } from 'react-native-view-shot';

import {
  PencilKitView,
  type PencilKitColorAnalysis,
  type PencilKitViewRef,
} from 'expo-pencilkit-ui';

import { BrushPicker } from '../components/BrushPicker';
import { ScreenContainer } from '../components/layout/ScreenContainer';
import { useResponsiveLayout } from '../styles/responsive';

import {
  getBrushPreset,
  type BrushType,
} from '../data/brushCatalog';
import { getPatternById } from '../data/patternCatalog';
import { saveFinishedArtwork } from '../utils/saveFinishedArtwork';

import {
  deleteDrawingDraft,
  writeDrawingDraft,
  type DrawingDraftPayload,
} from '../storage/drawingDraftStore';

import {
  type SavedArtwork,
  type SavedArtworkColorAnalysis,
} from '../storage/savedArtworkStore';

import type {
  CreationSelectedPattern,
  CreationSession,
} from '../types/creationSession';

type PencilKitDrawingScreenProps = {
  onBack: () => void;
  onSaved: (artwork: SavedArtwork) => void;
  pattern: CreationSelectedPattern | null;
  creationSession?: CreationSession | null;
  initialDraft?: DrawingDraftPayload | null;
};

function normalizeColorAnalysis(
  analysis: PencilKitColorAnalysis | null
): SavedArtworkColorAnalysis | null {
  if (!analysis) {
    return null;
  }

  return {
    dominantGroup: analysis.dominantGroup,
    dominantColor: analysis.dominantColor,
    groups: analysis.groups,
    palette: analysis.palette,
  };
}

export function PencilKitDrawingScreen({
  onBack,
  onSaved,
  pattern,
  creationSession,
  initialDraft,
}: PencilKitDrawingScreenProps) {
  const { width: screenWidth, height: screenHeight } = useWindowDimensions();
  const layout = useResponsiveLayout();
  const isWideLayout = layout.isTablet && layout.isLandscape;
  const contentWidth = Math.min(screenWidth, layout.contentMaxWidth);
  const canvasSize = isWideLayout
    ? Math.min(
        Math.max(260, screenHeight - 150),
        Math.max(220, contentWidth - 360),
      )
    : Math.min(
        contentWidth - layout.contentPadding * 2,
        Math.max(220, screenHeight - 450),
      );
  const pencilKitRef =
    useRef<PencilKitViewRef>(null);

  const captureTargetRef =
    useRef<View>(null);

  const saveTimerRef =
    useRef<ReturnType<typeof setTimeout> | null>(
      null
    );

  const lastSavedBase64Ref =
    useRef<string | null>(null);

  const latestBase64Ref =
    useRef<string | null>(null);

  const currentDraftIdRef =
    useRef<string | null>(
      initialDraft?.id ?? null
    );

  const currentDraftCreatedAtRef =
    useRef<number | null>(
      initialDraft?.createdAt ?? null
    );

  const creationStartedAtRef =
    useRef(
      initialDraft?.creationStartedAt ??
        Date.now()
    );

  const accumulatedDurationSecondsRef =
    useRef(
      initialDraft?.durationSeconds ?? 0
    );

  const sessionStartedAtRef =
    useRef(Date.now());

  const suppressAutosaveRef =
    useRef(false);

  const [isSaving, setIsSaving] =
    useState(false);

  const [canUndo, setCanUndo] =
    useState(false);

  const [canRedo, setCanRedo] =
    useState(false);

  const [isReady, setIsReady] =
    useState(false);

  const [selectedBrush, setSelectedBrush] =
    useState<BrushType>('pen');
  const activeBrushPreset =
    getBrushPreset(selectedBrush);

  const handleSelectBrush = (
    brush: BrushType
  ) => {
    setSelectedBrush(brush);

    const preset = getBrushPreset(brush);

    void pencilKitRef.current?.setInkingTool(
      preset.iosInkType
    );
  };

  /**
   * 当前真正选择的 20 张图库资源。
   */
  const selectedPatternAsset =
    pattern?.id
      ? getPatternById(pattern.id)?.asset
      : undefined;

  const getCurrentDurationSeconds = (
    now = Date.now()
  ) =>
    accumulatedDurationSecondsRef.current +
    Math.max(
      0,
      Math.floor(
        (now -
          sessionStartedAtRef.current) /
          1000
      )
    );

  /**
   * 同步 PencilKit 当前撤销 / 重做状态。
   */
  const syncHistoryState = async () => {
    const ref = pencilKitRef.current;

    if (!ref) {
      return;
    }

    try {
      const [undoAvailable, redoAvailable] =
        await Promise.all([
          ref.canUndo(),
          ref.canRedo(),
        ]);

      setCanUndo(undoAvailable);
      setCanRedo(redoAvailable);
    } catch {
      // 不影响绘画主流程
    }
  };

  /**
   * 初始化 PencilKit 原生工具栏。
   */
  useEffect(() => {
    const timer = setTimeout(() => {
      const setup = async () => {
        try {
          await pencilKitRef.current?.setupToolPicker();

          await syncHistoryState();

          setIsReady(true);
        } catch {
          setIsReady(true);
        }
      };

      void setup();
    }, 120);

    return () =>
      clearTimeout(timer);
  }, []);

  /**
   * 恢复已有草稿。
   */
  useEffect(() => {
    let cancelled = false;

    const restoreDraft = async () => {
      if (saveTimerRef.current) {
        clearTimeout(
          saveTimerRef.current
        );

        saveTimerRef.current = null;
      }

      if (cancelled) {
        return;
      }

      if (!initialDraft) {
        suppressAutosaveRef.current = true;

        latestBase64Ref.current = null;
        lastSavedBase64Ref.current = null;

        currentDraftIdRef.current = null;

        currentDraftCreatedAtRef.current =
          null;

        creationStartedAtRef.current =
          Date.now();

        accumulatedDurationSecondsRef.current =
          0;

        sessionStartedAtRef.current =
          Date.now();

        setTimeout(() => {
          void pencilKitRef.current?.clearDrawing();

          setCanUndo(false);
          setCanRedo(false);

          setTimeout(() => {
            suppressAutosaveRef.current =
              false;
          }, 250);
        }, 120);

        return;
      }

      currentDraftIdRef.current =
        initialDraft.id;

      currentDraftCreatedAtRef.current =
        initialDraft.createdAt;

      creationStartedAtRef.current =
        initialDraft.creationStartedAt;

      accumulatedDurationSecondsRef.current =
        initialDraft.durationSeconds;

      sessionStartedAtRef.current =
        Date.now();

      latestBase64Ref.current =
        initialDraft.drawingBase64;

      lastSavedBase64Ref.current =
        initialDraft.drawingBase64;

      suppressAutosaveRef.current = true;

      setTimeout(() => {
        const restore = async () => {
          await pencilKitRef.current?.setCanvasDataFromBase64(
            initialDraft.drawingBase64
          );

          await syncHistoryState();

          setTimeout(() => {
            suppressAutosaveRef.current =
              false;
          }, 250);
        };

        void restore();
      }, 120);
    };

    void restoreDraft();

    return () => {
      cancelled = true;
    };
  }, [initialDraft]);

  useEffect(() => {
    return () => {
      if (saveTimerRef.current) {
        clearTimeout(
          saveTimerRef.current
        );

        saveTimerRef.current = null;
      }
    };
  }, []);

  /**
   * 将当前绘画保存为草稿。
   */
  const persistDraft = async (
    drawingBase64: string
  ) => {
    if (
      !drawingBase64 ||
      suppressAutosaveRef.current
    ) {
      return;
    }

    if (
      drawingBase64 ===
      lastSavedBase64Ref.current
    ) {
      return;
    }

    const [
      previewBase64,
      strokesData,
    ] = await Promise.all([
      pencilKitRef.current?.captureDrawing(),
      pencilKitRef.current?.exportDrawingStrokes(),
    ]);

    const nextDraft =
      await writeDrawingDraft({
        id: currentDraftIdRef.current,

        createdAt:
          currentDraftCreatedAtRef.current,

        creationStartedAt:
          creationStartedAtRef.current,

        durationSeconds:
          getCurrentDurationSeconds(),

        drawingBase64,

        previewBase64,

        pattern,

        strokesData,
      });

    currentDraftIdRef.current =
      nextDraft.id;

    currentDraftCreatedAtRef.current =
      nextDraft.createdAt;

    lastSavedBase64Ref.current =
      drawingBase64;
  };

  const queueAutosave = (
    drawingBase64: string
  ) => {
    latestBase64Ref.current =
      drawingBase64;

    if (suppressAutosaveRef.current) {
      return;
    }

    if (saveTimerRef.current) {
      clearTimeout(
        saveTimerRef.current
      );

      saveTimerRef.current = null;
    }

    saveTimerRef.current =
      setTimeout(() => {
        saveTimerRef.current = null;

        const latestBase64 =
          latestBase64Ref.current;

        if (!latestBase64) {
          return;
        }

        void persistDraft(
          latestBase64
        ).catch(() => {
          // 自动保存失败时不打断绘画
        });
      }, 1500);
  };

  const handleDrawChange = (
    event: {
      nativeEvent: {
        data: string;
      };
    }
  ) => {
    queueAutosave(
      event.nativeEvent.data
    );
  };

  const handleDrawEnd = (
    event: {
      nativeEvent: {
        data: string;
      };
    }
  ) => {
    queueAutosave(
      event.nativeEvent.data
    );

    void syncHistoryState();
  };

  /**
   * 撤销。
   */
  const handleUndo = async () => {
    if (!canUndo) {
      return;
    }

    try {
      await pencilKitRef.current?.undo();

      await syncHistoryState();
    } catch {
      // ignore
    }
  };

  /**
   * 重做。
   */
  const handleRedo = async () => {
    if (!canRedo) {
      return;
    }

    try {
      await pencilKitRef.current?.redo();

      await syncHistoryState();
    } catch {
      // ignore
    }
  };

  /**
   * 再次调出原生 PencilKit 工具栏。
   *
   * 原生工具栏负责：
   * - 钢笔
   * - 铅笔
   * - 马克笔
   * - 橡皮擦
   * - 笔刷粗细
   * - 颜色
   */
  const handleOpenTools = async () => {
    try {
      await pencilKitRef.current?.setupToolPicker();
    } catch {
      Alert.alert(
        '工具栏暂不可用',
        '请稍后再试。'
      );
    }
  };

  /**
   * 单独调出颜色选择器。
   */
  const handleOpenColorPicker =
    async () => {
      try {
        await pencilKitRef.current?.showColorPicker();
      } catch {
        Alert.alert(
          '颜色选择器暂不可用',
          '请使用 PencilKit 工具栏选择颜色。'
        );
      }
    };

  /**
   * 真正清空绘画。
   */
  const clearDrawingConfirmed =
    async () => {
      if (saveTimerRef.current) {
        clearTimeout(
          saveTimerRef.current
        );

        saveTimerRef.current = null;
      }

      suppressAutosaveRef.current = true;

      latestBase64Ref.current = null;
      lastSavedBase64Ref.current = null;

      const draftIdToDelete =
        currentDraftIdRef.current;

      currentDraftIdRef.current = null;

      currentDraftCreatedAtRef.current =
        null;

      creationStartedAtRef.current =
        Date.now();

      accumulatedDurationSecondsRef.current =
        0;

      sessionStartedAtRef.current =
        Date.now();

      try {
        await pencilKitRef.current?.clearDrawing();

        await deleteDrawingDraft(
          draftIdToDelete
        );

        setCanUndo(false);
        setCanRedo(false);
      } finally {
        setTimeout(() => {
          suppressAutosaveRef.current =
            false;
        }, 250);
      }
    };

  /**
   * 清空前二次确认。
   */
  const handleClear = () => {
    Alert.alert(
      '清空当前作品？',
      '当前所有上色内容将被删除，此操作无法恢复。',
      [
        {
          text: '取消',
          style: 'cancel',
        },
        {
          text: '清空',
          style: 'destructive',
          onPress: () => {
            void clearDrawingConfirmed();
          },
        },
      ]
    );
  };

  /**
   * 最终完成创作并保存到花园。
   */
  const handleSaveArtwork =
    async () => {
      if (isSaving) {
        return;
      }

      setIsSaving(true);

      try {
        if (saveTimerRef.current) {
          clearTimeout(
            saveTimerRef.current
          );

          saveTimerRef.current = null;
        }

        const drawingBase64 =
          await pencilKitRef.current?.getCanvasDataAsBase64();

        if (!drawingBase64) {
          Alert.alert(
            '还没有可保存的作品',
            '请先完成一些上色内容。'
          );

          return;
        }

        const [
          previewBase64,
          nativeColorAnalysis,
          strokesData,
        ] = await Promise.all([
          pencilKitRef.current?.captureDrawing(),

          pencilKitRef.current?.analyzeDrawingColors(),

          pencilKitRef.current?.exportDrawingStrokes(),
        ]);

        const colorAnalysis =
          normalizeColorAnalysis(
            nativeColorAnalysis ?? null
          );

        const creationEndedAt =
          Date.now();

        let finalPreviewBase64 =
          previewBase64 ?? null;

        if (captureTargetRef.current) {
          try {
            const captured =
              await captureRef(
                captureTargetRef,
                {
                  format: 'png',
                  quality: 1,
                  result: 'base64',
                },
              );

            if (captured) {
              finalPreviewBase64 =
                captured;
            }
          } catch {
            // PencilKit 自带 captureDrawing 仍可作为兜底。
          }
        }

        if (!finalPreviewBase64) {
          Alert.alert(
            '保存失败',
            '没有生成作品预览，请稍后再试。',
          );

          return;
        }

        const artwork =
          await saveFinishedArtwork({
            drawingData:
              drawingBase64,

            previewBase64:
              finalPreviewBase64,

            pattern,

            creationSession,

            creationStartedAt:
              creationStartedAtRef.current,

            creationEndedAt,

            colorAnalysis,

            strokesData:
              strokesData ?? null,
          });

        suppressAutosaveRef.current =
          true;

        latestBase64Ref.current = null;
        lastSavedBase64Ref.current = null;

        const draftIdToDelete =
          currentDraftIdRef.current;

        currentDraftIdRef.current = null;

        currentDraftCreatedAtRef.current =
          null;

        await deleteDrawingDraft(
          draftIdToDelete
        );

        Alert.alert(
          '创作完成',
          '作品已经保存。',
          [
            {
              text: '继续',
              onPress: () =>
                onSaved(artwork),
            },
          ]
        );
      } catch {
        Alert.alert(
          '保存失败',
          '请稍后再试。'
        );
      } finally {
        setIsSaving(false);
      }
    };

  const resolvedPatternUri =
    selectedPatternAsset !== undefined
      ? Image.resolveAssetSource(
          selectedPatternAsset
        )?.uri ?? ''
      : '';

  return (
    <ScreenContainer horizontalPadding={false} backgroundColor="#F7FAFA">
      <StatusBar style="dark" />

      <View
        style={[
          styles.container,
          {
            paddingHorizontal: layout.contentPadding,
            paddingTop: layout.isTablet ? 12 : 14,
            paddingBottom: layout.isTablet ? 12 : 14,
          },
        ]}
      >
        {/* 顶部 */}
        <View style={styles.topBar}>
          <TouchableOpacity
            style={styles.iconBtn}
            onPress={onBack}
            activeOpacity={0.75}
          >
            <Ionicons
              name="arrow-back"
              size={28}
              color="#263238"
            />
          </TouchableOpacity>

          <View
            style={styles.titleWrap}
          >
            <Text
              style={styles.title}
              numberOfLines={1}
            >
              {pattern?.name ??
                '曼陀罗创作'}
            </Text>

            <Text
              style={styles.subtitle}
            >
              {initialDraft
                ? '已恢复上次草稿'
                : '自由上色'}
            </Text>
          </View>

          <TouchableOpacity
            style={[
              styles.saveBtn,
              isSaving &&
                styles.saveBtnDisabled,
            ]}
            onPress={() =>
              void handleSaveArtwork()
            }
            activeOpacity={0.8}
            disabled={isSaving}
          >
            {isSaving ? (
              <ActivityIndicator
                size="small"
                color="#FFFFFF"
              />
            ) : (
              <>
                <Ionicons
                  name="checkmark"
                  size={20}
                  color="#FFFFFF"
                />

                <Text
                  style={
                    styles.saveBtnText
                  }
                >
                  完成
                </Text>
              </>
            )}
          </TouchableOpacity>
        </View>

        <View
          style={[
            styles.workspace,
            {
              flexDirection: isWideLayout ? 'row' : 'column',
              gap: isWideLayout ? 18 : 0,
            },
          ]}
        >
        {/* PencilKit 画布 */}
        <View
          ref={captureTargetRef}
          collapsable={false}
          style={[styles.canvasShell, { width: canvasSize, height: canvasSize }]}
        >
          {!isReady ? (
            <View
              style={
                styles.loadingOverlay
              }
            >
              <ActivityIndicator
                size="large"
                color="#18B7AA"
              />

              <Text
                style={
                  styles.loadingText
                }
              >
                正在准备画布…
              </Text>
            </View>
          ) : null}

          <PencilKitView
            ref={pencilKitRef}
            style={styles.canvas}
            imagePath={
              resolvedPatternUri
                ? {
                    uri:
                      resolvedPatternUri,

                    /**
                     * 现在素材已经是透明背景，
                     * 因此可以安全改变线稿颜色。
                     */
                    tintColor:
                      pattern?.draftColor,
                  }
                : undefined
            }
            onDrawChange={
              handleDrawChange
            }
            onDrawEnd={handleDrawEnd}
            onCanUndoChanged={(
              event
            ) =>
              setCanUndo(
                event.nativeEvent.canUndo
              )
            }
            onCanRedoChanged={(
              event
            ) =>
              setCanRedo(
                event.nativeEvent.canRedo
              )
            }
          />
        </View>

        <View
          style={[
            styles.sidePanel,
            isWideLayout && { width: 290 },
          ]}
        >
        <View style={styles.studioPanel}>
          <Text style={styles.sectionLabel}>画笔类型</Text>
          <BrushPicker
            value={selectedBrush}
            onChange={handleSelectBrush}
          />
          <Text
            style={[
              styles.sectionLabel,
              styles.sectionLabelSpaced,
            ]}
          >
            绘画工具
          </Text>
          <View style={styles.toolChoices}>
            <TouchableOpacity style={styles.toolChoice} onPress={() => void handleOpenColorPicker()}>
              <Ionicons name="color-palette-outline" size={24} color="#7C9E86" />
              <Text style={styles.toolChoiceText}>选择颜色</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.toolChoice} onPress={() => void handleOpenTools()}>
              <Ionicons name="brush-outline" size={24} color="#7C9E86" />
              <Text style={styles.toolChoiceText}>画笔与粗细</Text>
            </TouchableOpacity>
          </View>
          <Text style={styles.saveStatusText}>
            当前画笔：{activeBrushPreset.name} · 草稿自动保存
          </Text>
        </View>

        {/* 底部工具栏 */}
        <View style={styles.toolbar}>
          <ToolButton
            icon="arrow-undo-outline"
            label="撤销"
            disabled={!canUndo}
            onPress={() =>
              void handleUndo()
            }
          />

          <ToolButton
            icon="arrow-redo-outline"
            label="重做"
            disabled={!canRedo}
            onPress={() =>
              void handleRedo()
            }
          />

          <ToolButton
            icon="trash-outline"
            label="清空"
            danger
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
};

function ToolButton({
  icon,
  label,
  onPress,
  disabled = false,
  danger = false,
}: ToolButtonProps) {
  return (
    <TouchableOpacity
      style={[
        styles.toolButton,
        disabled &&
          styles.toolButtonDisabled,
      ]}
      onPress={onPress}
      disabled={disabled}
      activeOpacity={0.72}
    >
      <View
        style={[
          styles.toolIconCircle,
          danger &&
            styles.toolIconCircleDanger,
        ]}
      >
        <Ionicons
          name={icon}
          size={24}
          color={
            disabled
              ? '#B0BEC5'
              : danger
                ? '#EF476F'
                : '#263238'
          }
        />
      </View>

      <Text
        style={[
          styles.toolLabel,
          disabled &&
            styles.toolLabelDisabled,
          danger &&
            styles.toolLabelDanger,
        ]}
      >
        {label}
      </Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: '#F7FAFA',
  },

  container: {
    flex: 1,
    backgroundColor: '#F7FAFA',
    paddingHorizontal: 18,
    paddingTop: 14,
    paddingBottom: 14,
  },
  workspace: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'space-evenly',
  },

  sidePanel: {
    width: '100%',
    justifyContent: 'center',
    gap: 12,
  },

  topBar: {
    minHeight: 58,

    flexDirection: 'row',

    alignItems: 'center',

    marginBottom: 10,
  },

  iconBtn: {
    width: 46,
    height: 46,

    alignItems: 'center',

    justifyContent: 'center',

    borderRadius: 23,

    backgroundColor: '#FFFFFF',

    borderWidth: 1,

    borderColor: '#E3E8EA',
  },

  titleWrap: {
    flex: 1,

    paddingHorizontal: 12,

    alignItems: 'center',
  },

  title: {
    color: '#263238',

    fontSize: 18,

    fontWeight: '700',
  },

  subtitle: {
    marginTop: 2,

    color: '#78909C',

    fontSize: 12,
  },

  saveBtn: {
    minWidth: 76,

    height: 42,

    borderRadius: 21,

    paddingHorizontal: 14,

    flexDirection: 'row',

    alignItems: 'center',

    justifyContent: 'center',

    gap: 4,

    backgroundColor: '#18B7AA',
  },

  saveBtnDisabled: {
    opacity: 0.55,
  },

  saveBtnText: {
    color: '#FFFFFF',

    fontSize: 14,

    fontWeight: '700',
  },

  canvasShell: {
    alignSelf: 'center',

    position: 'relative',

    borderRadius: 22,

    overflow: 'hidden',

    backgroundColor: '#FFFFFF',

    borderWidth: 1,

    borderColor: '#E0E8EA',
  },

  canvas: {
    ...StyleSheet.absoluteFillObject,

    backgroundColor: '#FFFFFF',
  },

  loadingOverlay: {
    ...StyleSheet.absoluteFillObject,

    zIndex: 10,

    alignItems: 'center',

    justifyContent: 'center',

    backgroundColor:
      'rgba(255,255,255,0.92)',
  },

  loadingText: {
    marginTop: 10,

    color: '#78909C',

    fontSize: 13,
  },

  saveStatusRow: {
    minHeight: 30,

    flexDirection: 'row',

    alignItems: 'center',

    justifyContent: 'center',

    gap: 5,
  },

  saveStatusText: {
    color: '#9A9589',

    fontSize: 12,
  },

  studioPanel: {
    marginTop: 0,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 20,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#EBE4D8',
  },
  sectionLabel: { fontSize: 12, fontWeight: '700', color: '#78735F', marginBottom: 8 },
  sectionLabelSpaced: { marginTop: 10 },
  toolChoices: { flexDirection: 'row', gap: 10, marginBottom: 10 },
  toolChoice: { flex: 1, height: 58, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, borderRadius: 14, backgroundColor: '#F3F4EA' },
  toolChoiceText: { color: '#46584B', fontSize: 13, fontWeight: '600' },

  toolbar: {
    marginTop: 0,
    minHeight: 62,

    borderRadius: 20,

    backgroundColor: '#FFFFFF',

    borderWidth: 1,

    borderColor: '#E3E8EA',

    flexDirection: 'row',

    alignItems: 'center',

    justifyContent: 'space-around',

    paddingHorizontal: 6,

    paddingVertical: 8,
  },

  toolButton: {
    flex: 1,

    alignItems: 'center',

    justifyContent: 'center',
  },

  toolButtonDisabled: {
    opacity: 0.55,
  },

  toolIconCircle: {
    width: 42,

    height: 42,

    borderRadius: 21,

    alignItems: 'center',

    justifyContent: 'center',

    backgroundColor: '#F1F6F6',
  },

  toolIconCircleDanger: {
    backgroundColor: '#FFF0F3',
  },

  toolLabel: {
    marginTop: 4,

    color: '#455A64',

    fontSize: 11,

    fontWeight: '600',
  },

  toolLabelDisabled: {
    color: '#B0BEC5',
  },

  toolLabelDanger: {
    color: '#EF476F',
  },
});
