import { Ionicons } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import { useMemo, useState } from 'react';
import {
  Image,
  SafeAreaView,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

import { PatternDraftColorPicker } from '../components/PatternDraftColorPicker';
import { corePatterns } from '../data/patternCatalog';
import { patternRecommendStyles as styles } from '../styles/PatternRecommendStyles';
import type {
  CreationRecommendation,
  CreationSelectedPattern,
} from '../types/creationSession';

type PatternRecommendScreenProps = {
  onBack: () => void;
  onOpenSettings: () => void;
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
    useState(
    initialDraftColor
  );

  const [rotation, setRotation] = useState(0);

  const canContinue = Boolean(selectedPattern);

  /**
   * 推荐页只使用 6 张精选图案。
   *
   * recommendation.patternIds 中保存的仍然是：
   * calm-sea
   * inner-light
   * desire-flame
   * blooming-heart
   * focus-core
   * balance-wheel
   *
   * 因此原来的情绪推荐逻辑可以继续使用。
   */
  const recommendedItems = useMemo(() => {
    const byId = new Map(
      corePatterns.map((pattern) => [
        pattern.id,
        pattern,
      ])
    );

    const recommendationOrder =
      recommendation?.patternIds ?? [];

    const ordered = recommendationOrder
      .map((id) => byId.get(id))
      .filter(
        (
          pattern
        ): pattern is (typeof corePatterns)[number] =>
          Boolean(pattern)
      );

    /**
     * 推荐逻辑通常会优先给出前三张。
     * 这里把其余精选图补到后面，
     * 最终推荐页始终只显示精选 6 张。
     */
    corePatterns.forEach((pattern) => {
      if (
        !ordered.some(
          (item) => item.id === pattern.id
        )
      ) {
        ordered.push(pattern);
      }
    });

    if (
      !ordered.length ||
      rotation === 0
    ) {
      return ordered;
    }

    const offset =
      rotation % ordered.length;

    return [
      ...ordered.slice(offset),
      ...ordered.slice(0, offset),
    ];
  }, [recommendation, rotation]);

  const moodLabel =
    moodText.trim() ||
    '暂未记录具体心情';

  const primaryRecommendationIds = new Set(
    (recommendation?.patternIds ?? []).slice(0, 3)
  );

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar style="dark" />

      <View style={styles.container}>
        <ScrollView
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.topBar}>
            <TouchableOpacity
              style={styles.backBtn}
              onPress={onBack}
              activeOpacity={0.75}
            >
              <Ionicons
                name="arrow-back"
                size={36}
                color="#263238"
              />
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.settingBtn}
              activeOpacity={0.75}
              onPress={onOpenSettings}
              accessibilityLabel="打开设置"
            >
              <Ionicons
                name="settings-outline"
                size={32}
                color="#263238"
              />
            </TouchableOpacity>
          </View>

          <View style={styles.titleRow}>
            <Text style={styles.title}>
              为你推荐
            </Text>
          </View>

          <Text style={styles.subtitle}>
            根据你的心情，为你精选图案
          </Text>

          <View style={styles.moodSummaryCard}>
            <View
              style={styles.moodSummaryHeader}
            >
              <Ionicons
                name="chatbubble-ellipses-outline"
                size={22}
                color="#18B7AA"
              />

              <Text
                style={styles.moodSummaryLabel}
              >
                刚刚记录
              </Text>
            </View>

            <Text
              style={styles.moodSummaryText}
              numberOfLines={2}
            >
              {moodLabel}
            </Text>

            <Text
              style={styles.recommendReason}
            >
              {recommendation?.reason ??
                '先从平衡、宁静和温暖三个方向为你推荐。'}
            </Text>
          </View>

          <PatternDraftColorPicker
            value={selectedDraftColor}
            onChange={(draftColor) => {
              setSelectedDraftColor(
                draftColor
              );

              setSelectedPattern(
                (current) =>
                  current
                    ? {
                        ...current,
                        draftColor,
                      }
                    : current
              );
            }}
          />

          <View style={styles.grid}>
            {recommendedItems.map(
              (item) => (
                <TouchableOpacity
                  key={item.id}
                  style={[
                    styles.card,
                    selectedPattern?.id ===
                      item.id &&
                      styles.cardSelected,
                  ]}
                  activeOpacity={0.9}
                  onPress={() =>
                    setSelectedPattern(
                      (previous) =>
                        previous?.id ===
                        item.id
                          ? null
                          : {
                              id: item.id,
                              name: item.name,
                              color:
                                item.color,
                              difficulty:
                                item.difficulty,
                              draftColor:
                                selectedDraftColor,
                            }
                    )
                  }
                >
                  {primaryRecommendationIds.has(
                    item.id
                  ) ? (
                    <View
                      style={
                        styles.recommendBadge
                      }
                    >
                      <Text
                        style={
                          styles.recommendBadgeText
                        }
                      >
                        推荐
                      </Text>
                    </View>
                  ) : null}

                  {selectedPattern?.id ===
                  item.id ? (
                    <View
                      style={
                        styles.checkBadge
                      }
                    >
                      <Ionicons
                        name="checkmark"
                        size={18}
                        color="#FAFBFB"
                      />
                    </View>
                  ) : null}

                  <View
                    style={styles.artWrap}
                  >
                    <Image
                      source={item.asset}
                      style={[
                        styles.artImage,
                        {
                          tintColor:
                            selectedDraftColor,
                        },
                      ]}
                      resizeMode="contain"
                    />

                    <Text
                      style={
                        styles.patternName
                      }
                    >
                      {item.name}
                    </Text>
                  </View>
                </TouchableOpacity>
              )
            )}
          </View>

          <View style={styles.actionRow}>
            <TouchableOpacity
              style={[
                styles.continueBtn,
                !canContinue &&
                  styles.continueBtnDisabled,
              ]}
              activeOpacity={0.85}
              disabled={!canContinue}
              onPress={() => {
                if (selectedPattern) {
                  onContinue?.(
                    selectedPattern
                  );
                }
              }}
            >
              <Text
                style={[
                  styles.continueBtnText,
                  !canContinue &&
                    styles.continueBtnTextDisabled,
                ]}
              >
                进入绘画
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.selfPickBtn}
              activeOpacity={0.85}
              onPress={onPickPattern}
            >
              <Text
                style={
                  styles.selfPickBtnText
                }
              >
                自己选图案
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.refreshBtn}
              activeOpacity={0.85}
              onPress={() => {
                setSelectedPattern(null);

                setRotation(
                  (current) =>
                    current + 2
                );
              }}
            >
              <Ionicons
                name="reload"
                size={24}
                color="#36A3FF"
              />

              <Text
                style={styles.refreshText}
              >
                换一批
              </Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </View>
    </SafeAreaView>
  );
}