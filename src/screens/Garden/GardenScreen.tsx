import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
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
    <View style={styles.safe}>
      <StatusBar style="dark" />
      <View style={styles.container}>
        <View style={styles.topBar}>
          <TouchableOpacity style={styles.iconBtn} onPress={onBack} activeOpacity={0.75}>
            <Ionicons name="chevron-back" size={34} color="#263238" />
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
          <Ionicons name="time-outline" size={28} color={activeTab === 'time' ? '#18B7AA' : '#6F7B82'} />
          <Text style={activeTab === 'time' ? [styles.gardenTabText, styles.gardenTabTextActive] : styles.gardenTabText}>
            时间
          </Text>
          {activeTab === 'time' ? <View style={styles.gardenTabIndicator} /> : null}
        </TouchableOpacity>
        <TouchableOpacity style={styles.gardenTabItem} activeOpacity={0.8} onPress={() => onChangeTab('emotion')}>
          <MaterialCommunityIcons
            name="heart-circle-outline"
            size={28}
            color={activeTab === 'emotion' ? '#18B7AA' : '#6F7B82'}
          />
          <Text style={activeTab === 'emotion' ? [styles.gardenTabText, styles.gardenTabTextActive] : styles.gardenTabText}>
            情绪
          </Text>
          {activeTab === 'emotion' ? <View style={styles.gardenTabIndicator} /> : null}
        </TouchableOpacity>
        <TouchableOpacity style={styles.gardenTabItem} activeOpacity={0.8} onPress={() => onChangeTab('color')}>
          <Ionicons name="color-palette-outline" size={28} color={activeTab === 'color' ? '#18B7AA' : '#6F7B82'} />
          <Text style={activeTab === 'color' ? [styles.gardenTabText, styles.gardenTabTextActive] : styles.gardenTabText}>
            色彩
          </Text>
          {activeTab === 'color' ? <View style={styles.gardenTabIndicator} /> : null}
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#FAFBFB' },
  loading: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  loadingText: { marginTop: 14, color: '#607D8B', fontSize: 15 },
  container: {
    flex: 1,
    backgroundColor: '#FAFBFB',
    paddingHorizontal: 28,
    paddingTop: 20,
  },
  topBar: {
    height: 68,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  iconBtn: {
    width: 54,
    height: 54,
    alignItems: 'center',
    justifyContent: 'center',
  },
  titleWrap: {
    alignItems: 'center',
  },
  title: {
    fontSize: 30,
    fontWeight: '700',
    color: '#263238',
  },
  gardenTabBar: {
    height: 88,
    marginHorizontal: 0,
    marginBottom: 0,
    borderRadius: 0,
    backgroundColor: '#FFFFFF',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    shadowColor: '#78909C',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.12,
    shadowRadius: 20,
    elevation: 5,
  },
  gardenTabItem: {
    width: 108,
    height: 70,
    alignItems: 'center',
    justifyContent: 'center',
  },
  gardenTabText: {
    marginTop: 2,
    fontSize: 16,
    fontWeight: '500',
    color: '#6F7B82',
  },
  gardenTabTextActive: {
    color: '#18B7AA',
    fontWeight: '700',
  },
  gardenTabIndicator: {
    width: 18,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#BDEBE7',
    marginTop: 4,
  },
});
