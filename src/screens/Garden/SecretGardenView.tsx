import {
  Ionicons,
  MaterialCommunityIcons,
} from '@expo/vector-icons';
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  Animated,
  Easing,
  Image,
  PanResponder,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
  type GestureResponderEvent,
  type LayoutChangeEvent,
  type PanResponderGestureState,
} from 'react-native';

import {
  fs,
  ms,
  s,
  useResponsiveLayout,
} from '../../styles/responsive';
import type { SavedArtwork } from '../../storage/savedArtworkStore';
import { getArtworkVisual } from '../../utils/artworkVisual';
import {
  GardenBedBackdrop,
  GardenBedFrontFoliage,
} from './GardenBackdrop';
import { GardenFlower } from './GardenFlower';
import {
  buildSecretGardenPlan,
  findFlowerAtContentPoint,
  getContentPointFromFinger,
  getInitialScrollOffset,
  shouldStartVerticalDrag,
  type SecretGardenPlan,
} from './secretGardenModel';
import {
  buildSecretGardenFlowerMeta,
  type SecretGardenFlowerMeta,
} from './secretGardenPresentation';

type SecretGardenViewProps = {
  artworks: SavedArtwork[];
  onBack: () => void;
  onStartCreate: () => void;
  onOpenArtwork: (artwork: SavedArtwork) => void;
  isActive: boolean;
};

const SERIF_FONT =
  Platform.select({
    ios: 'Songti SC',
    android: 'serif',
    default: 'serif',
  }) ?? 'serif';

const INITIAL_VIEWPORT = { width: 0, height: 0 };

