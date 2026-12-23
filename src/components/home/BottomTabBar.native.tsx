import {
  Ionicons,
  MaterialCommunityIcons,
} from '@expo/vector-icons';
import {
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import {
  useSafeAreaInsets,
} from 'react-native-safe-area-context';

import {
  mobileColors,
} from '../../styles/mobileTokens';
import {
  fs,
  s,
  useResponsiveLayout,
} from '../../styles/responsive';

type BottomTabBarProps = {
  activeTab?:
    | 'home'
    | 'garden'
    | 'create'
    | 'device'
    | 'profile';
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
  const insets =
    useSafeAreaInsets();

  const layout =
    useResponsiveLayout();

  const tabs = [
    {
      label: '首页',
      key: 'home',
      onPress: onHome,
      icon: (
        active: boolean,
      ) => (
        <Ionicons
          name="home"
          size={s(25)}
          color={
            active
              ? mobileColors.primary
              : mobileColors.muted
          }
        />
      ),
    },
    {
      label: '花园',
      key: 'garden',
      onPress: onGarden,
      icon: (
        active: boolean,
      ) => (
        <MaterialCommunityIcons
          name="flower-outline"
          size={s(25)}
          color={
            active
              ? mobileColors.primary
              : mobileColors.muted
          }
        />
      ),
    },
    {
      label: '创作',
      key: 'create',
      onPress: onCreate,
      icon: (
        _active: boolean,
      ) => (
        <Ionicons
          name="add"
          size={s(30)}
          color="#FFFFFF"
        />
      ),
    },
    {
      label: '设备',
      key: 'device',
      onPress: onDevice,
      icon: (
        active: boolean,
      ) => (
        <Ionicons
          name="settings-outline"
          size={s(25)}
          color={
            active
              ? mobileColors.primary
              : mobileColors.muted
          }
        />
      ),
    },
    {
      label: '我的',
      key: 'profile',
      onPress: onProfile,
      icon: (
        active: boolean,
      ) => (
        <Ionicons
          name="person-outline"
          size={s(25)}
          color={
            active
              ? mobileColors.primary
              : mobileColors.muted
          }
        />
      ),
    },
  ] as const;

  return (
    <View
      style={[
        styles.tabbar,
        {
          minHeight:
            layout.tabBarHeight +
            insets.bottom,
          maxWidth:
            layout.contentMaxWidth,
          paddingBottom:
            Math.max(
              insets.bottom,
              7,
            ),
        },
      ]}
    >
      {tabs.map(
        (tab) =>
          tab.key ===
          'create' ? (
            <TouchableOpacity
              key={
                tab.label
              }
              style={
                styles.createButton
              }
              activeOpacity={
                tab.onPress
                  ? 0.78
                  : 1
              }
              onPress={
                tab.onPress
              }
              disabled={
                !tab.onPress
              }
              accessibilityRole="button"
              accessibilityLabel="开始创作"
            >
              {tab.icon(
                false,
              )}
            </TouchableOpacity>
          ) : (
            <TouchableOpacity
              key={
                tab.label
              }
              style={
                styles.tabEntry
              }
              activeOpacity={
                tab.onPress
                  ? 0.75
                  : 1
              }
              onPress={
                tab.onPress
              }
              disabled={
                !tab.onPress
              }
              accessibilityRole="button"
            >
              {tab.icon(
                tab.key ===
                  activeTab,
              )}

              <Text
                style={[
                  styles.label,
                  tab.key ===
                    activeTab &&
                    styles.activeLabel,
                ]}
              >
                {tab.label}
              </Text>
            </TouchableOpacity>
          ),
      )}
    </View>
  );
}

const styles =
  StyleSheet.create({
    tabbar: {
      width: '100%',
      alignSelf: 'center',
      flexDirection: 'row',
      alignItems:
        'flex-start',
      justifyContent:
        'space-around',
      paddingTop: 8,
      paddingHorizontal: 6,
      backgroundColor:
        'rgba(255,255,255,0.98)',
      borderTopWidth:
        StyleSheet
          .hairlineWidth,
      borderTopColor:
        '#EEF2F3',
      shadowColor:
        '#78909C',
      shadowOffset: {
        width: 0,
        height: -2,
      },
      shadowOpacity: 0.08,
      shadowRadius: 8,
      elevation: 8,
    },

    tabEntry: {
      minWidth: s(54),
      alignItems: 'center',
      justifyContent:
        'center',
      gap: 2,
      paddingTop: 2,
    },

    label: {
      fontSize: fs(11),
      lineHeight: fs(15),
      color:
        mobileColors.muted,
      fontWeight: '500',
    },

    activeLabel: {
      color:
        mobileColors.primary,
      fontWeight: '700',
    },

    createButton: {
      width: s(52),
      height: s(52),
      borderRadius: s(26),
      alignItems: 'center',
      justifyContent:
        'center',
      marginTop: -14,
      backgroundColor:
        mobileColors.primary,
      shadowColor:
        mobileColors.primary,
      shadowOffset: {
        width: 0,
        height: 6,
      },
      shadowOpacity: 0.23,
      shadowRadius: 10,
      elevation: 7,
    },
  });
