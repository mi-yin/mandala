import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { ScreenContainer } from '../../components/layout/ScreenContainer';
import { fs, ms, s, useResponsiveLayout, vs } from '../../styles/responsive';
import { readSavedArtworks, type SavedArtwork } from '../../storage/savedArtworkStore';
import { ColorGardenView } from './ColorGardenView';
import { EmotionGardenView } from './EmotionGardenView';
import type { GardenTab } from './gardenUtils';
import { TimeGardenView } from './TimeGardenView';

type GardenScreenProps = {
  onBack: () => void;
  onHome: () => void;
  onStartCreate: () => void;
  onOpenArtwork: (artwork: SavedArtwork) => void;
  activeTab: GardenTab;
  onChangeTab: (tab: GardenTab) => void;
};

export function GardenScreen({ onBack, onStartCreate, onOpenArtwork, activeTab, onChangeTab }: GardenScreenProps) {
  const layout = useResponsiveLayout();
  const styles = useMemo(() => createStyles(layout), [layout]);
  const [artworks, setArtworks] = useState<SavedArtwork[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    const loadArtworks = async () => {
      try {
        const savedArtworks = await readSavedArtworks();
        if (!cancelled) setArtworks(savedArtworks);
      } catch (error) {
        console.warn('[garden] Could not load artworks', error);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    void loadArtworks();

    return () => {
      cancelled = true;
    };
  }, []);

  const title = activeTab === 'time' ? '时间花园' : activeTab === 'emotion' ? '情绪花园' : '色彩花园';

  return (
    <ScreenContainer horizontalPadding={false} backgroundColor="#FAFBFB">
      <StatusBar style="dark" />
      <View style={styles.container}>
        <View style={styles.topBar}>
          <TouchableOpacity style={styles.iconBtn} onPress={onBack} activeOpacity={0.75}>
            <Ionicons name="chevron-back" size={s(24)} color="#263238" />
          </TouchableOpacity>
          <View style={styles.titleWrap}>
            <Text style={styles.title}>{title}</Text>
          </View>
          <View style={styles.iconBtn} />
        </View>

        {loading ? (
          <View style={styles.loading}>
            <ActivityIndicator size="large" color="#18B7AA" />
            <Text style={styles.loadingText}>正在打开花园…</Text>
          </View>
        ) : activeTab === 'time' ? (
          <TimeGardenView artworks={artworks} onStartCreate={onStartCreate} onOpenArtwork={onOpenArtwork} />
        ) : activeTab === 'emotion' ? (
          <EmotionGardenView artworks={artworks} onOpenArtwork={onOpenArtwork} />
        ) : (
          <ColorGardenView artworks={artworks} onOpenArtwork={onOpenArtwork} />
        )}
      </View>

      <View style={styles.gardenTabBar}>
        <TouchableOpacity style={styles.gardenTabItem} activeOpacity={0.8} onPress={() => onChangeTab('time')}>
          <Ionicons name="time-outline" size={s(22)} color={activeTab === 'time' ? '#18B7AA' : '#6F7B82'} />
          <Text style={activeTab === 'time' ? [styles.gardenTabText, styles.gardenTabTextActive] : styles.gardenTabText}>
            时间
          </Text>
          {activeTab === 'time' ? <View style={styles.gardenTabIndicator} /> : null}
        </TouchableOpacity>
        <TouchableOpacity style={styles.gardenTabItem} activeOpacity={0.8} onPress={() => onChangeTab('emotion')}>
          <MaterialCommunityIcons
            name="heart-circle-outline"
            size={s(22)}
            color={activeTab === 'emotion' ? '#18B7AA' : '#6F7B82'}
          />
          <Text style={activeTab === 'emotion' ? [styles.gardenTabText, styles.gardenTabTextActive] : styles.gardenTabText}>
            情绪
          </Text>
          {activeTab === 'emotion' ? <View style={styles.gardenTabIndicator} /> : null}
        </TouchableOpacity>
        <TouchableOpacity style={styles.gardenTabItem} activeOpacity={0.8} onPress={() => onChangeTab('color')}>
          <Ionicons name="color-palette-outline" size={s(22)} color={activeTab === 'color' ? '#18B7AA' : '#6F7B82'} />
          <Text style={activeTab === 'color' ? [styles.gardenTabText, styles.gardenTabTextActive] : styles.gardenTabText}>
            色彩
          </Text>
          {activeTab === 'color' ? <View style={styles.gardenTabIndicator} /> : null}
        </TouchableOpacity>
      </View>
    </ScreenContainer>
  );
}

function createStyles(layout: ReturnType<typeof useResponsiveLayout>) {
  return StyleSheet.create({
    loading: { flex: 1, alignItems: 'center', justifyContent: 'center' },
    loadingText: { marginTop: ms(12), color: '#607D8B', fontSize: fs(14) },
    container: {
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
    gardenTabBar: {
      minHeight: vs(68),
      backgroundColor: '#FFFFFF',
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-around',
      shadowColor: '#78909C',
      shadowOffset: { width: 0, height: 6 },
      shadowOpacity: 0.12,
      shadowRadius: 16,
      elevation: 4,
    },
    gardenTabItem: {
      flex: 1,
      maxWidth: s(160),
      minHeight: vs(58),
      alignItems: 'center',
      justifyContent: 'center',
    },
    gardenTabText: {
      marginTop: ms(2),
      fontSize: fs(13),
      fontWeight: '500',
      color: '#6F7B82',
    },
    gardenTabTextActive: {
      color: '#18B7AA',
      fontWeight: '700',
    },
    gardenTabIndicator: {
      width: s(18),
      height: s(4),
      borderRadius: ms(2),
      backgroundColor: '#BDEBE7',
      marginTop: ms(4),
    },
  });
}
