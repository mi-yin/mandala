import { useMemo, useState } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import {
  Image,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

import { PatternDraftColorPicker } from '../components/PatternDraftColorPicker';
import { ScreenContainer } from '../components/layout/ScreenContainer';
import { allPatterns } from '../data/patternCatalog';
import { createSelectPatternStyles } from '../styles/SelectPatternStyles';
import { useResponsiveLayout } from '../styles/responsive';
import type { CreationSelectedPattern } from '../types/creationSession';
import type { DefaultPatternDifficulty } from '../types/userProfile';

type SelectPatternScreenProps = {
  initialDifficulty?: DefaultPatternDifficulty;
  initialDraftColor?: string;
  onBack: () => void;
  onMood: () => void;
  onOpenHistory: () => void;
  onContinue?: (
    pattern: CreationSelectedPattern
  ) => void;
};

const levelTabs = [
  '全部',
  '简单',
  '中等',
  '困难',
];

function getInitialDifficultyTab(
  difficulty: DefaultPatternDifficulty
) {
  if (difficulty === 'easy') {
    return '简单';
  }

  if (difficulty === 'medium') {
    return '中等';
  }

  if (difficulty === 'hard') {
    return '困难';
  }

  return '全部';
}


function matchesDifficulty(
  tab: string,
  difficulty: 'easy' | 'medium' | 'hard'
) {
  if (tab === '全部') {
    return true;
  }

  if (tab === '简单') {
    return difficulty === 'easy';
  }

  if (tab === '中等') {
    return difficulty === 'medium';
  }

  return difficulty === 'hard';
}

export function SelectPatternScreen({
  onBack,
  onMood,
  onOpenHistory,
  onContinue,
  initialDifficulty = 'all',
  initialDraftColor = '#263238',
}: SelectPatternScreenProps) {
  const layout = useResponsiveLayout();
  const styles = useMemo(
    () => createSelectPatternStyles(layout),
    [layout],
  );

  const contentWidth =
    Math.min(layout.width, layout.contentMaxWidth) -
    layout.contentPadding * 2;

  const cardWidth =
    (contentWidth -
      layout.gridGap * (layout.gridColumns - 1)) /
    layout.gridColumns;

  const [selectedId, setSelectedId] =
    useState(
      allPatterns[0]?.id ?? ''
    );

  const [
    selectedDraftColor,
    setSelectedDraftColor,
  ] = useState(
      initialDraftColor
    );

  const [activeTab, setActiveTab] =
    useState(
      getInitialDifficultyTab(
        initialDifficulty
      )
    );

  /**
   * “换一批”只改变显示顺序，
   * 不会隐藏图库中的图案。
   *
   * 因此“全部”始终是 20 张。
   */
  const [rotation, setRotation] =
    useState(0);

  const rotationOffset =
    allPatterns.length > 0
      ? rotation % allPatterns.length
      : 0;

  const cards =
    rotationOffset === 0
      ? allPatterns
      : [
          ...allPatterns.slice(
            rotationOffset
          ),
          ...allPatterns.slice(
            0,
            rotationOffset
          ),
        ];

  /**
   * 根据难度筛选。
   */
  const filteredCards =
    cards.filter((card) =>
      matchesDifficulty(
        activeTab,
        card.difficulty
      )
    );

  /**
   * 如果切换难度后，
   * 原来的 selectedId 不在当前列表，
   * 默认使用当前筛选结果的第一张。
   */
  const selectedPattern =
    filteredCards.find(
      (card) =>
        card.id === selectedId
    ) ??
    filteredCards[0] ??
    cards[0];

  const handleContinue = () => {
    if (!selectedPattern) {
      return;
    }

    onContinue?.({
      id: selectedPattern.id,
      name: selectedPattern.name,
      color: selectedPattern.color,
      difficulty:
        selectedPattern.difficulty,
      draftColor:
        selectedDraftColor,
    });
  };

  return (
    <ScreenContainer
      horizontalPadding={false}
      backgroundColor="#FAFBFB"
    >
      <StatusBar style="dark" />

      <View style={styles.container}>
        <ScrollView
          contentContainerStyle={
            styles.content
          }
          showsVerticalScrollIndicator={
            false
          }
        >
          <View style={styles.topBar}>
            <TouchableOpacity
              style={styles.iconBtn}
              onPress={onBack}
              activeOpacity={0.75}
            >
              <Ionicons
                name="chevron-back"
                size={34}
                color="#263238"
              />
            </TouchableOpacity>

            <View
              style={styles.iconBtn}
            />
          </View>

          <View style={styles.titleRow}>
            <Text style={styles.title}>
              选择图案
            </Text>
          </View>

          <View style={styles.tabRow}>
            {levelTabs.map(
              (tab) => (
                <TouchableOpacity
                  key={tab}
                  style={[
                    styles.tabItem,
                    activeTab === tab
                      ? styles.tabActive
                      : null,
                  ]}
                  activeOpacity={0.85}
                  onPress={() =>
                    setActiveTab(tab)
                  }
                >
                  <Text
                    style={[
                      styles.tabText,
                      activeTab === tab
                        ? styles.tabTextActive
                        : null,
                    ]}
                  >
                    {tab}
                  </Text>
                </TouchableOpacity>
              )
            )}
          </View>

          <PatternDraftColorPicker
            value={selectedDraftColor}
            onChange={
              setSelectedDraftColor
            }
          />

          <View
            style={[
              styles.grid,
              {
                columnGap: layout.gridGap,
                rowGap: layout.gridGap,
              },
            ]}
          >
            {filteredCards.map(
              (item) => {
                const isSelected =
                  selectedPattern?.id ===
                  item.id;

                return (
                  <TouchableOpacity
                    key={item.id}
                    style={[
                      styles.card,
                      { width: cardWidth },
                      isSelected
                        ? styles.cardSelected
                        : null,
                    ]}
                    activeOpacity={0.85}
                    onPress={() =>
                      setSelectedId(
                        item.id
                      )
                    }
                  >
                    {isSelected ? (
                      <View
                        style={
                          styles.checkBadge
                        }
                      >
                        <Ionicons
                          name="checkmark"
                          size={22}
                          color="#FAFBFB"
                        />
                      </View>
                    ) : null}

                    <View
                      style={
                        styles.artCenter
                      }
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
                    </View>
                  </TouchableOpacity>
                );
              }
            )}
          </View>

          <TouchableOpacity
            style={styles.refreshBtn}
            activeOpacity={0.85}
            onPress={() => {
              setRotation(
                (current) =>
                  current + 4
              );

              setSelectedId('');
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

          <TouchableOpacity
            style={styles.continueBtn}
            activeOpacity={0.85}
            onPress={handleContinue}
            disabled={!selectedPattern}
          >
            <Text
              style={styles.continueText}
            >
              进入绘画
            </Text>
          </TouchableOpacity>
        </ScrollView>

        <View style={styles.bottomNav}>
          <TouchableOpacity
            style={styles.navItem}
            activeOpacity={0.8}
            onPress={onMood}
          >
            <Ionicons
              name="pulse-outline"
              size={32}
              color="#78909C"
            />

            <Text style={styles.navText}>
              心情
            </Text>
          </TouchableOpacity>

          <View style={styles.navItem}>
            <Ionicons
              name="color-palette-outline"
              size={32}
              color="#18B7AA"
            />

            <Text
              style={
                styles.navActiveText
              }
            >
              选择图案
            </Text>

            <View
              style={
                styles.navIndicator
              }
            />
          </View>

          <TouchableOpacity
            style={styles.navItem}
            activeOpacity={0.8}
            onPress={onOpenHistory}
          >
            <Ionicons
              name="time-outline"
              size={32}
              color="#78909C"
            />

            <Text style={styles.navText}>
              历史
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </ScreenContainer>
  );
}