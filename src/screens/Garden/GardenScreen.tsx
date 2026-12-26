import {
  Ionicons,
  MaterialCommunityIcons,
} from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  ActivityIndicator,
  Animated,
  Easing,
  PanResponder,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  type LayoutChangeEvent,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native';

import { ScreenContainer } from '../../components/layout/ScreenContainer';
import {
  fs,
  ms,
  s,
  useResponsiveLayout,
  vs,
} from '../../styles/responsive';
import {
  readSavedArtworks,
  type SavedArtwork,
} from '../../storage/savedArtworkStore';
import { ColorGardenView } from './ColorGardenView';
import { EmotionGardenView } from './EmotionGardenView';
import { SecretGardenView } from './SecretGardenView';
import type { GardenTab } from './gardenUtils';
import {
  SECRET_GARDEN_PAGE_ORDER,
  getGardenPageIndex,
} from './secretGardenModel';
import { TimeGardenView } from './TimeGardenView';

const SERIF_FONT =
  Platform.select({
    ios: 'Songti SC',
    android: 'serif',
    default: 'serif',
  }) ?? 'serif';

type GardenScreenProps = {
  onBack: () => void;
  onHome: () => void;
  onStartCreate: () => void;
  onOpenArtwork: (artwork: SavedArtwork) => void;
  activeTab: GardenTab;
  onChangeTab: (tab: GardenTab) => void;
};

const PAGE_COUNT = SECRET_GARDEN_PAGE_ORDER.length;

