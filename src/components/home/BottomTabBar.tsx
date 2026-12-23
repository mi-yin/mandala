import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { Text, TouchableOpacity, View } from 'react-native';
import { homeStyles as styles } from '../../styles/homeStyles';

type BottomTabBarProps = {
  activeTab?: 'home' | 'garden' | 'create' | 'device' | 'profile';
  onHome?: () => void;
  onGarden?: () => void;
  onCreate?: () => void;
  onDevice?: () => void;
  onProfile?: () => void;
};

export function BottomTabBar({
  activeTab = 'home',
  onHome,
  onGarden,
  onCreate,
  onDevice,
  onProfile,
}: BottomTabBarProps) {
  const tabs = [
    {
      label: '首页',
      key: 'home',
      onPress: onHome,
      icon: (active: boolean) => <Ionicons name="home" size={38} color={active ? '#18B7AA' : '#78909C'} />,
    },
    {
      label: '花园',
      key: 'garden',
      onPress: onGarden,
      icon: (active: boolean) => (
        <MaterialCommunityIcons name="flower-outline" size={38} color={active ? '#18B7AA' : '#78909C'} />
      ),
    },
    {
      label: '创作',
      key: 'create',
      onPress: onCreate,
      icon: () => <Ionicons name="add" size={38} color="#FFFFFF" />,
    },
    {
      label: '设备',
      key: 'device',
      onPress: onDevice,
      icon: (active: boolean) => (
        <Ionicons
          name="settings-outline"
          size={38}
          color={
            active
              ? '#18B7AA'
              : '#78909C'
          }
        />
      ),
    },
    {
      label: '我的',
      key: 'profile',
      onPress: onProfile,
      icon: (active: boolean) => <Ionicons name="person-outline" size={38} color={active ? '#18B7AA' : '#78909C'} />,
    },
  ];

  return (
    <View style={styles.tabbar}>
      {tabs.map((tab) =>
        tab.key === 'create' ? (
          <TouchableOpacity
            key={tab.label}
            style={styles.createTabButton}
            activeOpacity={tab.onPress ? 0.78 : 1}
            onPress={tab.onPress}
            disabled={!tab.onPress}
          >
            {tab.icon(tab.key === activeTab)}
          </TouchableOpacity>
        ) : (
          <TouchableOpacity
            key={tab.label}
            style={styles.tabEntry}
            activeOpacity={tab.onPress ? 0.75 : 1}
            onPress={tab.onPress}
            disabled={!tab.onPress}
          >
            {tab.icon(tab.key === activeTab)}
            <Text style={tab.key === activeTab ? [styles.tabItem, styles.tabActive] : styles.tabItem}>
              {tab.label}
            </Text>
          </TouchableOpacity>
        ),
      )}
    </View>
  );
}
