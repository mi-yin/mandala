import { Ionicons } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useMemo, useState } from 'react';
import { Alert, Image, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { ScreenContainer } from '../components/layout/ScreenContainer';
import { fs, ms, s, useResponsiveLayout, vs } from '../styles/responsive';
import {
  deleteDrawingDraft,
  getDraftUpdatedAtLabel,
  readDrawingDrafts,
  type DrawingDraftPayload,
} from '../storage/drawingDraftStore';
import { getPatternById, patternCatalog } from '../data/patternCatalog';

type HistoryScreenProps = {
  onBack: () => void;
  onMood: () => void;
  onPickPattern: () => void;
  onRestoreDraft: (draft: DrawingDraftPayload) => void;
};

const LEGACY_PATTERN_NAME_TO_ID: Record<string, string> = {
  '宁静之海': 'calm-sea',
  '内在之光': 'inner-light',
  '欲望之焰': 'desire-flame',
  '绽放之心': 'blooming-heart',
  '专注之蕴': 'focus-core',
  '平衡之轮': 'balance-wheel',
};

function getDraftPatternAsset(
  draft: DrawingDraftPayload,
) {
  const draftPattern = draft.pattern;

  if (!draftPattern) {
    return patternCatalog[0].asset;
  }

  const legacyId =
    LEGACY_PATTERN_NAME_TO_ID[
      draftPattern.name
    ];

  const pattern =
    (draftPattern.id
      ? getPatternById(draftPattern.id)
      : null) ??
    (legacyId
      ? getPatternById(legacyId)
      : null) ??
    patternCatalog.find(
      (item) =>
        item.name ===
        draftPattern.name,
    ) ??
    patternCatalog[0];

  return pattern.asset;
}

function formatDraftDuration(
  durationSeconds: number,
) {
  if (durationSeconds < 60) {
    return '不足 1 分钟';
  }

  const minutes =
    Math.floor(
      durationSeconds / 60
    );

  if (minutes < 60) {
    return `已绘制 ${minutes} 分钟`;
  }

  const hours =
    Math.floor(minutes / 60);

  const remainingMinutes =
    minutes % 60;

  return remainingMinutes > 0
    ? `已绘制 ${hours} 小时 ${remainingMinutes} 分钟`
    : `已绘制 ${hours} 小时`;
}

export function HistoryScreen({ onBack, onMood, onPickPattern, onRestoreDraft }: HistoryScreenProps) {
  const layout = useResponsiveLayout();
  const styles = useMemo(() => createStyles(layout), [layout]);

  const contentWidth =
    Math.min(layout.width, layout.contentMaxWidth) -
    layout.contentPadding * 2;

  const cardWidth =
    (contentWidth -
      layout.gridGap * (layout.gridColumns - 1)) /
    layout.gridColumns;

  const [drafts, setDrafts] = useState<DrawingDraftPayload[]>([]);

  useEffect(() => {
    let cancelled = false;

    const loadDrafts = async () => {
      const nextDrafts = await readDrawingDrafts();
      if (!cancelled) {
        setDrafts(nextDrafts);
      }
    };

    void loadDrafts();

    return () => {
      cancelled = true;
    };
  }, []);

  const handleDeleteDraft = (draft: DrawingDraftPayload) => {
    Alert.alert('删除草稿', '删除后无法恢复，确定要删除吗？', [
      { text: '取消', style: 'cancel' },
      {
        text: '删除',
        style: 'destructive',
        onPress: async () => {
          await deleteDrawingDraft(draft.id);
          setDrafts((items) => items.filter((item) => item.id !== draft.id));
        },
      },
    ]);
  };

  const handleRestoreDraft = (nextDraft: DrawingDraftPayload) => {
    Alert.alert('继续绘画', '是否继续编辑这个草稿？', [
      { text: '取消', style: 'cancel' },
      {
        text: '继续',
        onPress: () => onRestoreDraft(nextDraft),
      },
    ]);
  };

  return (
    <ScreenContainer horizontalPadding={false} backgroundColor="#F4F7F8">
      <StatusBar style="dark" />
      <View style={styles.container}>
        <View style={styles.topBar}>
          <TouchableOpacity style={styles.iconBtn} onPress={onBack} activeOpacity={0.75}>
            <Ionicons name="arrow-back" size={s(24)} color="#263238" />
          </TouchableOpacity>
          <Text style={styles.title}>历史</Text>
          <View style={styles.iconBtn} />
        </View>

        <View style={styles.content}>
          {drafts.length > 0 ? (
            <View
              style={[
                styles.draftGrid,
                { columnGap: layout.gridGap, rowGap: layout.gridGap },
              ]}
            >
              {drafts.map((draft) => (
                <View key={draft.id} style={[styles.draftCard, { width: cardWidth }]}>
                  <View style={styles.previewBox}>
                    <Image
                      source={getDraftPatternAsset(draft)}
                      style={[
                        styles.previewPattern,
                        draft.pattern?.draftColor ? { tintColor: draft.pattern.draftColor } : null,
                      ]}
                      resizeMode="contain"
                    />
                    {draft.previewBase64 ? (
                      <Image
                        source={{ uri: `data:image/png;base64,${draft.previewBase64}` }}
                        style={styles.previewDrawing}
                        resizeMode="contain"
                      />
                    ) : null}
                  </View>
                  <View style={styles.cardFooter}>
                    <View style={styles.draftInfo}>
                      <Text style={styles.draftTitle}>{draft.pattern?.name ?? '当前草稿'}</Text>
                      <Text style={styles.draftMeta}>
                        {getDraftUpdatedAtLabel(draft.updatedAt)}
                        {' · '}
                        {formatDraftDuration(draft.durationSeconds)}
                      </Text>
                    </View>
                    <View style={styles.actionRow}>
                      <TouchableOpacity style={styles.restoreBtn} activeOpacity={0.85} onPress={() => handleRestoreDraft(draft)}>
                        <Ionicons name="brush-outline" size={18} color="#FFFFFF" />
                        <Text style={styles.restoreText}>继续</Text>
                      </TouchableOpacity>
                      <TouchableOpacity style={styles.deleteBtn} activeOpacity={0.85} onPress={() => handleDeleteDraft(draft)}>
                        <Ionicons name="trash-outline" size={18} color="#D94A4A" />
                        <Text style={styles.deleteText}>删除</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                </View>
              ))}
            </View>
          ) : (
            <View style={styles.empty}>
              <Ionicons name="time-outline" size={72} color="#B7C9CE" />
              <Text style={styles.emptyTitle}>暂无历史草稿</Text>
              <Text style={styles.emptyDesc}>
                未完成的数字绘画会自动保存在这里
              </Text>
            </View>
          )}
        </View>
      </View>

      <View style={styles.bottomNav}>
        <TouchableOpacity style={styles.navItem} activeOpacity={0.8} onPress={onMood}>
          <Ionicons name="pulse-outline" size={s(24)} color="#78909C" />
          <Text style={styles.navText}>心情</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.navItem} activeOpacity={0.8} onPress={onPickPattern}>
          <Ionicons name="color-palette-outline" size={s(24)} color="#78909C" />
          <Text style={styles.navText}>选择图案</Text>
        </TouchableOpacity>
        <View style={styles.navItem}>
          <Ionicons name="time-outline" size={s(24)} color="#18B7AA" />
          <Text style={styles.navActiveText}>历史</Text>
          <View style={styles.navIndicator} />
        </View>
      </View>
    </ScreenContainer>
  );
}

