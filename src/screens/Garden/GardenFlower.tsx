import { Ionicons } from '@expo/vector-icons';
import { memo, useEffect, useMemo, useRef } from 'react';
import {
  Animated,
  Easing,
  Image,
  Pressable,
  StyleSheet,
  View,
} from 'react-native';
import Svg, {
  Defs,
  Path,
  RadialGradient,
  Stop,
} from 'react-native-svg';

import type {
  GardenFlowerPlacement,
} from './secretGardenModel';
import {
  SECRET_GARDEN_FOCUS_DURATION_MS,
  SECRET_GARDEN_FOCUS_LIFT,
  SECRET_GARDEN_FOCUS_SCALE,
} from './secretGardenModel';
import {
  buildGardenStemArt,
  buildPetalArt,
} from './secretGardenArt';
import {
  darken,
  lighten,
  type SecretGardenFlowerMeta,
} from './secretGardenPresentation';
import { getArtworkVisual } from '../../utils/artworkVisual';

type GardenFlowerProps = {
  placement: GardenFlowerPlacement;
  meta: SecretGardenFlowerMeta;
  unit: number;
  focused: boolean;
  selected: boolean;
  onPress: (id: string) => void;
  onPressIn: (id: string) => void;
  onPressOut: (id: string) => void;
};

// 外层包围盒（单位：花冠直径 S）。同时容纳光环、茎叶与地面阴影，避免 Android 裁剪。
const WRAPPER_WIDTH_RATIO = 1.32;
const WRAPPER_HEIGHT_RATIO = 1.76;
const BLOOM_LEFT_RATIO = 0.16;
const BLOOM_TOP_RATIO = 0.06;
const BLOOM_CENTER_X_RATIO = 0.66;
const BLOOM_CENTER_Y_RATIO = 0.56;

