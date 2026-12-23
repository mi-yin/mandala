import { Ionicons } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import {
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

import { ScreenContainer } from '../components/layout/ScreenContainer';
import { useResponsiveLayout } from '../styles/responsive';
import {
  getArtworkDateLabel,
  readSavedArtworks,
  type SavedArtwork,
} from '../storage/savedArtworkStore';

import {
  getArtworkVisual,
} from '../utils/artworkVisual';


type FavoriteArtworksScreenProps = {
  onBack: () => void;

  onOpenArtwork: (
    artwork: SavedArtwork
  ) => void;
};


function getArtworkTitle(
  artwork: SavedArtwork,
) {
  if (
    artwork.creationSession
      ?.creationMode === 'paper'
  ) {
    return '纸质曼陀罗';
  }

  return (
    artwork.pattern?.name ??
    artwork.title ??
    '我的曼陀罗'
  );
}


function FavoriteArtworkCard({
  artwork,
  onOpenArtwork,
  cardWidth,
}: {
  artwork: SavedArtwork;

  cardWidth: number;

  onOpenArtwork: (
    artwork: SavedArtwork
  ) => void;
}) {
  const visual =
    getArtworkVisual(artwork);

  return (
    <TouchableOpacity
      style={[styles.artworkCard, { width: cardWidth }]}
      activeOpacity={0.82}
      onPress={() =>
        onOpenArtwork(artwork)
      }
    >
      <View
        style={
          styles.previewContainer
        }
      >
        {visual.source ? (
          <Image
            source={visual.source}
            resizeMode="contain"
            style={[
              styles.previewImage,

              visual.tintColor
                ? {
                    tintColor:
                      visual.tintColor,
                  }
                : null,
            ]}
          />
        ) : (
          <View
            style={
              styles.previewMissing
            }
          >
            <Ionicons
              name="image-outline"
              size={38}
              color="#B7C9CE"
            />

            <Text
              style={
                styles.previewMissingText
              }
            >
              暂无预览
            </Text>
          </View>
        )}

        <View
          style={
            styles.favoriteBadge
          }
        >
          <Ionicons
            name="heart"
            size={18}
            color="#18B7AA"
          />
        </View>
      </View>

      <View style={styles.cardCopy}>
        <Text
          style={styles.artworkTitle}
          numberOfLines={1}
        >
          {getArtworkTitle(artwork)}
        </Text>

        <Text
          style={styles.artworkDate}
        >
          {getArtworkDateLabel(
            artwork.createdAt
          )}
        </Text>
      </View>
    </TouchableOpacity>
  );
}


export function FavoriteArtworksScreen({
  onBack,
  onOpenArtwork,
}: FavoriteArtworksScreenProps) {
  const layout = useResponsiveLayout();

  const contentWidth =
    Math.min(layout.width, layout.contentMaxWidth) -
    layout.contentPadding * 2;

  const cardWidth =
    (contentWidth -
      layout.gridGap * (layout.gridColumns - 1)) /
    layout.gridColumns;

  const [
    favoriteArtworks,
    setFavoriteArtworks,
  ] = useState<SavedArtwork[]>([]);

  const [loading, setLoading] =
    useState(true);


  useEffect(() => {
    let cancelled = false;

    const loadFavorites =
      async () => {
        const artworks =
          await readSavedArtworks();

        if (cancelled) {
          return;
        }

        setFavoriteArtworks(
          artworks.filter(
            (artwork) =>
              artwork.isFavorite
          )
        );

        setLoading(false);
      };

    void loadFavorites();

    return () => {
      cancelled = true;
    };
  }, []);


  return (
    <ScreenContainer horizontalPadding={false} backgroundColor="#FAFBFB">
      <StatusBar style="dark" />

      <ScrollView
        contentContainerStyle={[
          styles.content,
          {
            maxWidth: undefined,
            paddingHorizontal: layout.contentPadding,
          },
        ]}
        showsVerticalScrollIndicator={
          false
        }
      >
        <View style={styles.topBar}>
          <TouchableOpacity
            style={styles.iconButton}
            onPress={onBack}
            activeOpacity={0.75}
          >
            <Ionicons
              name="chevron-back"
              size={30}
              color="#263238"
            />
          </TouchableOpacity>

          <Text style={styles.title}>
            我的收藏
          </Text>

          <View
            style={styles.topSpacer}
          />
        </View>


        {!loading &&
        favoriteArtworks.length >
          0 ? (
          <>
            <View
              style={
                styles.summaryRow
              }
            >
              <View>
                <Text
                  style={
                    styles.summaryTitle
                  }
                >
                  收藏的作品
                </Text>

                <Text
                  style={
                    styles.summarySubtitle
                  }
                >
                  留下你想再次回看的创作
                </Text>
              </View>

              <View
                style={
                  styles.countPill
                }
              >
                <Ionicons
                  name="heart"
                  size={17}
                  color="#18B7AA"
                />

                <Text
                  style={
                    styles.countText
                  }
                >
                  {
                    favoriteArtworks.length
                  }
                </Text>
              </View>
            </View>


            <View
              style={[
                styles.artworkGrid,
                { columnGap: layout.gridGap, rowGap: layout.gridGap },
              ]}
            >
              {favoriteArtworks.map(
                (artwork) => (
                  <FavoriteArtworkCard
                    key={artwork.id}
                    artwork={artwork}
                    cardWidth={cardWidth}
                    onOpenArtwork={
                      onOpenArtwork
                    }
                  />
                )
              )}
            </View>
          </>
        ) : null}


        {!loading &&
        favoriteArtworks.length ===
          0 ? (
          <View style={styles.empty}>
            <View
              style={
                styles.emptyIconWrap
              }
            >
              <Ionicons
                name="heart-outline"
                size={48}
                color="#7CCFC7"
              />
            </View>

            <Text
              style={
                styles.emptyTitle
              }
            >
              还没有收藏作品
            </Text>

            <Text
              style={
                styles.emptyDescription
              }
            >
              在作品详情中点击心形，
              喜欢的作品就会出现在这里。
            </Text>

            <TouchableOpacity
              style={
                styles.emptyButton
              }
              onPress={onBack}
              activeOpacity={0.82}
            >
              <Text
                style={
                  styles.emptyButtonText
                }
              >
                返回个人中心
              </Text>
            </TouchableOpacity>
          </View>
        ) : null}
      </ScrollView>
    </ScreenContainer>
  );
}


const styles = StyleSheet.create({
  safe: {
    flex: 1,

    backgroundColor: '#FAFBFB',
  },

  content: {
    width: '100%',

    maxWidth: 900,

    alignSelf: 'center',

    paddingHorizontal: 28,

    paddingTop: 22,

    paddingBottom: 46,
  },

  topBar: {
    height: 58,

    flexDirection: 'row',

    alignItems: 'center',

    justifyContent:
      'space-between',

    marginBottom: 22,
  },

  iconButton: {
    width: 48,

    height: 48,

    alignItems: 'center',

    justifyContent: 'center',
  },

  topSpacer: {
    width: 48,
  },

  title: {
    fontSize: 24,

    fontWeight: '800',

    color: '#263238',
  },

  summaryRow: {
    minHeight: 88,

    borderRadius: 20,

    backgroundColor: '#FFFFFF',

    borderWidth: 1,

    borderColor: '#EEF2F3',

    paddingHorizontal: 22,

    paddingVertical: 17,

    flexDirection: 'row',

    alignItems: 'center',

    justifyContent:
      'space-between',

    marginBottom: 20,
  },

  summaryTitle: {
    color: '#263238',

    fontSize: 20,

    fontWeight: '800',
  },

  summarySubtitle: {
    marginTop: 5,

    color: '#90A4AE',

    fontSize: 13,
  },

  countPill: {
    minWidth: 64,

    height: 38,

    paddingHorizontal: 12,

    borderRadius: 19,

    backgroundColor: '#EAF9F7',

    flexDirection: 'row',

    alignItems: 'center',

    justifyContent: 'center',

    gap: 6,
  },

  countText: {
    color: '#108F8A',

    fontSize: 16,

    fontWeight: '800',
  },

  artworkGrid: {
    flexDirection: 'row',

    flexWrap: 'wrap',

    justifyContent:
      'flex-start',
  },

  artworkCard: {
    width: '48.5%',

    borderRadius: 20,

    overflow: 'hidden',

    backgroundColor: '#FFFFFF',

    borderWidth: 1,

    borderColor: '#EEF2F3',
  },

  previewContainer: {
    width: '100%',

    aspectRatio: 1,

    backgroundColor: '#F7FAFA',

    alignItems: 'center',

    justifyContent: 'center',

    position: 'relative',
  },

  previewImage: {
    width: '90%',

    height: '90%',
  },

  previewMissing: {
    alignItems: 'center',

    justifyContent: 'center',
  },

  previewMissingText: {
    marginTop: 8,

    color: '#90A4AE',

    fontSize: 12,
  },

  favoriteBadge: {
    position: 'absolute',

    right: 12,

    top: 12,

    width: 36,

    height: 36,

    borderRadius: 18,

    backgroundColor:
      'rgba(255,255,255,0.94)',

    alignItems: 'center',

    justifyContent: 'center',
  },

  cardCopy: {
    minHeight: 76,

    paddingHorizontal: 15,

    paddingVertical: 13,
  },

  artworkTitle: {
    color: '#263238',

    fontSize: 16,

    fontWeight: '800',
  },

  artworkDate: {
    marginTop: 6,

    color: '#90A4AE',

    fontSize: 12,
  },

  empty: {
    minHeight: 520,

    alignItems: 'center',

    justifyContent: 'center',

    paddingHorizontal: 34,
  },

  emptyIconWrap: {
    width: 94,

    height: 94,

    borderRadius: 47,

    backgroundColor: '#EAF9F7',

    alignItems: 'center',

    justifyContent: 'center',
  },

  emptyTitle: {
    marginTop: 24,

    color: '#263238',

    fontSize: 20,

    fontWeight: '800',
  },

  emptyDescription: {
    marginTop: 11,

    maxWidth: 360,

    textAlign: 'center',

    color: '#78909C',

    fontSize: 14,

    lineHeight: 23,
  },

  emptyButton: {
    marginTop: 26,

    minHeight: 52,

    paddingHorizontal: 28,

    borderRadius: 26,

    backgroundColor: '#18B7AA',

    alignItems: 'center',

    justifyContent: 'center',
  },

  emptyButtonText: {
    color: '#FFFFFF',

    fontSize: 15,

    fontWeight: '800',
  },
});