function createStyles(layout: ReturnType<typeof useResponsiveLayout>) {
  const cardWidth =
    (Math.min(layout.width, layout.contentMaxWidth) -
      layout.contentPadding * 2 -
      layout.gridGap * (layout.gridColumns - 1)) /
    layout.gridColumns;

  return StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: '#F4F7F8',
      paddingHorizontal: layout.contentPadding,
      paddingTop: layout.isTablet ? vs(12) : ms(10),
    },
    topBar: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      minHeight: layout.topBarHeight,
      marginBottom: ms(16),
    },
    iconBtn: {
      width: s(44),
      height: s(44),
      alignItems: 'center',
      justifyContent: 'center',
    },
    title: {
      fontSize: fs(26),
      fontWeight: '700',
      color: '#263238',
    },
    content: {
      flex: 1,
    },
    draftGrid: {
      flexDirection: 'row',
      flexWrap: 'wrap',
    },
    draftCard: {
      width: cardWidth,
      borderRadius: ms(16),
      backgroundColor: '#FFFFFF',
      padding: ms(12),
      shadowColor: '#78909C',
      shadowOffset: { width: 0, height: 6 },
      shadowOpacity: 0.1,
      shadowRadius: 14,
      elevation: 3,
    },
    previewBox: {
      aspectRatio: 1,
      borderRadius: ms(12),
      backgroundColor: '#F8FAFA',
      overflow: 'hidden',
      position: 'relative',
    },
    previewPattern: {
      ...StyleSheet.absoluteFillObject,
      width: '100%',
      height: '100%',
      opacity: 0.18,
    },
    previewDrawing: {
      ...StyleSheet.absoluteFillObject,
      width: '100%',
      height: '100%',
    },
    cardFooter: {
      marginTop: ms(12),
      minHeight: vs(54),
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: ms(8),
    },
    draftInfo: {
      flex: 1,
      minWidth: 0,
    },
    draftTitle: {
      fontSize: fs(16),
      fontWeight: '700',
      color: '#263238',
    },
    draftMeta: {
      marginTop: ms(4),
      fontSize: fs(12),
      color: '#78909C',
    },
    actionRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'flex-end',
      gap: ms(6),
    },
    restoreBtn: {
      height: vs(36),
      minWidth: s(62),
      paddingHorizontal: ms(10),
      borderRadius: ms(18),
      backgroundColor: '#18B7AA',
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: ms(4),
    },
    restoreText: {
      fontSize: fs(12),
      fontWeight: '700',
      color: '#FFFFFF',
    },
    deleteBtn: {
      height: vs(36),
      minWidth: s(58),
      paddingHorizontal: ms(10),
      borderRadius: ms(18),
      backgroundColor: '#FFF3F3',
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: ms(4),
    },
    deleteText: {
      fontSize: fs(12),
      fontWeight: '700',
      color: '#D94A4A',
    },
    empty: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      paddingBottom: vs(60),
    },
    emptyTitle: {
      marginTop: ms(14),
      fontSize: fs(20),
      fontWeight: '700',
      color: '#263238',
    },
    emptyDesc: {
      marginTop: ms(6),
      fontSize: fs(14),
      color: '#78909C',
    },
    bottomNav: {
      minHeight: vs(68),
      borderTopWidth: 1,
      borderTopColor: '#E3E8EA',
      backgroundColor: '#FAFBFB',
      flexDirection: 'row',
      justifyContent: 'space-evenly',
      alignItems: 'center',
    },
    navItem: {
      alignItems: 'center',
      justifyContent: 'center',
      minWidth: s(84),
    },
    navText: {
      marginTop: ms(3),
      fontSize: fs(12),
      color: '#78909C',
    },
    navActiveText: {
      marginTop: ms(3),
      fontSize: fs(12),
      color: '#18B7AA',
      fontWeight: '600',
    },
    navIndicator: {
      marginTop: ms(4),
      width: s(28),
      height: s(5),
      borderRadius: ms(3),
      backgroundColor: '#18B7AA',
    },
  });
}
