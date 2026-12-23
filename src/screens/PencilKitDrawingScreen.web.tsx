import { Ionicons } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';

import {
  ActivityIndicator,
  Image,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

import { BrushPicker } from '../components/BrushPicker';
import {
  getBrushPreset,
  type BrushType,
} from '../data/brushCatalog';
import { getPatternById } from '../data/patternCatalog';

import type {
  DrawingDraftPayload,
} from '../storage/drawingDraftStore';

import {
  addSavedArtwork,
  type SavedArtwork,
} from '../storage/savedArtworkStore';

import type {
  CreationSelectedPattern,
  CreationSession,
} from '../types/creationSession';

type PencilKitDrawingScreenProps = {
  onBack: () => void;

  onSaved: (
    artwork: SavedArtwork
  ) => void;

  pattern:
    | CreationSelectedPattern
    | null;

  creationSession?:
    | CreationSession
    | null;

  initialDraft?:
    | DrawingDraftPayload
    | null;
};

export function PencilKitDrawingScreen({
  onBack,
  onSaved,
  pattern,
  creationSession,
  initialDraft,
}: PencilKitDrawingScreenProps) {
  const [isSaving, setIsSaving] =
    useState(false);

  const [selectedBrush, setSelectedBrush] =
    useState<BrushType>('pen');
  const activeBrushPreset =
    getBrushPreset(selectedBrush);

  const selectedPatternAsset =
    pattern?.id
      ? getPatternById(pattern.id)?.asset
      : undefined;

  const handlePreviewFinish =
    async () => {
      if (isSaving) {
        return;
      }

      setIsSaving(true);

      try {
        const creationEndedAt =
          Date.now();

        const creationStartedAt =
          creationSession?.startedAt ??
          creationEndedAt;

        const artwork =
          await addSavedArtwork({
            drawingBase64:
              'web-preview-drawing',

            previewBase64: null,

            pattern,

            colorAnalysis: null,

            strokesData: null,

            creationTiming: {
              creationStartedAt,

              creationEndedAt,

              durationSeconds:
                Math.max(
                  0,
                  Math.floor(
                    (creationEndedAt -
                      creationStartedAt) /
                      1000
                  )
                ),
            },

            creationSession:
              creationSession ?? null,
          });

        onSaved(artwork);
      } finally {
        setIsSaving(false);
      }
    };

  return (
    <View style={styles.safe}>
      <StatusBar style="dark" />

      <View style={styles.container}>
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
            >
              {pattern?.name ??
                '曼陀罗创作'}
            </Text>

            <Text
              style={styles.subtitle}
            >
              {initialDraft
                ? '草稿预览'
                : 'Web 工作台预览'}
            </Text>
          </View>

          <View
            style={styles.webBadge}
          >
            <Ionicons
              name="desktop-outline"
              size={15}
              color="#18B7AA"
            />

            <Text
              style={
                styles.webBadgeText
              }
            >
              Web
            </Text>
          </View>
        </View>

        <View
          style={styles.canvasShell}
        >
          {selectedPatternAsset ? (
            <Image
              source={
                selectedPatternAsset
              }
              resizeMode="contain"
              style={[
                styles.patternImage,

                pattern?.draftColor
                  ? {
                      tintColor:
                        pattern.draftColor,
                    }
                  : null,
              ]}
            />
          ) : null}

          <View
            style={styles.webNotice}
          >
            <Ionicons
              name="information-circle-outline"
              size={21}
              color="#18B7AA"
            />

            <Text
              style={
                styles.webNoticeText
              }
            >
              Web 端用于检查界面。
              真正绘画、Apple Pencil、
              橡皮擦、笔刷粗细和颜色工具
              需要 iOS Development Build。
            </Text>
          </View>
        </View>

        <View
          style={styles.saveStatusRow}
        >
          <Ionicons
            name="cloud-done-outline"
            size={16}
            color="#18B7AA"
          />

          <Text
            style={
              styles.saveStatusText
            }
          >
            iOS 端将自动保存草稿
          </Text>
        </View>

        <View style={styles.brushPanel}>
          <Text style={styles.brushPanelTitle}>
            画笔风格预览 · {activeBrushPreset.name}
          </Text>
          <BrushPicker
            value={selectedBrush}
            onChange={setSelectedBrush}
          />
        </View>

        <View style={styles.toolbar}>
          <PreviewTool
            icon="arrow-undo-outline"
            label="撤销"
          />

          <PreviewTool
            icon="arrow-redo-outline"
            label="重做"
          />

          <PreviewTool
            icon="brush-outline"
            label="画笔"
          />

          <PreviewTool
            icon="color-palette-outline"
            label="颜色"
          />

          <PreviewTool
            icon="trash-outline"
            label="清空"
            danger
          />
        </View>

        <TouchableOpacity
          style={[
            styles.finishButton,

            isSaving &&
              styles.finishButtonDisabled,
          ]}
          onPress={() =>
            void handlePreviewFinish()
          }
          disabled={isSaving}
          activeOpacity={0.82}
        >
          {isSaving ? (
            <ActivityIndicator
              color="#FFFFFF"
            />
          ) : (
            <>
              <Text
                style={
                  styles.finishButtonText
                }
              >
                模拟完成创作
              </Text>

              <Ionicons
                name="arrow-forward"
                size={20}
                color="#FFFFFF"
              />
            </>
          )}
        </TouchableOpacity>
      </View>
    </View>
  );
}

type PreviewToolProps = {
  icon:
    | 'arrow-undo-outline'
    | 'arrow-redo-outline'
    | 'brush-outline'
    | 'color-palette-outline'
    | 'trash-outline';

  label: string;

  danger?: boolean;
};

function PreviewTool({
  icon,
  label,
  danger = false,
}: PreviewToolProps) {
  return (
    <View style={styles.toolButton}>
      <View
        style={[
          styles.toolIconCircle,

          danger &&
            styles.toolIconCircleDanger,
        ]}
      >
        <Ionicons
          name={icon}
          size={23}
          color={
            danger
              ? '#EF476F'
              : '#78909C'
          }
        />
      </View>

      <Text
        style={[
          styles.toolLabel,

          danger &&
            styles.toolLabelDanger,
        ]}
      >
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,

    minHeight: '100vh' as never,

    backgroundColor: '#F7FAFA',
  },

  container: {
    flex: 1,

    width: '100%',

    maxWidth: 520,

    alignSelf: 'center',

    paddingHorizontal: 20,

    paddingTop: 26,

    paddingBottom: 22,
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

    borderRadius: 23,

    alignItems: 'center',

    justifyContent: 'center',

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

  webBadge: {
    height: 38,

    borderRadius: 19,

    paddingHorizontal: 11,

    flexDirection: 'row',

    alignItems: 'center',

    gap: 4,

    backgroundColor: '#EAF9F7',
  },

  webBadgeText: {
    color: '#168D84',

    fontSize: 12,

    fontWeight: '700',
  },

  canvasShell: {
    flex: 1,

    minHeight: 440,

    position: 'relative',

    borderRadius: 22,

    overflow: 'hidden',

    alignItems: 'center',

    justifyContent: 'center',

    padding: 28,

    backgroundColor: '#FFFFFF',

    borderWidth: 1,

    borderColor: '#E0E8EA',
  },

  patternImage: {
    width: '92%',

    maxWidth: 380,

    aspectRatio: 1,
  },

  webNotice: {
    position: 'absolute',

    left: 18,

    right: 18,

    bottom: 18,

    borderRadius: 14,

    paddingHorizontal: 14,

    paddingVertical: 10,

    flexDirection: 'row',

    alignItems: 'center',

    gap: 8,

    backgroundColor:
      'rgba(234,249,247,0.95)',
  },

  webNoticeText: {
    flex: 1,

    color: '#607D8B',

    fontSize: 12,

    lineHeight: 18,
  },

  saveStatusRow: {
    minHeight: 32,

    flexDirection: 'row',

    alignItems: 'center',

    justifyContent: 'center',

    gap: 5,
  },

  saveStatusText: {
    color: '#78909C',

    fontSize: 12,
  },

  brushPanel: {
    marginBottom: 12,

    paddingHorizontal: 14,

    paddingVertical: 10,

    borderRadius: 16,

    borderWidth: 1,

    borderColor: '#EBE4D8',

    backgroundColor: '#FFFFFF',
  },

  brushPanelTitle: {
    marginBottom: 8,

    color: '#78735F',

    fontSize: 12,

    fontWeight: '700',
  },

  toolbar: {
    minHeight: 78,

    borderRadius: 20,

    backgroundColor: '#FFFFFF',

    borderWidth: 1,

    borderColor: '#E3E8EA',

    flexDirection: 'row',

    alignItems: 'center',

    justifyContent: 'space-around',

    paddingVertical: 8,
  },

  toolButton: {
    flex: 1,

    alignItems: 'center',

    justifyContent: 'center',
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

    color: '#78909C',

    fontSize: 11,

    fontWeight: '600',
  },

  toolLabelDanger: {
    color: '#EF476F',
  },

  finishButton: {
    marginTop: 14,

    minHeight: 52,

    borderRadius: 26,

    flexDirection: 'row',

    gap: 8,

    alignItems: 'center',

    justifyContent: 'center',

    backgroundColor: '#18B7AA',
  },

  finishButtonDisabled: {
    opacity: 0.55,
  },

  finishButtonText: {
    color: '#FFFFFF',

    fontSize: 16,

    fontWeight: '700',
  },
});