export function GardenScreen({
  onBack,
  onStartCreate,
  onOpenArtwork,
  activeTab,
  onChangeTab,
}: GardenScreenProps) {
  const layout = useResponsiveLayout();
  const styles = useMemo(() => createStyles(layout), [layout]);
  const [artworks, setArtworks] = useState<SavedArtwork[]>([]);
  const [loading, setLoading] = useState(true);
  const [measuredPageWidth, setPageWidth] = useState(0);
  const [pagerReady, setPagerReady] = useState(false);
  // ScreenContainer 在 Web 端的内容宽度可直接由响应式指标得出，
  // 作为 onLayout 未触发时的兜底，避免分页容器停留在 0 宽。
  const fallbackPageWidth = Math.min(
    layout.width,
    layout.contentMaxWidth,
  );
  const pageWidth =
    Platform.OS === 'web'
      ? fallbackPageWidth
      : measuredPageWidth > 0
        ? measuredPageWidth
        : fallbackPageWidth;

  const pagerRef = useRef<ScrollView>(null);
  const pageWidthRef = useRef(0);
  const pagerOffsetRef = useRef(0);
  const settledIndexRef = useRef(getGardenPageIndex(activeTab));
  const pagerReadyRef = useRef(false);
  const lastPageWidthRef = useRef(0);
  const webSnapTimerRef = useRef<ReturnType<typeof setTimeout> | null>(
    null,
  );
  const dragFallbackTimerRef = useRef<ReturnType<typeof setTimeout> | null>(
    null,
  );
  const activeTabRef = useRef(activeTab);
  const onChangeTabRef = useRef(onChangeTab);

  pageWidthRef.current = pageWidth;
  pagerReadyRef.current = pagerReady;
  activeTabRef.current = activeTab;
  onChangeTabRef.current = onChangeTab;

  useEffect(() => {
    let cancelled = false;

    const loadArtworks = async () => {
      try {
        const savedArtworks = await readSavedArtworks();

        if (!cancelled) {
          setArtworks(savedArtworks);
        }
      } catch (error) {
        console.warn('[garden] Could not load artworks', error);
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    void loadArtworks();

    return () => {
      cancelled = true;
    };
  }, []);

  const clearPagerTimers = useCallback(() => {
    if (webSnapTimerRef.current) {
      clearTimeout(webSnapTimerRef.current);
      webSnapTimerRef.current = null;
    }

    if (dragFallbackTimerRef.current) {
      clearTimeout(dragFallbackTimerRef.current);
      dragFallbackTimerRef.current = null;
    }
  }, []);

  useEffect(
    () => () => {
      clearPagerTimers();
    },
    [clearPagerTimers],
  );

  const settleToNearestPage = useCallback((offsetX?: number) => {
    const width = pageWidthRef.current;

    if (width <= 0 || !pagerReadyRef.current) {
      return;
    }

    const rawOffset =
      typeof offsetX === 'number' ? offsetX : pagerOffsetRef.current;
    const nearest = Math.max(
      0,
      Math.min(PAGE_COUNT - 1, Math.round(rawOffset / width)),
    );
    const targetOffset = nearest * width;

    if (Math.abs(rawOffset - targetOffset) > 1.5) {
      pagerRef.current?.scrollTo({
        x: targetOffset,
        y: 0,
        animated: true,
      });
    }

    if (settledIndexRef.current !== nearest) {
      settledIndexRef.current = nearest;
      onChangeTabRef.current(SECRET_GARDEN_PAGE_ORDER[nearest]);
    }
  }, []);

  useLayoutEffect(() => {
    if (pageWidth <= 0) {
      return;
    }

    const targetIndex = getGardenPageIndex(activeTab);
    const targetX = targetIndex * pageWidth;

    if (!pagerReady) {
      settledIndexRef.current = targetIndex;
      lastPageWidthRef.current = pageWidth;
      pagerOffsetRef.current = targetX;
      pagerRef.current?.scrollTo({
        x: targetX,
        y: 0,
        animated: false,
      });

      const frame = requestAnimationFrame(() => {
        pagerRef.current?.scrollTo({
          x: targetX,
          y: 0,
          animated: false,
        });
        pagerOffsetRef.current = targetX;
        setPagerReady(true);
      });

      return () => cancelAnimationFrame(frame);
    }

    const widthChanged =
      lastPageWidthRef.current > 0 &&
      Math.abs(lastPageWidthRef.current - pageWidth) > 0.5;
    lastPageWidthRef.current = pageWidth;

    if (settledIndexRef.current === targetIndex) {
      if (widthChanged) {
        pagerRef.current?.scrollTo({
          x: targetX,
          y: 0,
          animated: false,
        });
        pagerOffsetRef.current = targetX;
      }

      return;
    }

    settledIndexRef.current = targetIndex;
    pagerRef.current?.scrollTo({
      x: targetX,
      y: 0,
      animated: !widthChanged,
    });
  }, [activeTab, pageWidth, pagerReady]);

  const handlePagerLayout = useCallback((event: LayoutChangeEvent) => {
    const nextWidth = event.nativeEvent.layout.width;

    setPageWidth((previous) => {
      if (Math.abs(previous - nextWidth) < 0.5) {
        return previous;
      }

      return nextWidth;
    });
  }, []);

  const handlePagerScroll = useCallback(
    (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      pagerOffsetRef.current = event.nativeEvent.contentOffset.x;

      if (Platform.OS !== 'web' || !pagerReadyRef.current) {
        return;
      }

      if (webSnapTimerRef.current) {
        clearTimeout(webSnapTimerRef.current);
      }

      webSnapTimerRef.current = setTimeout(() => {
        webSnapTimerRef.current = null;
        settleToNearestPage();
      }, 140);
    },
    [settleToNearestPage],
  );

  const handleScrollBeginDrag = useCallback(() => {
    clearPagerTimers();
  }, [clearPagerTimers]);

  const handleScrollEndDrag = useCallback(
    (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      pagerOffsetRef.current = event.nativeEvent.contentOffset.x;

      if (dragFallbackTimerRef.current) {
        clearTimeout(dragFallbackTimerRef.current);
      }

      dragFallbackTimerRef.current = setTimeout(() => {
        dragFallbackTimerRef.current = null;
        settleToNearestPage();
      }, 150);
    },
    [settleToNearestPage],
  );

  const handleMomentumScrollBegin = useCallback(() => {
    if (dragFallbackTimerRef.current) {
      clearTimeout(dragFallbackTimerRef.current);
      dragFallbackTimerRef.current = null;
    }
  }, []);

  const handleMomentumScrollEnd = useCallback(
    (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      clearPagerTimers();
      settleToNearestPage(event.nativeEvent.contentOffset.x);
    },
    [clearPagerTimers, settleToNearestPage],
  );

  const renderDimensionPage = (tab: Exclude<GardenTab, 'secret'>) => {
    const title =
      tab === 'time'
        ? '时间花园'
        : tab === 'emotion'
          ? '情绪花园'
          : '色彩花园';

    return (
      <View style={styles.dimensionPage}>
        <View style={styles.topBar}>
          <TouchableOpacity
            style={styles.iconBtn}
            onPress={onBack}
            activeOpacity={0.75}
            accessibilityRole="button"
            accessibilityLabel="返回"
          >
            <Ionicons
              name="chevron-back"
              size={s(24)}
              color="#263238"
            />
          </TouchableOpacity>
          <View style={styles.titleWrap}>
            <Text style={styles.title}>{title}</Text>
          </View>
          <View style={styles.iconBtn} />
        </View>

        {tab === 'time' ? (
          <TimeGardenView
            artworks={artworks}
            onStartCreate={onStartCreate}
            onOpenArtwork={onOpenArtwork}
          />
        ) : tab === 'emotion' ? (
          <EmotionGardenView
            artworks={artworks}
            onOpenArtwork={onOpenArtwork}
          />
        ) : (
          <ColorGardenView
            artworks={artworks}
            onOpenArtwork={onOpenArtwork}
          />
        )}
      </View>
    );
  };

  return (
    <ScreenContainer
      horizontalPadding={false}
      backgroundColor="#FAFBFB"
    >
      <StatusBar style="dark" />

      <View style={styles.root}>
        {loading ? (
          <View style={styles.loading}>
            <ActivityIndicator size="large" color="#18B7AA" />
            <Text style={styles.loadingText}>正在打开花园…</Text>
          </View>
        ) : (
          <>
            <View
              style={styles.pagerOuter}
              onLayout={handlePagerLayout}
            >
              {pageWidth > 0 ? (
                <ScrollView
                  ref={pagerRef}
                  horizontal
                  pagingEnabled
                  directionalLockEnabled
                  bounces={false}
                  decelerationRate="fast"
                  showsHorizontalScrollIndicator={false}
                  scrollEventThrottle={16}
                  onScroll={handlePagerScroll}
                  onScrollBeginDrag={handleScrollBeginDrag}
                  onScrollEndDrag={handleScrollEndDrag}
                  onMomentumScrollBegin={handleMomentumScrollBegin}
                  onMomentumScrollEnd={handleMomentumScrollEnd}
                  style={[
                    styles.pager,
                    { opacity: pagerReady ? 1 : 0 },
                  ]}
                  contentContainerStyle={{
                    width: pageWidth * PAGE_COUNT,
                    height: '100%',
                  }}
                >
                  {SECRET_GARDEN_PAGE_ORDER.map((tab) => (
                    <View
                      key={tab}
                      style={{
                        width: pageWidth,
                        height: '100%',
                      }}
                    >
                      {tab === 'secret' ? (
                        <SecretGardenView
                          artworks={artworks}
                          onBack={onBack}
                          onStartCreate={onStartCreate}
                          onOpenArtwork={onOpenArtwork}
                          isActive={activeTab === 'secret'}
                        />
                      ) : (
                        renderDimensionPage(tab)
                      )}
                    </View>
                  ))}
                </ScrollView>
              ) : null}
            </View>

            <GardenSwipeStatusBar
              activeTab={activeTab}
              onChangeTab={onChangeTab}
            />
          </>
        )}
      </View>
    </ScreenContainer>
  );
}

type GardenSwipeStatusBarProps = {
  activeTab: GardenTab;
  onChangeTab: (tab: GardenTab) => void;
};

function GardenSwipeStatusBar({
  activeTab,
  onChangeTab,
}: GardenSwipeStatusBarProps) {
  const layout = useResponsiveLayout();
  const styles = useMemo(
    () => createStatusBarStyles(layout),
    [layout],
  );
  const [barWidth, setBarWidth] = useState(0);
  const barProgress = useRef(
    new Animated.Value(activeTab === 'secret' ? 0 : 1),
  ).current;

  const barWidthRef = useRef(0);
  const barValueRef = useRef(activeTab === 'secret' ? 0 : 1);
  const barDraggingRef = useRef(false);
  const dragStartProgressRef = useRef(barValueRef.current);
  const activeTabRef = useRef(activeTab);
  const onChangeTabRef = useRef(onChangeTab);

  barWidthRef.current = barWidth;
  activeTabRef.current = activeTab;
  onChangeTabRef.current = onChangeTab;

  useEffect(() => {
    const listenerId = barProgress.addListener(({ value }) => {
      barValueRef.current = value;
    });

    return () => {
      barProgress.removeListener(listenerId);
    };
  }, [barProgress]);

  useEffect(() => {
    if (barDraggingRef.current || barWidth <= 0) {
      return;
    }

    const target = activeTab === 'secret' ? 0 : 1;

    if (Math.abs(barValueRef.current - target) < 0.005) {
      return;
    }

    const animation = Animated.timing(barProgress, {
      toValue: target,
      duration: 220,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    });

    animation.start();

    return () => animation.stop();
  }, [activeTab, barProgress, barWidth]);

  const barPanResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => false,
        onStartShouldSetPanResponderCapture: () => false,
        onMoveShouldSetPanResponder: (_event, gestureState) =>
          barWidthRef.current > 0 &&
          Math.abs(gestureState.dx) > 6 &&
          Math.abs(gestureState.dx) >
            Math.abs(gestureState.dy) * 1.15,
        onMoveShouldSetPanResponderCapture: (_event, gestureState) =>
          barWidthRef.current > 0 &&
          Math.abs(gestureState.dx) > 6 &&
          Math.abs(gestureState.dx) >
            Math.abs(gestureState.dy) * 1.15,
        onPanResponderGrant: () => {
          barProgress.stopAnimation();
          barDraggingRef.current = true;
          dragStartProgressRef.current = barValueRef.current;
        },
        onPanResponderMove: (_event, gestureState) => {
          const width = barWidthRef.current;

          if (!width) {
            return;
          }

          const next = Math.min(
            1,
            Math.max(
              0,
              dragStartProgressRef.current -
                gestureState.dx / width,
            ),
          );

          barProgress.setValue(next);
        },
        onPanResponderRelease: (_event, gestureState) => {
          barDraggingRef.current = false;
          const current = barValueRef.current;
          const target =
            gestureState.vx > 0.25
              ? 0
              : gestureState.vx < -0.25
                ? 1
                : current < 0.5
                  ? 0
                  : 1;
          const currentTab = activeTabRef.current;
          const nextTab: GardenTab =
            target === 0
              ? 'secret'
              : currentTab === 'secret'
                ? 'time'
                : currentTab;

          Animated.timing(barProgress, {
            toValue: target,
            duration: 220,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: false,
          }).start();

          if (nextTab !== currentTab) {
            onChangeTabRef.current(nextTab);
          }
        },
        onPanResponderTerminate: () => {
          barDraggingRef.current = false;
          const target =
            activeTabRef.current === 'secret' ? 0 : 1;

          Animated.timing(barProgress, {
            toValue: target,
            duration: 200,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: false,
          }).start();
        },
        onPanResponderTerminationRequest: () => false,
      }),
    [barProgress],
  );

  const handleBarLayout = useCallback((event: LayoutChangeEvent) => {
    const nextWidth = event.nativeEvent.layout.width;

    setBarWidth((previous) => {
      if (Math.abs(previous - nextWidth) < 0.5) {
        return previous;
      }

      return nextWidth;
    });
  }, []);

  const barTranslateX = barProgress.interpolate({
    inputRange: [0, 1],
    outputRange: [0, -Math.max(1, barWidth)],
    extrapolate: 'clamp',
  });

  const dimensionTabs = [
    {
      key: 'time' as const,
      label: '时间',
      renderIcon: (active: boolean) => (
        <Ionicons
          name="time-outline"
          size={s(22)}
          color={active ? '#18B7AA' : '#6F7B82'}
        />
      ),
    },
    {
      key: 'emotion' as const,
      label: '情绪',
      renderIcon: (active: boolean) => (
        <MaterialCommunityIcons
          name="heart-circle-outline"
          size={s(22)}
          color={active ? '#18B7AA' : '#6F7B82'}
        />
      ),
    },
    {
      key: 'color' as const,
      label: '色彩',
      renderIcon: (active: boolean) => (
        <Ionicons
          name="color-palette-outline"
          size={s(22)}
          color={active ? '#18B7AA' : '#6F7B82'}
        />
      ),
    },
  ];

  return (
    <View
      style={styles.statusBar}
      onLayout={handleBarLayout}
      {...barPanResponder.panHandlers}
    >
      {barWidth > 0 ? (
        <Animated.View
          style={[
            styles.track,
            {
              width: barWidth * 2,
              transform: [{ translateX: barTranslateX }],
            },
          ]}
        >
          <View
            style={[
              styles.secretPanel,
              { width: barWidth },
            ]}
            accessible
            accessibilityLabel="我的秘密花园，当前栏目，向左轻滑返回时间、情绪、色彩"
          >
            <MaterialCommunityIcons
              name="flower-tulip-outline"
              size={s(24)}
              color="#3F6B54"
            />
            <View style={styles.secretCopy}>
              <Text style={styles.secretTitle}>
                我的秘密花园
              </Text>
              <Text style={styles.secretHint}>
                向左轻滑返回三个维度
              </Text>
            </View>
          </View>

          <View
            style={[
              styles.dimensionPanel,
              { width: barWidth },
            ]}
          >
            {dimensionTabs.map((tab) => {
              const active = activeTab === tab.key;

              return (
                <TouchableOpacity
                  key={tab.key}
                  style={styles.dimensionTabItem}
                  activeOpacity={0.8}
                  onPress={() => onChangeTab(tab.key)}
                  accessibilityRole="button"
                  accessibilityLabel={`${tab.label}花园`}
                  accessibilityState={{ selected: active }}
                >
                  {tab.renderIcon(active)}
                  <Text
                    style={
                      active
                        ? [
                            styles.dimensionTabText,
                            styles.dimensionTabTextActive,
                          ]
                        : styles.dimensionTabText
                    }
                  >
                    {tab.label}
                  </Text>
                  {active ? (
                    <View
                      style={styles.dimensionTabIndicator}
                    />
                  ) : null}
                </TouchableOpacity>
              );
            })}
          </View>
        </Animated.View>
      ) : null}
    </View>
  );
}

