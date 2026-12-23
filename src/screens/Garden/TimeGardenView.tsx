import { Ionicons } from '@expo/vector-icons';
import { Image, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import {
  getArtworkDateLabel,
  getArtworkTimeLabel,
  type SavedArtwork,
} from '../../storage/savedArtworkStore';
import { getArtworkVisual } from '../../utils/artworkVisual';

type TimeGardenViewProps = {
  artworks: SavedArtwork[];
  onStartCreate: () => void;
  onOpenArtwork: (artwork: SavedArtwork) => void;
};

function ArtworkThumbnail({
  artwork,
}: {
  artwork: SavedArtwork;
}) {
  const artworkVisual =
    getArtworkVisual(artwork);

  if (!artworkVisual.source) {
    return (
      <View
        style={
          styles.thumbnailMissing
        }
      >
        <Ionicons
          name="image-outline"
          size={28}
          color="#B7C9CE"
        />
      </View>
    );
  }

  return (
    <Image
      style={[
        styles.drawingImage,
        artworkVisual.tintColor
          ? {
              tintColor:
                artworkVisual.tintColor,
            }
          : null,
      ]}
      source={artworkVisual.source}
      resizeMode="contain"
    />
  );
}

export function TimeGardenView({ artworks, onStartCreate, onOpenArtwork }: TimeGardenViewProps) {
  return (
    <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      {artworks.length > 0 ? (
        <View style={styles.timeline}>
          {artworks.map((artwork) => (
            <View key={artwork.id} style={styles.timelineRow}>
              <View style={styles.dateBlock}>
                <Text style={styles.yearText}>{new Date(artwork.createdAt).getFullYear()}</Text>
                <Text style={styles.dateText}>{getArtworkDateLabel(artwork.createdAt)}</Text>
              </View>

              <View style={styles.lineBlock}>
                <View style={styles.line} />
                <View style={styles.dot} />
              </View>

              <TouchableOpacity style={styles.artworkCard} onPress={() => onOpenArtwork(artwork)} activeOpacity={0.82}>
                <View style={styles.artworkThumb}><ArtworkThumbnail artwork={artwork} /></View>
                <View style={styles.artworkTextBlock}>
                  <Text style={styles.artworkName} numberOfLines={1}>
                    {artwork.creationSession?.creationMode === 'paper' ? '纸质曼陀罗' : artwork.pattern?.name ?? '我的曼陀罗'}
                  </Text>
                  <Text style={styles.artworkTime}>{getArtworkTimeLabel(artwork.createdAt)}</Text>
                  <Text style={styles.artworkMood} numberOfLines={1}>
                    {artwork.creationSession?.moodAfter?.label ?? '一次创作记录'}
                  </Text>
                </View>
                <Ionicons name="chevron-forward" size={18} color="#90A4AE" />
              </TouchableOpacity>
            </View>
          ))}
        </View>
      ) : (
        <View style={styles.empty}>
          <Ionicons name="flower-outline" size={64} color="#B7C9CE" />
          <Text style={styles.emptyTitle}>花园还没有作品</Text>
          <TouchableOpacity style={styles.emptyButton} onPress={onStartCreate} activeOpacity={0.85}>
            <Text style={styles.emptyButtonText}>开始创作</Text>
          </TouchableOpacity>
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingTop: 20,
    paddingBottom: 36,
  },
  timeline: {
    gap: 12,
  },
  timelineRow: {
    minHeight: 112,
    flexDirection: 'row',
    alignItems: 'center',
  },
  dateBlock: {
    width: 55,
    alignItems: 'flex-end',
    paddingRight: 6,
  },
  yearText: {
    fontSize: 12,
    fontWeight: '500',
    color: '#60717A',
    marginBottom: 5,
  },
  dateText: {
    fontSize: 15,
    fontWeight: '500',
    color: '#60717A',
  },
  lineBlock: {
    width: 23,
    alignItems: 'center',
    alignSelf: 'stretch',
  },
  line: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    width: 1,
    backgroundColor: '#A7DCD7',
  },
  dot: {
    width: 14,
    height: 14,
    borderRadius: 7,
    borderWidth: 3,
    borderColor: '#18B7AA',
    backgroundColor: '#FAFBFB',
    marginTop: 48,
  },
  artworkCard: {
    flex: 1,
    minWidth: 0,
    minHeight: 108,
    flexDirection: 'row',
    alignItems: 'center',
    padding: 10,
    paddingRight: 12,
    borderRadius: 18,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E5EEEE',
  },
  artworkThumb: {
    width: 88,
    height: 88,
    position: 'relative',
    overflow: 'hidden',
  },
  patternImage: {
    ...StyleSheet.absoluteFillObject,
    opacity: 0.26,
    width: '100%',
    height: '100%',
  },
  drawingImage: {
    ...StyleSheet.absoluteFillObject,
    width: '100%',
    height: '100%',
    opacity: 1,
  },
  thumbnailMissing: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
  },

  artworkTextBlock: {
    flex: 1,
    minWidth: 0,
    paddingLeft: 10,
  },
  artworkName: {
    fontSize: 17,
    fontWeight: '600',
    color: '#263238',
  },
  artworkTime: {
    marginTop: 5,
    fontSize: 13,
    fontWeight: '500',
    color: '#78909C',
  },
  artworkMood: {
    marginTop: 6,
    fontSize: 12,
    color: '#168D84',
  },
  empty: {
    minHeight: 520,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 28,
  },
  emptyTitle: {
    marginTop: 18,
    fontSize: 26,
    fontWeight: '700',
    color: '#263238',
  },
  emptyButton: {
    marginTop: 28,
    height: 54,
    paddingHorizontal: 34,
    borderRadius: 27,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#18B7AA',
  },
  emptyButtonText: {
    fontSize: 20,
    fontWeight: '700',
    color: '#FFFFFF',
  },
});