export function SecretGardenView({
  artworks,
  onBack,
  onStartCreate,
  onOpenArtwork,
  isActive,
}: SecretGardenViewProps) {
  const layout = useResponsiveLayout();
  const styles = useMemo(() => createStyles(layout), [layout]);

  const [viewport, setViewport] = useState(INITIAL_VIEWPORT);
  const [focusedIdState, setFocusedIdState] = useState<string | null>(null);
  const [selectedIdState, setSelectedIdState] = useState<string | null>(null);
  const focusedIdRef = useRef<string | null>(null);
  const selectedIdRef = useRef<string | null>(null);

  const setFocusedId = useCallback((nextId: string | null) => {
    if (focusedIdRef.current === nextId) {
      return;
    }

    focusedIdRef.current = nextId;
    setFocusedIdState(nextId);
  }, []);

  const setSelectedId = useCallback((nextId: string | null) => {
    if (selectedIdRef.current === nextId) {
      return;
    }

    selectedIdRef.current = nextId;
    setSelectedIdState(nextId);
  }, []);

  const viewportReady = viewport.width > 1 && viewport.height > 1;
  const plan = useMemo(
    () =>
      buildSecretGardenPlan(artworks, {
        viewportWidth: viewport.width,
        viewportHeight: viewport.height,
      }),
    [artworks, viewport.width, viewport.height],
  );
  const scene = plan.metrics;

  const planRef = useRef<SecretGardenPlan>(plan);
  planRef.current = plan;

  const isActiveRef = useRef(isActive);
  isActiveRef.current = isActive;

  const onOpenArtworkRef = useRef(onOpenArtwork);
  onOpenArtworkRef.current = onOpenArtwork;

  const metaById = useMemo(() => {
    const map = new Map<string, SecretGardenFlowerMeta>();

    for (const artwork of artworks) {
      map.set(artwork.id, buildSecretGardenFlowerMeta(artwork));
    }

    return map;
  }, [artworks]);

  const artworkById = useMemo(() => {
    const map = new Map<string, SavedArtwork>();

    for (const artwork of artworks) {
      map.set(artwork.id, artwork);
    }

    return map;
  }, [artworks]);

  const artworkByIdRef = useRef(artworkById);
  artworkByIdRef.current = artworkById;

  const selectedArtwork = selectedIdState
    ? artworkById.get(selectedIdState) ?? null
    : null;
  const selectedMeta = selectedIdState
    ? metaById.get(selectedIdState) ?? null
    : null;
  const selectedVisual = useMemo(
    () =>
      selectedArtwork
        ? getArtworkVisual(selectedArtwork)
        : null,
    [selectedArtwork],
  );

  const scrollY = useRef(new Animated.Value(0)).current;
  const offsetRef = useRef(0);
  const momentumRef = useRef<Animated.CompositeAnimation | null>(null);
  const dragRef = useRef(false);
  const dragStartOffsetRef = useRef(0);
  const hasUserInteractedRef = useRef(false);
  const prevBedHeightRef = useRef(0);
  const viewportRef = useRef<View>(null);
  const viewportOriginRef = useRef({ x: 0, y: 0 });

  useEffect(() => {
    const listenerId = scrollY.addListener(({ value }) => {
      offsetRef.current = value;
    });

    return () => {
      scrollY.removeListener(listenerId);
    };
  }, [scrollY]);

  useEffect(
    () => () => {
      momentumRef.current?.stop();
      momentumRef.current = null;
    },
    [],
  );

  const measureViewportOrigin = useCallback(() => {
    const node = viewportRef.current;

    if (node && typeof node.measureInWindow === 'function') {
      node.measureInWindow((x, y) => {
        viewportOriginRef.current = { x, y };
      });
    }
  }, []);

  const stopMomentum = useCallback(() => {
    const animation = momentumRef.current;

    if (animation) {
      momentumRef.current = null;
      animation.stop();
      scrollY.stopAnimation((value) => {
        offsetRef.current = value;
      });
    }
  }, [scrollY]);

  const setOffsetImmediately = useCallback(
    (value: number) => {
      const maxScroll = planRef.current.metrics.maxScroll;
      const next = Math.min(maxScroll, Math.max(0, value));

      offsetRef.current = next;
      scrollY.setValue(next);
    },
    [scrollY],
  );

  const hitTestPagePoint = useCallback(
    (pageX: number, pageY: number) => {
      const currentPlan = planRef.current;
      const point = getContentPointFromFinger({
        pageX,
        pageY,
        viewportOriginX: viewportOriginRef.current.x,
        viewportOriginY: viewportOriginRef.current.y,
        sceneLeft: currentPlan.metrics.sceneLeft,
        scrollOffset: offsetRef.current,
      });
      const hit = findFlowerAtContentPoint(
        currentPlan.placements,
        point.x,
        point.y,
      );

      return hit ? hit.artwork.id : null;
    },
    [],
  );

  useLayoutEffect(() => {
    if (!viewportReady) {
      return;
    }

    stopMomentum();

    const metrics = plan.metrics;
    const previousBedHeight = prevBedHeightRef.current;
    let nextOffset: number;

    if (!hasUserInteractedRef.current || previousBedHeight <= 0) {
      nextOffset = getInitialScrollOffset(plan);
    } else {
      const ratio = metrics.bedHeight / previousBedHeight;
      nextOffset = offsetRef.current * ratio;
    }

    const clamped = Math.min(
      metrics.maxScroll,
      Math.max(0, nextOffset),
    );

    offsetRef.current = clamped;
    scrollY.setValue(clamped);
    prevBedHeightRef.current = metrics.bedHeight;
  }, [plan, scrollY, stopMomentum, viewportReady]);

  useEffect(() => {
    if (!isActive) {
      dragRef.current = false;
      stopMomentum();
      setFocusedId(null);
      return;
    }

    measureViewportOrigin();
  }, [
    isActive,
    measureViewportOrigin,
    setFocusedId,
    stopMomentum,
  ]);

  const handleViewportLayout = useCallback(
    (event: LayoutChangeEvent) => {
      const { width, height } = event.nativeEvent.layout;

      setViewport((previous) => {
        if (
          Math.abs(previous.width - width) < 0.5 &&
          Math.abs(previous.height - height) < 0.5
        ) {
          return previous;
        }

        return { width, height };
      });
      measureViewportOrigin();
    },
    [measureViewportOrigin],
  );

  const startMomentum = useCallback(
    (velocityY: number) => {
      const currentPlan = planRef.current;
      const maxScroll = currentPlan.metrics.maxScroll;

      if (maxScroll <= 0 || Math.abs(velocityY) < 0.1) {
        return;
      }

      const target = Math.min(
        maxScroll,
        Math.max(0, offsetRef.current - velocityY * 260),
      );
      const animation = Animated.timing(scrollY, {
        toValue: target,
        duration: 320,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: false,
      });

      momentumRef.current = animation;
      animation.start(() => {
        if (momentumRef.current === animation) {
          momentumRef.current = null;
        }
      });
    },
    [scrollY],
  );

  const handleVerticalGrant = useCallback(
    (event: GestureResponderEvent) => {
      stopMomentum();
      hasUserInteractedRef.current = true;
      dragRef.current = true;
      dragStartOffsetRef.current = offsetRef.current;
      setFocusedId(
        hitTestPagePoint(
          event.nativeEvent.pageX,
          event.nativeEvent.pageY,
        ),
      );
    },
    [hitTestPagePoint, setFocusedId, stopMomentum],
  );

  const handleVerticalMove = useCallback(
    (
      event: GestureResponderEvent,
      gestureState: PanResponderGestureState,
    ) => {
      if (!dragRef.current) {
        return;
      }

      const maxScroll = planRef.current.metrics.maxScroll;
      const next = Math.min(
        maxScroll,
        Math.max(0, dragStartOffsetRef.current - gestureState.dy),
      );

      offsetRef.current = next;
      scrollY.setValue(next);
      setFocusedId(
        hitTestPagePoint(
          event.nativeEvent.pageX,
          event.nativeEvent.pageY,
        ),
      );
    },
    [hitTestPagePoint, scrollY, setFocusedId],
  );

  const handleVerticalRelease = useCallback(
    (_event: GestureResponderEvent, gestureState: PanResponderGestureState) => {
      if (!dragRef.current) {
        return;
      }

      dragRef.current = false;
      setFocusedId(null);
      startMomentum(gestureState.vy);
    },
    [setFocusedId, startMomentum],
  );

  const handleVerticalTerminate = useCallback(() => {
    dragRef.current = false;
    setFocusedId(null);
  }, [setFocusedId]);

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => false,
        onStartShouldSetPanResponderCapture: () => false,
        onMoveShouldSetPanResponderCapture: (_event, gestureState) =>
          shouldStartVerticalDrag(
            gestureState.dx,
            gestureState.dy,
          ),
        onMoveShouldSetPanResponder: (_event, gestureState) =>
          shouldStartVerticalDrag(
            gestureState.dx,
            gestureState.dy,
          ),
        onPanResponderGrant: handleVerticalGrant,
        onPanResponderMove: handleVerticalMove,
        onPanResponderRelease: handleVerticalRelease,
        onPanResponderTerminate: handleVerticalTerminate,
        onPanResponderTerminationRequest: () => false,
      }),
    [
      handleVerticalGrant,
      handleVerticalMove,
      handleVerticalRelease,
      handleVerticalTerminate,
    ],
  );

  const handleFlowerPressIn = useCallback(
    (id: string) => {
      if (!isActiveRef.current) {
        return;
      }

      hasUserInteractedRef.current = true;
      stopMomentum();
      setFocusedId(id);
    },
    [setFocusedId, stopMomentum],
  );

  const handleFlowerPressOut = useCallback(
    (id: string) => {
      if (dragRef.current) {
        return;
      }

      if (focusedIdRef.current === id) {
        setFocusedId(null);
      }
    },
    [setFocusedId],
  );

  const handleFlowerPress = useCallback(
    (id: string) => {
      if (!isActiveRef.current) {
        return;
      }

      hasUserInteractedRef.current = true;

      if (selectedIdRef.current === id) {
        const artwork = artworkByIdRef.current.get(id);

        if (artwork) {
          onOpenArtworkRef.current(artwork);
        }

        return;
      }

      setSelectedId(id);
    },
    [setSelectedId],
  );

  const handleBlankPress = useCallback(() => {
    setSelectedId(null);
  }, [setSelectedId]);

  useEffect(() => {
    if (Platform.OS !== 'web') {
      return;
    }

    const node = viewportRef.current as unknown as
      | HTMLElement
      | null
      | undefined;

    if (!node || typeof node.addEventListener !== 'function') {
      return;
    }

    const handleWheel = (event: WheelEvent) => {
      if (!isActiveRef.current) {
        return;
      }

      const maxScroll = planRef.current.metrics.maxScroll;

      if (maxScroll <= 0) {
        return;
      }

      if (Math.abs(event.deltaY) <= Math.abs(event.deltaX)) {
        return;
      }

      event.preventDefault();
      hasUserInteractedRef.current = true;
      stopMomentum();
      setOffsetImmediately(offsetRef.current + event.deltaY);
    };

    node.addEventListener('wheel', handleWheel, { passive: false });

    return () => {
      node.removeEventListener('wheel', handleWheel);
    };
  }, [isActive, setOffsetImmediately, stopMomentum]);

  const translateY = scrollY.interpolate({
    inputRange: [0, Math.max(1, scene.maxScroll)],
    outputRange: [0, -scene.maxScroll],
    extrapolate: 'clamp',
  });

  const showEmptyState = artworks.length === 0;
  const showHint =
    artworks.length > 0 && !selectedIdState;
  const showCard = Boolean(
    selectedIdState && selectedArtwork && selectedMeta,
  );

  const bedIndexes = useMemo(
    () =>
      Array.from(
        { length: scene.bedCount },
        (_value, index) => index,
      ),
    [scene.bedCount],
  );

  const cardWidth = Math.max(
    240,
    Math.min(scene.sceneWidth - 24, 480),
  );

  const thumbTrackHeight = Math.max(60, scene.viewportHeight - 190);
  const thumbHeight = Math.min(
    thumbTrackHeight,
    Math.max(
      36,
      thumbTrackHeight *
        (scene.viewportHeight / Math.max(1, scene.contentHeight)),
    ),
  );
  const thumbTranslate = scrollY.interpolate({
    inputRange: [0, Math.max(1, scene.maxScroll)],
    outputRange: [0, Math.max(0, thumbTrackHeight - thumbHeight)],
    extrapolate: 'clamp',
  });

  const renderPlantingNest = (
    centerX: number,
    centerY: number,
    nestWidth: number,
  ) => {
    const nestHeight = nestWidth * 0.36;

    return (
      <View
        pointerEvents="none"
        style={{
          position: 'absolute',
          left: centerX - nestWidth / 2,
          top: centerY - nestHeight / 2,
          width: nestWidth,
          height: nestHeight,
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 20,
        }}
      >
        <View
          style={{
            position: 'absolute',
            width: nestWidth * 1.14,
            height: nestHeight * 1.34,
            borderRadius: nestHeight,
            backgroundColor: 'rgba(255, 250, 232, 0.32)',
            borderWidth: 1,
            borderColor: 'rgba(255, 253, 240, 0.62)',
          }}
        />
        <View
          style={{
            width: nestWidth,
            height: nestHeight,
            borderRadius: nestHeight / 2,
            backgroundColor: 'rgba(244, 232, 204, 0.92)',
            borderWidth: 1.5,
            borderColor: 'rgba(211, 188, 146, 0.8)',
          }}
        />
        <View
          style={{
            position: 'absolute',
            width: nestWidth * 0.64,
            height: nestHeight * 0.46,
            borderRadius: nestHeight,
            backgroundColor: 'rgba(255, 250, 236, 0.86)',
          }}
        />
        <View
          style={{
            position: 'absolute',
            width: nestWidth * 0.16,
            height: nestHeight * 0.18,
            borderRadius: nestHeight,
            backgroundColor: 'rgba(154, 124, 86, 0.5)',
          }}
        />
      </View>
    );
  };

  const emptyCopyFontSize = fs(20) * Math.min(1.12, Math.max(0.92, scene.unit));

  return (
    <View style={styles.page}>
      <View style={styles.header}>
        <View style={styles.headerInner}>
          <View style={styles.headerTopRow}>
            <Pressable
              onPress={onBack}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel="返回"
              style={styles.backButton}
            >
              <Ionicons
                name="chevron-back"
                size={s(26)}
                color="#2E4236"
              />
            </Pressable>

            <View style={styles.titleRow}>
              <Text style={styles.title}>我的秘密花园</Text>
              <MaterialCommunityIcons
                name="lock-outline"
                size={s(15)}
                color="#2E4236"
                style={styles.titleLock}
              />
            </View>

            <View style={styles.backButton} />
          </View>

          <View style={styles.subtitleRow}>
            <View style={styles.subtitleLine} />
            <Text style={styles.subtitle}>
              每一次涂绘，都在这里悄悄盛开
            </Text>
            <View style={styles.subtitleLine} />
          </View>

          <View style={styles.badgeSlot}>
            {artworks.length > 0 ? (
              <View style={styles.countBadge}>
                <MaterialCommunityIcons
                  name="leaf"
                  size={s(13)}
                  color="#7A936F"
                />
                <Text style={styles.countBadgeText}>
                  已珍藏 {artworks.length} 朵
                </Text>
                <MaterialCommunityIcons
                  name="leaf"
                  size={s(13)}
                  color="#7A936F"
                  style={styles.leafFlipped}
                />
              </View>
            ) : null}
          </View>
        </View>
      </View>

      <View
        ref={viewportRef}
        style={styles.viewport}
        onLayout={handleViewportLayout}
        {...panResponder.panHandlers}
      >
        <View pointerEvents="none" style={styles.ambientBlobLeft} />
        <View pointerEvents="none" style={styles.ambientBlobRight} />

        {viewportReady ? (
          <View
            style={[
              styles.sceneColumn,
              {
                left: scene.sceneLeft,
                width: scene.sceneWidth,
                height: scene.viewportHeight,
              },
            ]}
          >
            <Animated.View
              style={[
                styles.scrollContent,
                {
                  width: scene.sceneWidth,
                  height: scene.contentHeight,
                  transform: [{ translateY }],
                },
              ]}
            >
              {bedIndexes.map((bedIndex) => (
                <View
                  key={`backdrop-${bedIndex}`}
                  pointerEvents="none"
                  style={[
                    styles.backdropLayer,
                    {
                      top: bedIndex * scene.bedHeight,
                      width: scene.sceneWidth,
                      height: scene.bedHeight,
                      zIndex: 1,
                    },
                  ]}
                >
                  <GardenBedBackdrop
                    bedIndex={bedIndex}
                    sceneWidth={scene.sceneWidth}
                    bedHeight={scene.bedHeight}
                    unit={scene.unit}
                    isFirstBed={bedIndex === 0}
                    isLastBed={bedIndex === scene.bedCount - 1}
                  />
                </View>
              ))}

              <Pressable
                onPress={handleBlankPress}
                accessible={false}
                style={styles.blankPress}
              />

              {showEmptyState ? (
                <>
                  {renderPlantingNest(
                    plan.emptySpot.centerX,
                    plan.emptySpot.centerY,
                    plan.emptySpot.size * 1.05,
                  )}

                  <View
                    pointerEvents="none"
                    style={[
                      styles.emptyDock,
                      {
                        left: scene.sceneWidth * 0.08,
                        width: scene.sceneWidth * 0.84,
                        top: scene.bedHeight * 0.24,
                      },
                    ]}
                  >
                    <View style={styles.emptyCopyWrap}>
                      <Text
                        style={[
                          styles.emptyCopy,
                          {
                            fontSize: emptyCopyFontSize,
                            lineHeight: emptyCopyFontSize * 1.55,
                          },
                        ]}
                      >
                        你的秘密花园，等待第一朵花开。
                      </Text>
                    </View>
                  </View>

                  <View
                    pointerEvents="box-none"
                    style={[
                      styles.emptyDock,
                      {
                        left: scene.sceneWidth * 0.1,
                        width: scene.sceneWidth * 0.8,
                        top: scene.bedHeight * 0.65,
                      },
                    ]}
                  >
                    <Pressable
                      onPress={onStartCreate}
                      accessibilityRole="button"
                      accessibilityLabel="画下第一朵花"
                      style={({ pressed }) => [
                        styles.ctaButton,
                        pressed && styles.ctaButtonPressed,
                      ]}
                    >
                      <MaterialCommunityIcons
                        name="flower-tulip-outline"
                        size={s(19)}
                        color="#FFFDF5"
                      />
                      <Text style={styles.ctaText}>画下第一朵花</Text>
                    </Pressable>
                  </View>
                </>
              ) : null}

              {plan.nextOpenSpot ? (
                <>
                  {renderPlantingNest(
                    plan.nextOpenSpot.centerX,
                    plan.nextOpenSpot.centerY,
                    plan.nextOpenSpot.size * 0.9,
                  )}
                  <View
                    pointerEvents="box-none"
                    style={[
                      styles.frontierDock,
                      {
                        left: scene.sceneWidth * 0.08,
                        width: scene.sceneWidth * 0.84,
                        top:
                          plan.nextOpenSpot.centerY +
                          plan.nextOpenSpot.size * 0.34,
                      },
                    ]}
                  >
                    <View
                      pointerEvents="none"
                      style={styles.frontierCaption}
                    >
                      <Text style={styles.frontierCaptionText}>
                        新的花圃已开放
                      </Text>
                    </View>
                    <Pressable
                      onPress={onStartCreate}
                      hitSlop={8}
                      accessibilityRole="button"
                      accessibilityLabel="画下下一朵花"
                      style={styles.frontierButton}
                    >
                      <Text style={styles.frontierButtonText}>
                        画下下一朵花
                      </Text>
                    </Pressable>
                  </View>
                </>
              ) : null}

              {plan.placements.map((placement) => {
                const meta = metaById.get(placement.artwork.id);

                if (!meta) {
                  return null;
                }

                return (
                  <GardenFlower
                    key={placement.artwork.id}
                    placement={placement}
                    meta={meta}
                    unit={scene.unit}
                    focused={focusedIdState === placement.artwork.id}
                    selected={selectedIdState === placement.artwork.id}
                    onPress={handleFlowerPress}
                    onPressIn={handleFlowerPressIn}
                    onPressOut={handleFlowerPressOut}
                  />
                );
              })}

              {bedIndexes.map((bedIndex) => (
                <View
                  key={`front-${bedIndex}`}
                  pointerEvents="none"
                  style={[
                    styles.frontLayer,
                    {
                      top: bedIndex * scene.bedHeight,
                      width: scene.sceneWidth,
                      height: scene.bedHeight,
                      zIndex: 100000 + bedIndex,
                    },
                  ]}
                >
                  <GardenBedFrontFoliage
                    bedIndex={bedIndex}
                    sceneWidth={scene.sceneWidth}
                    bedHeight={scene.bedHeight}
                    unit={scene.unit}
                  />
                </View>
              ))}
            </Animated.View>

            {scene.maxScroll > 0 ? (
              <View
                pointerEvents="none"
                style={[
                  styles.scrollTrack,
                  {
                    top: 76,
                    height: thumbTrackHeight,
                  },
                ]}
              >
                <Animated.View
                  style={[
                    styles.scrollThumb,
                    {
                      height: thumbHeight,
                      transform: [{ translateY: thumbTranslate }],
                    },
                  ]}
                />
              </View>
            ) : null}

            {showHint ? (
              <View
                pointerEvents="none"
                style={[
                  styles.hintDock,
                  { width: scene.sceneWidth },
                ]}
              >
                <MaterialCommunityIcons
                  name="leaf"
                  size={s(14)}
                  color="#6F8767"
                />
                <Text style={styles.hintText}>
                  轻触花朵，重温那一刻
                </Text>
                <MaterialCommunityIcons
                  name="leaf"
                  size={s(14)}
                  color="#6F8767"
                  style={styles.leafFlipped}
                />
              </View>
            ) : null}

            {showCard && selectedArtwork && selectedMeta ? (
              <View
                pointerEvents="box-none"
                style={[
                  styles.cardDock,
                  {
                    left: (scene.sceneWidth - cardWidth) / 2,
                    width: cardWidth,
                  },
                ]}
              >
                <View style={styles.infoCard}>
                  <View
                    style={[
                      styles.cardThumbWrap,
                      {
                        borderColor:
                          selectedMeta.palette.primary,
                      },
                    ]}
                  >
                    {selectedVisual?.source ? (
                      <Image
                        source={selectedVisual.source}
                        resizeMode="cover"
                        style={[
                          styles.cardThumbImage,
                          selectedVisual.tintColor
                            ? {
                                tintColor:
                                  selectedVisual.tintColor,
                              }
                            : null,
                        ]}
                      />
                    ) : (
                      <Ionicons
                        name="flower-outline"
                        size={s(22)}
                        color={selectedMeta.palette.primary}
                      />
                    )}
                  </View>

                  <View style={styles.cardCopy}>
                    <Text
                      numberOfLines={1}
                      style={styles.cardTitle}
                    >
                      {selectedMeta.title}
                    </Text>
                    <Text
                      numberOfLines={1}
                      style={styles.cardMeta}
                    >
                      {selectedMeta.dateLabel}
                      {selectedMeta.note
                        ? ` · ${selectedMeta.note}`
                        : ''}
                    </Text>
                  </View>

                  <Pressable
                    onPress={() =>
                      onOpenArtwork(selectedArtwork)
                    }
                    accessibilityRole="button"
                    accessibilityLabel={`查看作品：${selectedMeta.title}`}
                    style={({ pressed }) => [
                      styles.cardAction,
                      pressed && styles.cardActionPressed,
                    ]}
                  >
                    <Text style={styles.cardActionText}>
                      查看作品
                    </Text>
                  </Pressable>
                </View>
              </View>
            ) : null}
          </View>
        ) : null}
      </View>
    </View>
  );
}

