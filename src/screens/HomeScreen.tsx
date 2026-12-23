import { StatusBar } from 'expo-status-bar';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import {
  Image,
  ImageBackground,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { BottomTabBar } from '../components/home/BottomTabBar';
import { homeStyles as styles } from '../styles/homeStyles';

function getGreetingByHour(hour: number): string {
  if (hour >= 0 && hour < 6) {
    return '凌晨好';
  }
  if (hour >= 6 && hour < 11) {
    return '早上好';
  }
  if (hour >= 11 && hour < 13) {
    return '中午好';
  }
  if (hour >= 13 && hour < 18) {
    return '下午好';
  }
  return '晚上好';
}

type HomeScreenProps = {
  onStartCreate: () => void;
  onUploadArtwork: () => void;
  onOpenGarden: () => void;
  onOpenDevice: () => void;
  onOpenProfile: () => void;
};

export function HomeScreen({
  onStartCreate,
  onUploadArtwork,
  onOpenGarden,
  onOpenDevice,
  onOpenProfile,
}: HomeScreenProps) {
  const greeting = getGreetingByHour(new Date().getHours());

  const menuItems = [
    {
      icon: (
        <MaterialCommunityIcons
          name="microphone-outline"
          size={30}
          color="#18B7AA"
        />
      ),
      title: '语音记录心情',
      desc: '记录此刻心情，为你推荐合适图案',
      onPress: onStartCreate,
    },
    {
      icon: (
        <Ionicons
          name="image-outline"
          size={30}
          color="#36A3FF"
        />
      ),
      title: '上传作品',
      desc: '拍照或选择纸质画作，保存到花园',
      onPress: onUploadArtwork,
    },
    {
      icon: (
        <MaterialCommunityIcons
          name="flower-tulip-outline"
          size={30}
          color="#39C27F"
        />
      ),
      title: '我的花园',
      desc: '查看你的成长与变化',
      onPress: onOpenGarden,
    },
  ];

  return (
    <View style={styles.safe}>
      <StatusBar style="dark" />

      <ImageBackground
        source={require('../../assets/homepage/bck_1.png')}
        resizeMode="cover"
        style={styles.container}
      >
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.header}>
            <Text style={styles.title}>
              Hi, {greeting}
            </Text>

            <Text style={styles.subtitle}>
              今天想用曼陀罗记录怎样的自己？
            </Text>
          </View>

          <View style={styles.flowerWrap}>
            <Image
              source={require('../../assets/homepage/flower1.png')}
              style={styles.flowerImage}
              resizeMode="contain"
            />
          </View>

          <TouchableOpacity
            style={styles.primaryButton}
            activeOpacity={0.85}
            onPress={onStartCreate}
          >
            <Text style={styles.primaryButtonText}>
              开始创作
            </Text>
          </TouchableOpacity>

          <View style={styles.menuList}>
            {menuItems.map((item) => (
              <TouchableOpacity
                key={item.title}
                style={styles.menuCard}
                activeOpacity={0.82}
                onPress={item.onPress}
                disabled={!item.onPress}
              >
                <View style={styles.menuRow}>
                  <View style={styles.iconCircle}>
                    {item.icon}
                  </View>

                  <View style={styles.menuTextWrap}>
                    <Text style={styles.menuTitle}>
                      {item.title}
                    </Text>

                    <Text style={styles.menuDesc}>
                      {item.desc}
                    </Text>
                  </View>

                  <Ionicons
                    name="chevron-forward"
                    size={30}
                    color="#78909C"
                  />
                </View>
              </TouchableOpacity>
            ))}
          </View>
        </ScrollView>

        <BottomTabBar
          activeTab="home"
          onHome={() => undefined}
          onGarden={onOpenGarden}
          onCreate={onStartCreate}
          onDevice={onOpenDevice}
          onProfile={onOpenProfile}
        />
      </ImageBackground>
    </View>
  );
}