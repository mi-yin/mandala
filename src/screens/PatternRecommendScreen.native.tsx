import { Ionicons } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import { useMemo, useState } from 'react';
import {
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

import { PatternDraftColorPicker } from '../components/PatternDraftColorPicker';
import { ScreenContainer } from '../components/layout/ScreenContainer';
import { corePatterns } from '../data/patternCatalog';
import {
  mobileColors,
  mobileLayout,
  mobileRadius,
  mobileSpacing,
  mobileTypography,
} from '../styles/mobileTokens';
import { fs, s, vs, useResponsiveLayout } from '../styles/responsive';
import type {
  CreationRecommendation,
  CreationSelectedPattern,
} from '../types/creationSession';

type PatternRecommendScreenProps = {
  onBack: () => void;
  onOpenSettings?: () => void;
  onPickPattern?: () => void;
  onContinue?: (pattern: CreationSelectedPattern) => void;
  moodText?: string;
  recommendation?: CreationRecommendation | null;
  initialDraftColor?: string;
};

export function PatternRecommendScreen({
  onBack,
  onOpenSettings,
  onPickPattern,
  onContinue,
  moodText = '',
  recommendation = null,
  initialDraftColor = '#263238',
}: PatternRecommendScreenProps) {
  const [selectedPattern, setSelectedPattern] =
    useState<CreationSelectedPattern | null>(null);

  const [selectedDraftColor, setSelectedDraftColor] =
    useState(initialDraftColor);

  const [rotation, setRotation] = useState(0);

  const layout = useResponsiveLayout();

  const contentWidth =
    Math.min(layout.width, layout.contentMaxWidth) -
    layout.contentPadding * 2;

  const cardWidth =
    (contentWidth -
      layout.gridGap * (layout.gridColumns - 1)) /
    layout.gridColumns;

  const canContinue = Boolean(selectedPattern);

  const recommendedItems = useMemo(() => {
    const byId = new Map(
      corePatterns.map((pattern) => [pattern.id, pattern]),
    );

    const ordered = (recommendation?.patternIds ?? [])
      .map((id) => byId.get(id))
      .filter(
        (
          pattern,
        ): pattern is (typeof corePatterns)[number] =>
          Boolean(pattern),
      );

    corePatterns.forEach((pattern) => {
      if (!ordered.some((item) => item.id === pattern.id)) {
        ordered.push(pattern);
      }
    });

    if (!ordered.length || rotation === 0) {
      return ordered;
    }

    const offset = rotation % ordered.length;

    return [
      ...ordered.slice(offset),
      ...ordered.slice(0, offset),
    ];
  }, [recommendation, rotation]);

  const moodLabel =
    moodText.trim() || '暂未记录具体心情';

  const primaryRecommendationIds = new Set(
    (recommendation?.patternIds ?? []).slice(0, 3),
  );

  return (
    <ScreenContainer
      edges={['top', 'bottom', 'left', 'right']}
      horizontalPadding={false}
      backgroundColor="#F7FAFA"
    >
      <StatusBar style="dark" />

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[
          styles.content,
          { paddingHorizontal: layout.contentPadding },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.topBar}>
          <TouchableOpacity
            style={styles.iconButton}
            onPress={onBack}
            activeOpacity={0.75}
          >
            <Ionicons
              name="arrow-back"
              size={s(25)}
              color={mobileColors.text}
            />
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.iconButton}
            onPress={onOpenSettings}
            activeOpacity={onOpenSettings ? 0.75 : 1}
            disabled={!onOpenSettings}
          >
            <Ionicons
              name="settings-outline"
              size={s(24)}
              color={mobileColors.text}
            />
          </TouchableOpacity>
        </View>

        <Text style={styles.title}>为你推荐</Text>

        <Text style={styles.subtitle}>
          根据你的心情，为你精选图案
        </Text>

        <View style={styles.moodCard}>
          <View style={styles.moodHeader}>
            <Ionicons
              name="chatbubble-ellipses-outline"
              size={s(18)}
              color={mobileColors.primary}
            />

            <Text style={styles.moodLabel}>刚刚记录</Text>
          </View>

          <Text
            style={styles.moodText}
            numberOfLines={2}
          >
            {moodLabel}
          </Text>

          <Text style={styles.reason}>
            {recommendation?.reason ??
              '先从平衡、宁静和温暖三个方向为你推荐。'}
          </Text>
        </View>

        <View style={styles.colorPickerWrap}>
          <PatternDraftColorPicker
            value={selectedDraftColor}
            onChange={(draftColor) => {
              setSelectedDraftColor(draftColor);

              setSelectedPattern((current) =>
                current
                  ? {
                      ...current,
                      draftColor,
                    }
                  : current,
              );
            }}
          />
        </View>

        <View style={[styles.grid, { columnGap: layout.gridGap, rowGap: layout.gridGap }]}>
          {recommendedItems.map((item) => {
            const selected = selectedPattern?.id === item.id;

            return (
              <TouchableOpacity
                key={item.id}
                style={[
                  styles.card,
                  { width: cardWidth },
                  selected && styles.cardSelected,
                ]}
                activeOpacity={0.88}
                onPress={() =>
                  setSelectedPattern((previous) =>
                    previous?.id === item.id
                      ? null
                      : {
                          id: item.id,
                          name: item.name,
                          color: item.color,
                          difficulty: item.difficulty,
                          draftColor: selectedDraftColor,
                        },
                  )
                }
              >
                {primaryRecommendationIds.has(item.id) ? (
                  <View style={styles.recommendBadge}>
                    <Text style={styles.recommendBadgeText}>
                      推荐
                    </Text>
                  </View>
                ) : null}

                {selected ? (
                  <View style={styles.checkBadge}>
                    <Ionicons
                      name="checkmark"
                      size={s(14)}
                      color="#FFFFFF"
                    />
                  </View>
                ) : null}

                <Image
                  source={item.asset}
                  style={[
                    styles.artImage,
                    {
                      tintColor: selectedDraftColor,
                    },
                  ]}
                  resizeMode="contain"
                />

                <Text
                  style={styles.patternName}
                  numberOfLines={1}
                >
                  {item.name}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <View style={styles.actions}>
          <TouchableOpacity
            style={[
              styles.continueButton,
              !canContinue && styles.continueButtonDisabled,
            ]}
            activeOpacity={0.85}
            disabled={!canContinue}
            onPress={() => {
              if (selectedPattern) {
                onContinue?.(selectedPattern);
              }
            }}
          >
            <Text
              style={[
                styles.continueText,
                !canContinue && styles.continueTextDisabled,
              ]}
            >
              进入绘画
            </Text>
          </TouchableOpacity>

          <View style={styles.secondaryRow}>
            <TouchableOpacity
              style={styles.secondaryButton}
              activeOpacity={0.8}
              onPress={onPickPattern}
            >
              <Text style={styles.secondaryText}>
                自己选图案
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.refreshButton}
              activeOpacity={0.8}
              onPress={() => {
                setSelectedPattern(null);
                setRotation((current) => current + 2);
              }}
            >
              <Ionicons
                name="reload"
                size={s(17)}
                color="#36A3FF"
              />
              <Text style={styles.refreshText}>换一批</Text>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  scroll: {
    flex: 1,
  },

  content: {
    paddingHorizontal: mobileLayout.screenHorizontal,
    paddingTop: mobileSpacing.xs,
    paddingBottom: mobileSpacing.xl,
  },

  topBar: {
    minHeight: mobileLayout.topBarHeight,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: mobileSpacing.sm,
  },

  iconButton: {
    width: mobileLayout.iconButton,
    height: mobileLayout.iconButton,
    borderRadius: mobileLayout.iconButton / 2,
    alignItems: 'center',
    justifyContent: 'center',
  },

  title: {
    ...mobileTypography.pageTitle,
    color: mobileColors.text,
    marginBottom: mobileSpacing.xxs,
  },

  subtitle: {
    ...mobileTypography.body,
    color: mobileColors.muted,
    marginBottom: mobileSpacing.md,
  },

  moodCard: {
    borderRadius: mobileRadius.md,
    borderWidth: 1,
    borderColor: '#D8E6E8',
    backgroundColor: 'rgba(255,255,255,0.78)',
    padding: mobileSpacing.md,
    marginBottom: mobileSpacing.md,
  },

  moodHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: mobileSpacing.xs,
    marginBottom: mobileSpacing.xs,
  },

  moodLabel: {
    fontSize: fs(14),
    lineHeight: fs(19),
    fontWeight: '700',
    color: mobileColors.primary,
  },

  moodText: {
    fontSize: fs(17),
    lineHeight: fs(23),
    fontWeight: '700',
    color: mobileColors.text,
    marginBottom: mobileSpacing.xs,
  },

  reason: {
    ...mobileTypography.body,
    color: mobileColors.muted,
  },

  colorPickerWrap: {
    marginBottom: mobileSpacing.md,
  },

  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'flex-start',
  },

  card: {
    width: '48%',
    minHeight: vs(150),
    borderRadius: mobileRadius.md,
    borderWidth: 1,
    borderColor: '#E0E8EA',
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: mobileSpacing.xs,
    paddingVertical: mobileSpacing.sm,
    position: 'relative',
  },

  cardSelected: {
    borderWidth: 2,
    borderColor: mobileColors.primary,
    backgroundColor: '#F1FCFA',
  },

  artImage: {
    width: s(106),
    height: s(106),
  },

  patternName: {
    marginTop: mobileSpacing.xxs,
    fontSize: fs(16),
    lineHeight: fs(21),
    fontWeight: '700',
    color: mobileColors.text,
  },

  recommendBadge: {
    position: 'absolute',
    left: mobileSpacing.xs,
    top: mobileSpacing.xs,
    borderRadius: mobileRadius.pill,
    paddingHorizontal: mobileSpacing.xs,
    paddingVertical: 3,
    backgroundColor: '#EAF8F6',
    zIndex: 2,
  },

  recommendBadgeText: {
    fontSize: fs(11),
    fontWeight: '700',
    color: mobileColors.primary,
  },

  checkBadge: {
    position: 'absolute',
    right: mobileSpacing.xs,
    top: mobileSpacing.xs,
    width: s(24),
    height: s(24),
    borderRadius: s(12),
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: mobileColors.primary,
    zIndex: 2,
  },

  actions: {
    marginTop: mobileSpacing.lg,
    gap: mobileSpacing.sm,
  },

  continueButton: {
    width: '100%',
    height: mobileLayout.buttonHeight,
    borderRadius: mobileRadius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: mobileColors.primary,
  },

  continueButtonDisabled: {
    backgroundColor: '#DDE6E7',
  },

  continueText: {
    fontSize: fs(17),
    fontWeight: '700',
    color: '#FFFFFF',
  },

  continueTextDisabled: {
    color: '#9AAEB6',
  },

  secondaryRow: {
    flexDirection: 'row',
    gap: mobileSpacing.sm,
  },

  secondaryButton: {
    flex: 1,
    height: vs(42),
    borderRadius: mobileRadius.pill,
    borderWidth: 1,
    borderColor: '#D8E2E4',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
  },

  secondaryText: {
    fontSize: fs(14),
    fontWeight: '600',
    color: mobileColors.text,
  },

  refreshButton: {
    width: s(104),
    height: vs(42),
    borderRadius: mobileRadius.pill,
    borderWidth: 1,
    borderColor: '#D8E2E4',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: mobileSpacing.xxs,
    backgroundColor: '#FFFFFF',
  },

  refreshText: {
    fontSize: fs(14),
    fontWeight: '600',
    color: '#36A3FF',
  },
});