function createStyles(
  layout: ReturnType<typeof useResponsiveLayout>,
) {
  return StyleSheet.create({
    page: {
      flex: 1,
      backgroundColor: '#FBF7EC',
    },
    header: {
      paddingTop: ms(2),
      paddingBottom: ms(4),
    },
    headerInner: {
      width: '100%',
      maxWidth: 560,
      alignSelf: 'center',
    },
    headerTopRow: {
      height: s(44),
      flexDirection: 'row',
      alignItems: 'center',
      paddingHorizontal: s(10),
    },
    backButton: {
      width: 44,
      height: 44,
      alignItems: 'center',
      justifyContent: 'center',
    },
    titleRow: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
    },
    title: {
      fontFamily: SERIF_FONT,
      fontSize: fs(24),
      lineHeight: fs(32),
      fontWeight: '700',
      color: '#2E4236',
      letterSpacing: 0.5,
    },
    titleLock: {
      marginLeft: ms(6),
      marginTop: ms(2),
    },
    subtitleRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      paddingHorizontal: s(18),
      marginTop: ms(1),
    },
    subtitleLine: {
      flex: 1,
      maxWidth: s(38),
      height: 1,
      backgroundColor: '#D6CAB4',
      marginHorizontal: ms(10),
    },
    subtitle: {
      fontSize: fs(12),
      lineHeight: fs(18),
      color: '#6C7563',
      letterSpacing: 0.4,
    },
    badgeSlot: {
      height: ms(32),
      marginTop: ms(5),
      alignItems: 'center',
      justifyContent: 'center',
    },
    countBadge: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: ms(6),
      height: ms(26),
      paddingHorizontal: ms(13),
      borderRadius: ms(13),
      backgroundColor: '#F5EDDD',
      borderWidth: 1,
      borderColor: '#E7DBC4',
    },
    countBadgeText: {
      fontSize: fs(12.5),
      fontWeight: '600',
      color: '#4C624F',
      letterSpacing: 0.3,
    },
    leafFlipped: {
      transform: [{ scaleX: -1 }],
    },
    viewport: {
      flex: 1,
      overflow: 'hidden',
      backgroundColor: '#FBF7EC',
    },
    ambientBlobLeft: {
      position: 'absolute',
      left: -s(72),
      top: '14%',
      width: s(220),
      height: s(340),
      borderRadius: s(170),
      backgroundColor: 'rgba(214, 228, 190, 0.34)',
    },
    ambientBlobRight: {
      position: 'absolute',
      right: -s(80),
      top: '42%',
      width: s(240),
      height: s(380),
      borderRadius: s(190),
      backgroundColor: 'rgba(231, 223, 190, 0.32)',
    },
    sceneColumn: {
      position: 'absolute',
      top: 0,
    },
    scrollContent: {
      position: 'absolute',
      left: 0,
      top: 0,
    },
    backdropLayer: {
      position: 'absolute',
      left: 0,
    },
    frontLayer: {
      position: 'absolute',
      left: 0,
    },
    blankPress: {
      ...StyleSheet.absoluteFillObject,
      zIndex: 5,
    },
    emptyDock: {
      position: 'absolute',
      alignItems: 'center',
      zIndex: 40,
    },
    emptyCopyWrap: {
      backgroundColor: 'rgba(251, 247, 236, 0.86)',
      borderRadius: ms(18),
      paddingHorizontal: ms(16),
      paddingVertical: ms(10),
      borderWidth: 1,
      borderColor: 'rgba(255, 253, 245, 0.8)',
    },
    emptyCopy: {
      fontFamily: SERIF_FONT,
      fontWeight: '600',
      color: '#31473A',
      textAlign: 'center',
      letterSpacing: 0.3,
    },
    ctaButton: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: ms(8),
      height: 46,
      paddingHorizontal: ms(24),
      borderRadius: 23,
      backgroundColor: '#3F6B54',
      shadowColor: '#31473A',
      shadowOffset: { width: 0, height: 6 },
      shadowOpacity: 0.2,
      shadowRadius: 12,
      elevation: 5,
    },
    ctaButtonPressed: {
      opacity: 0.88,
      transform: [{ scale: 0.98 }],
    },
    ctaText: {
      fontSize: fs(16),
      fontWeight: '700',
      color: '#FFFDF5',
      letterSpacing: 0.4,
    },
    frontierDock: {
      position: 'absolute',
      alignItems: 'center',
      zIndex: 30,
    },
    frontierCaption: {
      paddingHorizontal: ms(14),
      paddingVertical: ms(6),
      borderRadius: ms(14),
      backgroundColor: 'rgba(251, 247, 236, 0.9)',
      borderWidth: 1,
      borderColor: 'rgba(226, 214, 190, 0.9)',
    },
    frontierCaptionText: {
      fontSize: fs(13),
      fontWeight: '600',
      color: '#3E5A48',
      letterSpacing: 0.3,
    },
    frontierButton: {
      marginTop: ms(6),
      paddingHorizontal: ms(14),
      paddingVertical: ms(6),
      borderRadius: 999,
      backgroundColor: 'rgba(255, 252, 243, 0.92)',
      borderWidth: 1,
      borderColor: '#C8D9C1',
    },
    frontierButtonText: {
      fontSize: fs(13),
      fontWeight: '700',
      color: '#3F6B54',
    },
    scrollTrack: {
      position: 'absolute',
      right: s(4),
      width: 3,
      borderRadius: 2,
      backgroundColor: 'rgba(63, 86, 58, 0.1)',
      overflow: 'hidden',
      zIndex: 150000,
    },
    scrollThumb: {
      width: 3,
      borderRadius: 2,
      backgroundColor: 'rgba(79, 115, 80, 0.62)',
    },
    hintDock: {
      position: 'absolute',
      left: 0,
      bottom: ms(18),
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: ms(8),
      zIndex: 200000,
    },
    hintText: {
      fontSize: fs(13),
      fontWeight: '500',
      color: '#4F614C',
      letterSpacing: 0.4,
      textShadowColor: 'rgba(255, 252, 242, 0.9)',
      textShadowOffset: { width: 0, height: 1 },
      textShadowRadius: 4,
    },
    cardDock: {
      position: 'absolute',
      bottom: ms(14),
      zIndex: 200000,
    },
    infoCard: {
      flexDirection: 'row',
      alignItems: 'center',
      padding: ms(10),
      paddingRight: ms(12),
      borderRadius: ms(22),
      backgroundColor: 'rgba(255, 253, 247, 0.97)',
      borderWidth: 1,
      borderColor: 'rgba(231, 220, 197, 0.75)',
      shadowColor: '#4B5B43',
      shadowOffset: { width: 0, height: 8 },
      shadowOpacity: 0.16,
      shadowRadius: 18,
      elevation: 6,
    },
    cardThumbWrap: {
      width: 48,
      height: 48,
      borderRadius: 24,
      overflow: 'hidden',
      backgroundColor: '#FFFDF7',
      borderWidth: 2,
      alignItems: 'center',
      justifyContent: 'center',
    },
    cardThumbImage: {
      width: '100%',
      height: '100%',
    },
    cardCopy: {
      flex: 1,
      minWidth: 0,
      marginLeft: ms(10),
      marginRight: ms(8),
    },
    cardTitle: {
      fontSize: fs(15.5),
      fontWeight: '700',
      color: '#2E4236',
    },
    cardMeta: {
      marginTop: ms(4),
      fontSize: fs(12),
      color: '#7C8674',
    },
    cardAction: {
      height: 34,
      paddingHorizontal: ms(13),
      borderRadius: 17,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: '#EEF5EA',
      borderWidth: 1,
      borderColor: '#A9C4B0',
    },
    cardActionPressed: {
      opacity: 0.8,
    },
    cardActionText: {
      fontSize: fs(13),
      fontWeight: '700',
      color: '#355846',
    },
  });
}