function GardenFlowerComponent({
  placement,
  meta,
  unit,
  focused,
  selected,
  onPress,
  onPressIn,
  onPressOut,
}: GardenFlowerProps) {
  const focusProgress = useRef(
    new Animated.Value(focused ? 1 : 0),
  ).current;

  useEffect(() => {
    const animation = Animated.timing(focusProgress, {
      toValue: focused ? 1 : 0,
      duration: SECRET_GARDEN_FOCUS_DURATION_MS,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    });

    animation.start();

    return () => {
      animation.stop();
    };
  }, [focusProgress, focused]);

  const size = placement.size;
  const wrapperWidth = size * WRAPPER_WIDTH_RATIO;
  const wrapperHeight = size * WRAPPER_HEIGHT_RATIO;
  const bloomLeft = size * BLOOM_LEFT_RATIO;
  const bloomTop = size * BLOOM_TOP_RATIO;
  const centerSize = size * 0.48;
  const haloSize = size * 1.12;
  const selectedRingSize = size * 0.98;

  const petalArt = useMemo(() => buildPetalArt(meta), [meta]);
  const stemArt = useMemo(
    () => buildGardenStemArt(meta.seed),
    [meta.seed],
  );
  const visual = useMemo(
    () => getArtworkVisual(placement.artwork),
    [placement.artwork],
  );

  const outerGradientId = `gf-outer-${meta.hash}`;
  const secondaryGradientId = `gf-secondary-${meta.hash}`;
  const innerGradientId = `gf-inner-${meta.hash}`;
  const palette = meta.palette;

  const scale = focusProgress.interpolate({
    inputRange: [0, 1],
    outputRange: [1, SECRET_GARDEN_FOCUS_SCALE],
  });
  const translateY = focusProgress.interpolate({
    inputRange: [0, 1],
    outputRange: [0, -SECRET_GARDEN_FOCUS_LIFT * unit],
  });
  const shadowOpacity = focusProgress.interpolate({
    inputRange: [0, 1],
    outputRange: [0.16, 0.3],
  });
  const shadowScale = focusProgress.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 1.06],
  });
  const haloOpacity = focusProgress.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 1],
  });
  const haloScale = focusProgress.interpolate({
    inputRange: [0, 1],
    outputRange: [0.92, 1.04],
  });

  const accessibilityLabel = `${meta.title}，${meta.dateLabel}${
    selected ? '，已选中，再点一次查看作品' : ''
  }`;

  const handlePress = () => onPress(meta.id);
  const handlePressIn = () => onPressIn(meta.id);
  const handlePressOut = () => onPressOut(meta.id);

  return (
    <View
      pointerEvents="box-none"
      style={[
        styles.wrapper,
        {
          left: placement.centerX - wrapperWidth * 0.5,
          top: placement.centerY - wrapperHeight * 0.5,
          width: wrapperWidth,
          height: wrapperHeight,
          zIndex: placement.zIndex,
        },
      ]}
    >
      <Animated.View
        pointerEvents="none"
        style={[
          styles.groundShadow,
          {
            left: size * BLOOM_CENTER_X_RATIO - size * 0.31,
            top: size * 1.55,
            width: size * 0.62,
            height: size * 0.12,
            borderRadius: size * 0.06,
            opacity: shadowOpacity,
            transform: [{ scaleX: shadowScale }, { scaleY: shadowScale }],
          },
        ]}
      />

      <Animated.View
        pointerEvents="none"
        style={[
          styles.lifted,
          {
            transform: [{ translateY }, { scale }],
          },
        ]}
      >
        <Animated.View
          style={[
            styles.halo,
            {
              left: size * BLOOM_CENTER_X_RATIO - haloSize * 0.5,
              top: size * BLOOM_CENTER_Y_RATIO - haloSize * 0.5,
              width: haloSize,
              height: haloSize,
              borderRadius: haloSize * 0.5,
              opacity: haloOpacity,
              transform: [{ scale: haloScale }],
            },
          ]}
        />

        <Svg
          width={size}
          height={size * 1.6}
          viewBox="0 0 100 160"
          style={{
            position: 'absolute',
            left: bloomLeft,
            top: bloomTop,
          }}
        >
          <Path
            d={stemArt.stem}
            fill="none"
            stroke="#587B50"
            strokeWidth={4.4}
            strokeLinecap="round"
          />
          <Path d={stemArt.leaves} fill="#628656" />
          <Path
            d={stemArt.leafLight}
            fill="#86A873"
            opacity={0.82}
          />
          <Path
            d={stemArt.leafVeins}
            fill="none"
            stroke="#B7D09E"
            strokeWidth={1.15}
            strokeLinecap="round"
            opacity={0.72}
          />
        </Svg>

        <Svg
          width={size}
          height={size}
          viewBox="0 0 100 100"
          style={{
            position: 'absolute',
            left: bloomLeft,
            top: bloomTop,
          }}
        >
          <Defs>
            <RadialGradient
              id={outerGradientId}
              cx="50%"
              cy="50%"
              r="50%"
            >
              <Stop
                offset="0"
                stopColor={lighten(palette.primary, 0.34)}
              />
              <Stop offset="0.62" stopColor={palette.primary} />
              <Stop
                offset="1"
                stopColor={darken(palette.primary, 0.1)}
              />
            </RadialGradient>
            <RadialGradient
              id={secondaryGradientId}
              cx="50%"
              cy="50%"
              r="50%"
            >
              <Stop
                offset="0"
                stopColor={lighten(palette.secondary, 0.3)}
              />
              <Stop offset="0.62" stopColor={palette.secondary} />
              <Stop
                offset="1"
                stopColor={darken(palette.secondary, 0.08)}
              />
            </RadialGradient>
            <RadialGradient
              id={innerGradientId}
              cx="50%"
              cy="50%"
              r="50%"
            >
              <Stop
                offset="0"
                stopColor={lighten(palette.inner, 0.28)}
              />
              <Stop offset="1" stopColor={palette.inner} />
            </RadialGradient>
          </Defs>

          <Path
            d={petalArt.backShadow}
            fill={darken(palette.primary, 0.55)}
            opacity={0.2}
          />
          <Path
            d={petalArt.outerPrimary}
            fill={`url(#${outerGradientId})`}
          />
          <Path
            d={petalArt.outerSecondary}
            fill={`url(#${secondaryGradientId})`}
          />
          <Path
            d={petalArt.innerPrimary}
            fill={`url(#${innerGradientId})`}
          />
          <Path
            d={petalArt.innerSecondary}
            fill={lighten(palette.inner, 0.2)}
            opacity={0.9}
          />
          <Path
            d={petalArt.accent}
            fill={palette.accent}
            opacity={0.95}
          />
        </Svg>

        <View
          style={[
            styles.selectedRing,
            {
              left: size * BLOOM_CENTER_X_RATIO - selectedRingSize * 0.5,
              top: size * BLOOM_CENTER_Y_RATIO - selectedRingSize * 0.5,
              width: selectedRingSize,
              height: selectedRingSize,
              borderRadius: selectedRingSize * 0.5,
              opacity: selected ? 1 : 0,
            },
          ]}
        />

        {visual.source ? (
          <Image
            source={visual.source}
            resizeMode="cover"
            style={[
              styles.centerImage,
              {
                left: size * BLOOM_CENTER_X_RATIO - centerSize * 0.5,
                top: size * BLOOM_CENTER_Y_RATIO - centerSize * 0.5,
                width: centerSize,
                height: centerSize,
                borderRadius: centerSize * 0.5,
                borderWidth: Math.max(1.5, 1.8 * unit),
                borderColor: palette.centerRing,
              },
              visual.tintColor
                ? { tintColor: visual.tintColor }
                : null,
            ]}
          />
        ) : (
          <View
            style={[
              styles.centerFallback,
              {
                left: size * BLOOM_CENTER_X_RATIO - centerSize * 0.5,
                top: size * BLOOM_CENTER_Y_RATIO - centerSize * 0.5,
                width: centerSize,
                height: centerSize,
                borderRadius: centerSize * 0.5,
                borderWidth: Math.max(1.5, 1.8 * unit),
                borderColor: palette.centerRing,
              },
            ]}
          >
            <Ionicons
              name="flower-outline"
              size={Math.max(16, centerSize * 0.52)}
              color={palette.primary}
            />
          </View>
        )}
      </Animated.View>

      <Pressable
        onPress={handlePress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
        accessibilityState={{ selected }}
        hitSlop={6}
        style={{
          position: 'absolute',
          left: size * 0.1,
          top: 0,
          width: size * 1.12,
          height: size * 1.12,
          borderRadius: size * 0.56,
          zIndex: 5,
        }}
      />
    </View>
  );
}

export const GardenFlower = memo(GardenFlowerComponent);

const styles = StyleSheet.create({
  wrapper: {
    position: 'absolute',
  },
  groundShadow: {
    position: 'absolute',
    backgroundColor: '#35432B',
  },
  lifted: {
    ...StyleSheet.absoluteFillObject,
  },
  halo: {
    position: 'absolute',
    borderWidth: 1.5,
    borderColor: 'rgba(255, 253, 242, 0.86)',
    backgroundColor: 'rgba(255, 253, 242, 0.08)',
  },
  selectedRing: {
    position: 'absolute',
    borderWidth: 1.5,
    borderColor: 'rgba(225, 190, 120, 0.95)',
  },
  centerImage: {
    position: 'absolute',
    backgroundColor: '#FFFDF7',
  },
  centerFallback: {
    position: 'absolute',
    backgroundColor: '#FFFDF7',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
