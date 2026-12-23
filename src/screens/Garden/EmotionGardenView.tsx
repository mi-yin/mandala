import { useEffect, useRef } from 'react';
import { Animated, Easing, Image, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import type { SavedArtwork } from '../../storage/savedArtworkStore';
import { getArtworkVisual } from '../../utils/artworkVisual';
import { getArtworkEmotionKey } from './gardenUtils';

type EmotionGardenViewProps = {
  artworks: SavedArtwork[];
  onOpenArtwork: (artwork: SavedArtwork) => void;
};

function EmotionArtworkPreview({
  artwork,
  onOpenArtwork,
}: {
  artwork: SavedArtwork;
  onOpenArtwork: (artwork: SavedArtwork) => void;
}) {
  const artworkVisual =
    getArtworkVisual(artwork);

  if (!artworkVisual.source) {
    return null;
  }

  return (
    <TouchableOpacity
      style={
        styles.emotionArtworkWrap
      }
      onPress={() =>
        onOpenArtwork(artwork)
      }
      activeOpacity={0.82}
    >
      <Image
        source={
          artworkVisual.source
        }
        resizeMode="contain"
        style={[
          styles.emotionArtworkImage,
          artworkVisual.tintColor
            ? {
                tintColor:
                  artworkVisual.tintColor,
              }
            : null,
        ]}
      />
    </TouchableOpacity>
  );
}

function FloatingArtworkBubble({
  artwork,
  index,
  onOpenArtwork,
}: {
  artwork: SavedArtwork;
  index: number;
  onOpenArtwork: (artwork: SavedArtwork) => void;
}) {
  const drift = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(drift, {
          toValue: 1,
          duration: 3600 + index * 520,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(drift, {
          toValue: 0,
          duration: 3600 + index * 520,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ]),
    );

    loop.start();
    return () => loop.stop();
  }, [drift, index]);

  const artworkVisual =
    getArtworkVisual(artwork);

  if (!artworkVisual.source) {
    return null;
  }

  const positions = [
    { left: '16%', top: '18%', size: 74, x: [-8, 10], y: [7, -9] },
    { left: '48%', top: '12%', size: 62, x: [10, -7], y: [-5, 8] },
    { left: '34%', top: '52%', size: 68, x: [-6, 8], y: [-8, 6] },
  ] as const;
  const position = positions[index % positions.length];

  return (
    <TouchableOpacity
      activeOpacity={0.82}
      onPress={() => onOpenArtwork(artwork)}
      style={[
        styles.unrecordedFloatingArtworkWrap,
        {
          left: position.left,
          top: position.top,
          width: position.size,
          height: position.size,
        },
      ]}
    >
      <Animated.Image
        source={artworkVisual.source}
        resizeMode="contain"
        style={[
          styles.unrecordedFloatingArtwork,
          artworkVisual.tintColor
            ? {
                tintColor:
                  artworkVisual.tintColor,
              }
            : null,
          {
            transform: [
              {
                translateX: drift.interpolate({
                  inputRange: [0, 1],
                  outputRange: [...position.x],
                }),
              },
              {
                translateY: drift.interpolate({
                  inputRange: [0, 1],
                  outputRange: [...position.y],
                }),
              },
              {
                scale: drift.interpolate({
                  inputRange: [0, 1],
                  outputRange: [0.96, 1.04],
                }),
              },
            ],
          },
        ]}
      />
    </TouchableOpacity>
  );
}

