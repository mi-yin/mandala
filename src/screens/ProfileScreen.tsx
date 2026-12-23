import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useMemo, useState } from 'react';
import { Image, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { BottomTabBar } from '../components/home/BottomTabBar';
import {
  getArtworkDateLabel,
  readSavedArtworks,
  type SavedArtwork,
} from '../storage/savedArtworkStore';
import { getArtworkVisual } from '../utils/artworkVisual';
import type { UserProfile } from '../types/userProfile';

type ProfileScreenProps = {
  profile: UserProfile;
  onHome: () => void;
  onOpenGarden: () => void;
  onStartCreate: () => void;
  onOpenDevice: () => void;
  onOpenSettings: () => void;
  onOpenFavorites: () => void;
  onOpenArtwork: (artwork: SavedArtwork) => void;
};

const preferenceChips = [
  {
    key: 'calm' as const,
    label: '宁静',
    icon: 'leaf-outline' as const,
    color: '#18B7AA',
    bg: '#EAF8F6',
  },
  {
    key: 'focus' as const,
    label: '专注',
    icon: 'radio-button-on-outline' as const,
    color: '#0FAAA3',
    bg: '#EEF9F8',
  },
  {
    key: 'release' as const,
    label: '释放',
    icon: 'sunny-outline' as const,
    color: '#F28C28',
    bg: '#FFF4E8',
  },
  {
    key: 'bloom' as const,
    label: '绽放',
    icon: 'flower-tulip-outline' as const,
    color: '#1CAEA3',
    bg: '#EAF8F6',
  },
] as const;

function getCreativeDays(artworks: SavedArtwork[]) {
  return new Set(artworks.map((artwork) => new Date(artwork.createdAt).toDateString())).size;
}

function RecentArtworkPreview({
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
          styles.recentMissing
        }
      >
        <Ionicons
          name="image-outline"
          size={24}
          color="#B7C9CE"
        />
      </View>
    );
  }

  return (
    <Image
      source={artworkVisual.source}
      style={[
        styles.recentDrawing,
        artworkVisual.tintColor
          ? {
              tintColor:
                artworkVisual.tintColor,
            }
          : null,
      ]}
      resizeMode="contain"
    />
  );
}

function RecentArtworkRow({ artwork, onOpenArtwork }: { artwork: SavedArtwork; onOpenArtwork: (artwork: SavedArtwork) => void }) {
  return (
    <TouchableOpacity style={styles.recentRow} activeOpacity={0.82} onPress={() => onOpenArtwork(artwork)}>
      <View style={styles.recentThumb}>
        <RecentArtworkPreview
          artwork={artwork}
        />
      </View>
      <View style={styles.recentTextBlock}>
        <Text style={styles.recentTitle} numberOfLines={1}>
          {artwork.creationSession?.creationMode === 'paper' ? '纸质曼陀罗' : artwork.pattern?.name ?? '我的曼陀罗'}
        </Text>
        <Text style={styles.recentDate}>{getArtworkDateLabel(artwork.createdAt)}</Text>
      </View>
      <Ionicons name="chevron-forward" size={26} color="#7D8A91" />
    </TouchableOpacity>
  );
}