function createStyles(
  layout: ReturnType<typeof useResponsiveLayout>,
) {
  return StyleSheet.create({
    root: {
      flex: 1,
      backgroundColor: '#FAFBFB',
    },
    loading: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
    },
    loadingText: {
      marginTop: ms(12),
      color: '#607D8B',
      fontSize: fs(14),
    },
    pagerOuter: {
      flex: 1,
    },
    pager: {
      flex: 1,
    },
    dimensionPage: {
      flex: 1,
      backgroundColor: '#FAFBFB',
      paddingHorizontal: layout.contentPadding,
      paddingTop: layout.isTablet ? vs(12) : ms(10),
    },
    topBar: {
      minHeight: layout.topBarHeight,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    iconBtn: {
      width: s(44),
      height: s(44),
      alignItems: 'center',
      justifyContent: 'center',
    },
    titleWrap: {
      alignItems: 'center',
    },
    title: {
      fontSize: fs(24),
      fontWeight: '700',
      color: '#263238',
    },
  });
}

function createStatusBarStyles(
  layout: ReturnType<typeof useResponsiveLayout>,
) {
  return StyleSheet.create({
    statusBar: {
      height: Math.max(vs(68), 64),
      backgroundColor: '#FFFFFF',
      overflow: 'hidden',
      shadowColor: '#78909C',
      shadowOffset: { width: 0, height: 6 },
      shadowOpacity: 0.12,
      shadowRadius: 16,
      elevation: 4,
    },
    track: {
      height: '100%',
      flexDirection: 'row',
    },
    secretPanel: {
      height: '100%',
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: ms(10),
      backgroundColor: '#FBF7EC',
      borderTopWidth: 1,
      borderTopColor: '#E7DCC5',
    },
    secretCopy: {
      alignItems: 'flex-start',
    },
    secretTitle: {
      fontFamily: SERIF_FONT,
      fontSize: fs(17),
      fontWeight: '700',
      color: '#2E4236',
      letterSpacing: 0.5,
    },
    secretHint: {
      marginTop: ms(2),
      fontSize: fs(10.5),
      color: '#7C8674',
      letterSpacing: 0.2,
    },
    dimensionPanel: {
      height: '100%',
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-around',
      backgroundColor: '#FFFFFF',
      borderTopWidth: 1,
      borderTopColor: '#F0F3F3',
    },
    dimensionTabItem: {
      flex: 1,
      maxWidth: s(160),
      minHeight: vs(58),
      alignItems: 'center',
      justifyContent: 'center',
    },
    dimensionTabText: {
      marginTop: ms(2),
      fontSize: fs(13),
      fontWeight: '500',
      color: '#6F7B82',
    },
    dimensionTabTextActive: {
      color: '#18B7AA',
      fontWeight: '700',
    },
    dimensionTabIndicator: {
      width: s(18),
      height: s(4),
      borderRadius: ms(2),
      backgroundColor: '#BDEBE7',
      marginTop: ms(4),
    },
  });
}