export function EmotionGardenView({ artworks, onOpenArtwork }: EmotionGardenViewProps) {
  const calmArtworks = artworks.filter((artwork) => getArtworkEmotionKey(artwork) === 'calm');
  const energyArtworks = artworks.filter((artwork) => getArtworkEmotionKey(artwork) === 'energy');
  const releaseArtworks = artworks.filter((artwork) => getArtworkEmotionKey(artwork) === 'release');
  const recoveryArtworks = artworks.filter((artwork) => getArtworkEmotionKey(artwork) === 'recovery');
  const unrecordedArtworks = artworks.filter((artwork) => getArtworkEmotionKey(artwork) === 'unrecorded');

  const emotionZones = [
    {
      title: '平静区',
      subtitle: '平静 · 放松',
      count: calmArtworks.length,
      color: '#108F8A',
      bg: 'rgba(238,253,252,0.58)',
      align: 'left' as const,
      artwork: calmArtworks[0],
    },
    {
      title: '能量区',
      subtitle: '开心 · 有力量',
      count: energyArtworks.length,
      color: '#D84A12',
      bg: 'rgba(255,245,233,0.56)',
      align: 'right' as const,
      artwork: energyArtworks[0],
    },
    {
      title: '释放区',
      subtitle: '仍然紧张',
      count: releaseArtworks.length,
      color: '#5140C9',
      bg: 'rgba(244,240,255,0.56)',
      align: 'left' as const,
      artwork: releaseArtworks[0],
    },
    {
      title: '恢复区',
      subtitle: '疲惫',
      count: recoveryArtworks.length,
      color: '#2F7DA8',
      bg: 'rgba(238,248,253,0.62)',
      align: 'right' as const,
      artwork: recoveryArtworks[0],
    },
  ];

  return (
    <View style={styles.emotionContent}>
      <Text style={styles.dataHint}>按每次创作后的自评状态归类</Text>
      <View style={styles.emotionGrid}>
        <View style={styles.emotionRow}>
          {emotionZones.slice(0, 2).map((zone) => (
            <View key={zone.title} style={[styles.emotionCard, { backgroundColor: zone.bg }]}>
              <View style={[styles.emotionCopy, zone.align === 'right' && styles.emotionCopyRight]}>
                <Text style={[styles.emotionTitle, { color: zone.color }]}>{zone.title}</Text>
                <Text style={styles.emotionSubtitle}>{zone.subtitle}</Text>
                <Text style={[styles.emotionCount, { color: zone.color }]}>{zone.count}</Text>
              </View>
              {zone.artwork ? (
                <EmotionArtworkPreview artwork={zone.artwork} onOpenArtwork={onOpenArtwork} />
              ) : null}
            </View>
          ))}
        </View>

        <View style={styles.emotionRow}>
          {emotionZones.slice(2).map((zone) => (
            <View key={zone.title} style={[styles.emotionCard, { backgroundColor: zone.bg }]}>
              <View style={[styles.emotionCopy, zone.align === 'right' && styles.emotionCopyRight]}>
                <Text style={[styles.emotionTitle, { color: zone.color }]}>{zone.title}</Text>
                <Text style={styles.emotionSubtitle}>{zone.subtitle}</Text>
                <Text style={[styles.emotionCount, { color: zone.color }]}>{zone.count}</Text>
              </View>
              {zone.artwork ? (
                <EmotionArtworkPreview artwork={zone.artwork} onOpenArtwork={onOpenArtwork} />
              ) : null}
            </View>
          ))}
        </View>

        <View style={styles.centerStatus}>
          <View style={styles.centerStatusGlow} />
          {unrecordedArtworks.slice(0, 3).map((artwork, index) => (
            <FloatingArtworkBubble
              key={artwork.id}
              artwork={artwork}
              index={index}
              onOpenArtwork={onOpenArtwork}
            />
          ))}
          <View style={styles.centerStatusTextPanel}>
            <Text style={styles.centerStatusTitle}>未记录</Text>
            <Text style={styles.centerStatusCount}>{unrecordedArtworks.length}</Text>
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  emotionContent: {
    flex: 1,
    paddingTop: 18,
    paddingBottom: 20,
  },
  dataHint: {
    marginBottom: 12,
    color: '#90A4AE',
    fontSize: 14,
    textAlign: 'center',
  },
  emotionGrid: {
    width: '100%',
    flex: 1,
    alignSelf: 'center',
    position: 'relative',
    gap: 12,
  },
  emotionRow: {
    flex: 1,
    flexDirection: 'row',
    gap: 12,
  },
  emotionCard: {
    flex: 1,
    borderRadius: 30,
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.82)',
    overflow: 'hidden',
    shadowColor: '#78909C',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.12,
    shadowRadius: 14,
    elevation: 3,
  },
  emotionCopy: {
    position: 'absolute',
    top: 28,
    left: 30,
    zIndex: 4,
  },
  emotionCopyRight: {
    left: undefined,
    right: 30,
    alignItems: 'flex-end',
  },
  emotionTitle: {
    fontSize: 28,
    fontWeight: '700',
  },
  emotionSubtitle: {
    marginTop: 5,
    color: '#7D8A91',
    fontSize: 13,
    fontWeight: '500',
  },
  emotionCount: {
    marginTop: 12,
    fontSize: 28,
    fontWeight: '500',
  },
  emotionArtworkWrap: {
    position: 'absolute',
    left: '8%',
    right: '8%',
    top: '18%',
    bottom: '8%',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1,
  },
  emotionPatternImage: {
    ...StyleSheet.absoluteFillObject,
    width: '100%',
    height: '100%',
    opacity: 0.72,
  },
  emotionArtworkImage: {
    ...StyleSheet.absoluteFillObject,
    width: '100%',
    height: '100%',
    opacity: 1,
    zIndex: 2,
  },
  centerStatus: {
    position: 'absolute',
    left: '34%',
    top: '32%',
    width: '32%',
    aspectRatio: 1,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.82)',
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.95)',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    shadowColor: '#78909C',
    shadowOffset: { width: 0, height: 14 },
    shadowOpacity: 0.2,
    shadowRadius: 28,
    elevation: 7,
    zIndex: 5,
  },
  centerStatusGlow: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.48)',
    borderWidth: 1,
    borderColor: 'rgba(24,183,170,0.1)',
  },
  centerStatusTextPanel: {
    minWidth: 108,
    minHeight: 84,
    borderRadius: 42,
    paddingHorizontal: 18,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.76)',
  },
  centerStatusTitle: {
    fontSize: 23,
    fontWeight: '700',
    color: '#607D8B',
  },
  centerStatusCount: {
    marginTop: 8,
    fontSize: 30,
    fontWeight: '400',
    color: '#87949A',
  },
  unrecordedFloatingArtworkWrap: {
    position: 'absolute',
    zIndex: 2,
  },
  unrecordedFloatingArtwork: {
    width: '100%',
    height: '100%',
    opacity: 0.34,
  },
});
