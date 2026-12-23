import { Image, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import type { SavedArtwork } from '../../storage/savedArtworkStore';
import { getArtworkVisual } from '../../utils/artworkVisual';
import { getArtworkColorGroupKey } from './gardenUtils';

type ColorGardenViewProps = {
  artworks: SavedArtwork[];
  onOpenArtwork: (artwork: SavedArtwork) => void;
};

function ColorArtworkPreview({
  artwork,
}: {
  artwork: SavedArtwork;
}) {
  const artworkVisual =
    getArtworkVisual(artwork);

  if (!artworkVisual.source) {
    return (
      <Text
        style={
          styles.colorArtworkFallbackText
        }
      >
        暂无预览
      </Text>
    );
  }

  return (
    <Image
      source={artworkVisual.source}
      resizeMode="contain"
      style={[
        styles.colorArtworkImage,
        artworkVisual.tintColor
          ? {
              tintColor:
                artworkVisual.tintColor,
            }
          : null,
      ]}
    />
  );
}

export function ColorGardenView({ artworks, onOpenArtwork }: ColorGardenViewProps) {
  const colorGroups = [
    {
      key: 'warm' as const,
      title: '暖色系',
      accent: '#FFB84D',
      artworks: artworks.filter((artwork) => getArtworkColorGroupKey(artwork) === 'warm'),
    },
    {
      key: 'cool' as const,
      title: '冷色系',
      accent: '#54C7E8',
      artworks: artworks.filter((artwork) => getArtworkColorGroupKey(artwork) === 'cool'),
    },
    {
      key: 'soft' as const,
      title: '柔粉系',
      accent: '#F58AB7',
      artworks: artworks.filter((artwork) => getArtworkColorGroupKey(artwork) === 'soft'),
    },
    {
      key: 'greenBlue' as const,
      title: '绿蓝系',
      accent: '#71D7B6',
      artworks: artworks.filter((artwork) => getArtworkColorGroupKey(artwork) === 'greenBlue'),
    },
    {
      key: 'neutral' as const,
      title: '中性色系',
      accent: '#B8AAA3',
      artworks: artworks.filter((artwork) => getArtworkColorGroupKey(artwork) === 'neutral'),
    },
  ];

  return (
    <ScrollView contentContainerStyle={styles.colorContent} showsVerticalScrollIndicator={false}>
      {colorGroups.map((group) => (
        <View key={group.key} style={styles.colorGroupCard}>
          <View style={styles.colorGroupHeader}>
            <View style={[styles.colorGroupMarker, { backgroundColor: group.accent }]} />
            <Text style={styles.colorGroupTitle}>{group.title}</Text>
            <View style={styles.colorGroupCountWrap}>
              <Text style={styles.colorGroupCount}>{group.artworks.length}</Text>
            </View>
          </View>

          {group.artworks.length > 0 ? (
            <View style={styles.colorArtworkRow}>
              {group.artworks.slice(0, 4).map((artwork) => (
                <TouchableOpacity
                  key={artwork.id}
                  style={styles.colorArtworkThumb}
                  onPress={() => onOpenArtwork(artwork)}
                  activeOpacity={0.82}
                >
                  <ColorArtworkPreview
                    artwork={artwork}
                  />
                </TouchableOpacity>
              ))}
            </View>
          ) : null}
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  colorContent: {
    paddingTop: 22,
    paddingBottom: 28,
    gap: 14,
  },
  colorGroupCard: {
    minHeight: 164,
    borderRadius: 18,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 24,
    paddingTop: 20,
    paddingBottom: 16,
    shadowColor: '#78909C',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.08,
    shadowRadius: 16,
    elevation: 3,
  },
  colorGroupHeader: {
    height: 34,
    flexDirection: 'row',
    alignItems: 'center',
  },
  colorGroupMarker: {
    width: 7,
    height: 28,
    borderRadius: 4,
    marginRight: 14,
  },
  colorGroupTitle: {
    flex: 1,
    fontSize: 26,
    fontWeight: '700',
    color: '#263238',
  },
  colorGroupCountWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  colorGroupCount: {
    fontSize: 22,
    fontWeight: '500',
    color: '#9AA4AA',
  },
  colorArtworkRow: {
    marginTop: 18,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-start',
    gap: 18,
  },
  colorArtworkThumb: {
    width: 106,
    height: 106,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  colorArtworkFallbackImage: {
    ...StyleSheet.absoluteFillObject,
    width: '100%',
    height: '100%',
    opacity: 0.72,
  },
  colorArtworkImage: {
    width: '100%',
    height: '100%',
    opacity: 0.95,
  },
  colorArtworkFallbackText: {
    position: 'absolute',
    bottom: 2,
    fontSize: 10,
    fontWeight: '600',
    color: '#AAB5BA',
  },
});