export function ProfileScreen({
  profile,
  onHome,
  onOpenGarden,
  onStartCreate,
  onOpenDevice,
  onOpenSettings,
  onOpenFavorites,
  onOpenArtwork,
}: ProfileScreenProps) {
  const [artworks, setArtworks] = useState<SavedArtwork[]>([]);

  useEffect(() => {
    let cancelled = false;

    const loadArtworks = async () => {
      const savedArtworks = await readSavedArtworks();
      if (!cancelled) {
        setArtworks(savedArtworks);
      }
    };

    void loadArtworks();

    return () => {
      cancelled = true;
    };
  }, []);

  const stats = useMemo(
    () => [
      { label: '创作天数', value: getCreativeDays(artworks) },
      { label: '作品数', value: artworks.length },
      {
        label: '收藏',
        value: artworks.filter(
          (artwork) =>
            artwork.isFavorite,
        ).length,
      },
    ],
    [artworks],
  );
  const recentArtworks = artworks.slice(0, 3);

  return (
    <View style={styles.safe}>
      <StatusBar style="dark" />
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.topBar}>
          <View style={styles.topSpacer} />
          <View style={styles.topActions}>
            <TouchableOpacity
              style={styles.iconButton}
              activeOpacity={0.75}
              onPress={onOpenSettings}
            >
              <Ionicons
                name="settings-outline"
                size={30}
                color="#263238"
              />
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.identityRow}>
          <View style={styles.avatarWrap}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>
                {profile.displayName.trim().slice(0, 1) || '花'}
              </Text>
            </View>
            <View style={styles.avatarBadge}>
              <Ionicons name="leaf" size={20} color="#FFFFFF" />
            </View>
          </View>
          <View style={styles.identityText}>
            <Text style={styles.name}>
              {profile.displayName}
            </Text>

            <Text style={styles.bio}>
              {profile.bio || '还没有填写个人简介'}
            </Text>
          </View>
        </View>

        <View style={styles.statsCard}>
          {stats.map((item, index) =>
            item.label === '收藏' ? (
              <TouchableOpacity
                key={item.label}
                style={styles.statItem}
                onPress={onOpenFavorites}
                activeOpacity={0.72}
                accessibilityLabel="查看我的收藏"
              >
                {index > 0 ? (
                  <View
                    style={styles.statDivider}
                  />
                ) : null}

                <Text
                  style={styles.statLabel}
                >
                  {item.label}
                </Text>

                <View
                  style={
                    styles.favoriteStatValueRow
                  }
                >
                  <Text
                    style={styles.statValue}
                  >
                    {item.value}
                  </Text>

                  <Ionicons
                    name="chevron-forward"
                    size={17}
                    color="#90A4AE"
                  />
                </View>
              </TouchableOpacity>
            ) : (
              <View
                key={item.label}
                style={styles.statItem}
              >
                {index > 0 ? (
                  <View
                    style={styles.statDivider}
                  />
                ) : null}

                <Text
                  style={styles.statLabel}
                >
                  {item.label}
                </Text>

                <Text
                  style={styles.statValue}
                >
                  {item.value}
                </Text>
              </View>
            )
          )}
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>我的偏好</Text>
          <View style={styles.preferenceRow}>
            {profile.preferences.length > 0 ? (
              preferenceChips
                .filter((chip) =>
                  profile.preferences.includes(
                    chip.key
                  )
                )
                .map((chip) => (
                  <View
                    key={chip.key}
                    style={[
                      styles.preferenceChip,
                      {
                        backgroundColor:
                          chip.bg,
                      },
                    ]}
                  >
                    {chip.key === 'bloom' ? (
                      <MaterialCommunityIcons
                        name={chip.icon}
                        size={22}
                        color={chip.color}
                      />
                    ) : (
                      <Ionicons
                        name={chip.icon}
                        size={22}
                        color={chip.color}
                      />
                    )}

                    <Text
                      style={[
                        styles.preferenceText,
                        {
                          color:
                            chip.color,
                        },
                      ]}
                    >
                      {chip.label}
                    </Text>
                  </View>
                ))
            ) : (
              <Text
                style={
                  styles.emptyPreferenceText
                }
              >
                还没有设置创作偏好
              </Text>
            )}
          </View>
        </View>

        <View style={styles.recentHeader}>
          <Text style={styles.sectionTitle}>最近作品</Text>
          <TouchableOpacity style={styles.moreButton} onPress={onOpenGarden} activeOpacity={0.75}>
            <Text style={styles.moreText}>查看更多</Text>
            <Ionicons name="chevron-forward" size={22} color="#7D8A91" />
          </TouchableOpacity>
        </View>

        <View style={styles.recentCard}>
          {recentArtworks.length > 0 ? (
            recentArtworks.map((artwork, index) => (
              <View key={artwork.id}>
                <RecentArtworkRow artwork={artwork} onOpenArtwork={onOpenArtwork} />
                {index < recentArtworks.length - 1 ? <View style={styles.rowDivider} /> : null}
              </View>
            ))
          ) : (
            <View style={styles.emptyRecent}>
              <Ionicons name="flower-outline" size={44} color="#B7C9CE" />
              <Text style={styles.emptyTitle}>还没有作品</Text>
            </View>
          )}
        </View>

      </ScrollView>

      <BottomTabBar
        activeTab="profile"
        onHome={onHome}
        onGarden={onOpenGarden}
        onCreate={onStartCreate}
        onDevice={onOpenDevice}
        onProfile={() => undefined}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: '#FAFBFB',
  },
  content: {
    paddingHorizontal: 30,
    paddingTop: 34,
    paddingBottom: 28,
  },
  topBar: {
    minHeight: 46,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 22,
  },
  topSpacer: {
    width: 80,
  },
  topActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  iconButton: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  identityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    marginBottom: 28,
  },
  avatarWrap: {
    width: 118,
    height: 118,
    marginRight: 28,
  },
  avatar: {
    width: 112,
    height: 112,
    borderRadius: 56,
    borderWidth: 8,
    borderColor: '#FFFFFF',
    backgroundColor: '#EAF8F6',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#78909C',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.14,
    shadowRadius: 18,
    elevation: 4,
  },
  avatarText: {
    fontSize: 44,
    fontWeight: '800',
    color: '#18B7AA',
  },
  avatarBadge: {
    position: 'absolute',
    right: 4,
    bottom: 8,
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#18B7AA',
    borderWidth: 3,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  identityText: {
    flex: 1,
  },
  name: {
    fontSize: 34,
    fontWeight: '800',
    color: '#263238',
    marginBottom: 12,
  },
  bio: {
    fontSize: 18,
    lineHeight: 26,
    color: '#78909C',
  },
  statsCard: {
    minHeight: 134,
    borderRadius: 24,
    backgroundColor: '#FFFFFF',
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 22,
    shadowColor: '#78909C',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.1,
    shadowRadius: 24,
    elevation: 4,
    marginBottom: 36,
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
    position: 'relative',
  },
  statDivider: {
    position: 'absolute',
    left: 0,
    top: 16,
    bottom: 16,
    width: 1,
    backgroundColor: '#E3E8EA',
  },
  statLabel: {
    fontSize: 18,
    color: '#78909C',
    marginBottom: 14,
  },
  statValue: {
    fontSize: 36,
    fontWeight: '700',
    color: '#101820',
  },

  favoriteStatValueRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },

  section: {
    marginBottom: 30,
  },
  sectionTitle: {
    fontSize: 26,
    fontWeight: '800',
    color: '#101820',
  },
  preferenceRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 16,
    marginTop: 22,
  },
  preferenceChip: {
    minWidth: 132,
    height: 54,
    borderRadius: 27,
    paddingHorizontal: 22,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  preferenceText: {
    fontSize: 20,
    fontWeight: '700',
  },

  emptyPreferenceText: {
    marginTop: 2,
    color: '#90A4AE',
    fontSize: 15,
  },
  recentHeader: {
    paddingTop: 26,
    borderTopWidth: 1,
    borderTopColor: '#E5EBED',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  moreButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  moreText: {
    fontSize: 18,
    color: '#78909C',
  },
  recentCard: {
    borderRadius: 22,
    backgroundColor: '#FFFFFF',
    overflow: 'hidden',
    shadowColor: '#78909C',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.08,
    shadowRadius: 20,
    elevation: 3,
  },
  recentRow: {
    minHeight: 110,
    paddingHorizontal: 18,
    flexDirection: 'row',
    alignItems: 'center',
  },
  recentThumb: {
    width: 86,
    height: 86,
    marginRight: 22,
    position: 'relative',
  },
  recentPattern: {
    ...StyleSheet.absoluteFillObject,
    width: '100%',
    height: '100%',
    opacity: 0.88,
  },
  recentDrawing: {
    ...StyleSheet.absoluteFillObject,
    width: '100%',
    height: '100%',
  },
  recentMissing: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F7FAFA',
  },

  recentTextBlock: {
    flex: 1,
  },
  recentTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: '#101820',
    marginBottom: 8,
  },
  recentDate: {
    fontSize: 17,
    color: '#78909C',
  },
  rowDivider: {
    height: 1,
    marginLeft: 126,
    backgroundColor: '#EEF2F3',
  },
  emptyRecent: {
    minHeight: 180,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 24,
  },
  emptyTitle: {
    marginTop: 10,
    fontSize: 20,
    fontWeight: '700',
    color: '#263238',
  },
});
