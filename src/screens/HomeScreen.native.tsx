import {
  Ionicons,
  MaterialCommunityIcons,
} from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import {
  Image,
  ImageBackground,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

import { BottomTabBar } from '../components/home/BottomTabBar';
import { ScreenContainer } from '../components/layout/ScreenContainer';
import {
  mobileColors,
  mobileLayout,
  mobileRadius,
  mobileSpacing,
  mobileTypography,
} from '../styles/mobileTokens';
import {
  fs,
  s,
  vs,
  useResponsiveLayout,
} from '../styles/responsive';

function getGreetingByHour(
  hour: number,
): string {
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
  const layout = useResponsiveLayout();

  const greeting =
    getGreetingByHour(
      new Date().getHours(),
    );

  const menuItems = [
    {
      icon: (
        <MaterialCommunityIcons
          name="microphone-outline"
          size={s(23)}
          color={
            mobileColors.primary
          }
        />
      ),
      title: '语音记录心情',
      desc: '记录此刻心情，为你推荐合适图案',
      onPress:
        onStartCreate,
    },
    {
      icon: (
        <Ionicons
          name="image-outline"
          size={s(23)}
          color="#36A3FF"
        />
      ),
      title: '上传作品',
      desc: '拍照或选择纸质画作，保存到花园',
      onPress:
        onUploadArtwork,
    },
    {
      icon: (
        <MaterialCommunityIcons
          name="flower-tulip-outline"
          size={s(23)}
          color="#39C27F"
        />
      ),
      title: '我的花园',
      desc: '查看你的成长与变化',
      onPress:
        onOpenGarden,
    },
  ];

  return (
    <View style={styles.root}>
      <StatusBar style="dark" />

      <ImageBackground
        source={require(
          '../../assets/homepage/bck_1.png'
        )}
        resizeMode="cover"
        style={styles.background}
      >
        <ScreenContainer
          edges={['top', 'left', 'right']}
          horizontalPadding={false}
          backgroundColor="transparent"
        >
          <ScrollView
            style={styles.scroll}
            contentContainerStyle={[
              styles.content,
              { paddingHorizontal: layout.contentPadding },
            ]}
            showsVerticalScrollIndicator={
              false
            }
          >
            <View
              style={styles.header}
            >
              <Text
                style={styles.title}
              >
                Hi, {greeting}
              </Text>

              <Text
                style={styles.subtitle}
              >
                今天想用曼陀罗记录怎样的自己？
              </Text>
            </View>

            <View
              style={styles.flowerWrap}
            >
              <Image
                source={require(
                  '../../assets/homepage/flower1.png'
                )}
                style={
                  styles.flowerImage
                }
                resizeMode="contain"
              />
            </View>

            <TouchableOpacity
              style={
                styles.primaryButton
              }
              activeOpacity={0.85}
              onPress={
                onStartCreate
              }
            >
              <Text
                style={
                  styles.primaryButtonText
                }
              >
                开始创作
              </Text>
            </TouchableOpacity>

            <View
              style={styles.menuList}
            >
              {menuItems.map(
                (item) => (
                  <TouchableOpacity
                    key={
                      item.title
                    }
                    style={
                      styles.menuCard
                    }
                    activeOpacity={
                      0.82
                    }
                    onPress={
                      item.onPress
                    }
                  >
                    <View
                      style={
                        styles.menuRow
                      }
                    >
                      <View
                        style={
                          styles.iconCircle
                        }
                      >
                        {item.icon}
                      </View>

                      <View
                        style={
                          styles.menuTextWrap
                        }
                      >
                        <Text
                          style={
                            styles.menuTitle
                          }
                        >
                          {item.title}
                        </Text>

                        <Text
                          style={
                            styles.menuDesc
                          }
                          numberOfLines={
                            2
                          }
                        >
                          {item.desc}
                        </Text>
                      </View>

                      <Ionicons
                        name="chevron-forward"
                        size={s(22)}
                        color={
                          mobileColors.muted
                        }
                      />
                    </View>
                  </TouchableOpacity>
                ),
              )}
            </View>
          </ScrollView>

          <BottomTabBar
            activeTab="home"
            onHome={() =>
              undefined
            }
            onGarden={
              onOpenGarden
            }
            onCreate={
              onStartCreate
            }
            onDevice={
              onOpenDevice
            }
            onProfile={
              onOpenProfile
            }
          />
        </ScreenContainer>
      </ImageBackground>
    </View>
  );
}

const styles =
  StyleSheet.create({
    root: {
      flex: 1,
      backgroundColor:
        mobileColors.background,
    },

    background: {
      flex: 1,
    },

    scroll: {
      flex: 1,
    },

    content: {
      flexGrow: 1,
      paddingHorizontal:
        mobileLayout.screenHorizontal,
      paddingTop:
        mobileSpacing.xs,
      paddingBottom:
        mobileSpacing.lg,
    },

    header: {
      marginBottom:
        mobileSpacing.xs,
    },

    title: {
      ...mobileTypography
        .pageTitle,
      color:
        mobileColors.text,
      marginBottom:
        mobileSpacing.xxs,
    },

    subtitle: {
      ...mobileTypography.body,
      color:
        mobileColors.primary,
      maxWidth: s(310),
    },

    flowerWrap: {
      width: s(218),
      height: s(218),
      alignSelf: 'center',
      alignItems: 'center',
      justifyContent: 'center',
      marginTop: vs(2),
      marginBottom: vs(6),
    },

    flowerImage: {
      width: '100%',
      height: '100%',
    },

    primaryButton: {
      height:
        mobileLayout.buttonHeight,
      width: '78%',
      maxWidth: s(300),
      alignSelf: 'center',
      alignItems: 'center',
      justifyContent: 'center',
      borderRadius:
        mobileRadius.pill,
      backgroundColor:
        mobileColors.primary,
      marginBottom:
        mobileSpacing.sm,
      shadowColor:
        mobileColors.primary,
      shadowOffset: {
        width: 0,
        height: 5,
      },
      shadowOpacity: 0.17,
      shadowRadius: 10,
      elevation: 3,
    },

    primaryButtonText: {
      fontSize: fs(19),
      lineHeight: fs(24),
      fontWeight: '700',
      color: '#FFFFFF',
    },

    menuList: {
      gap:
        mobileSpacing.xs,
    },

    menuCard: {
      width: '100%',
      minHeight:
        mobileLayout.cardMinHeight,
      justifyContent:
        'center',
      paddingHorizontal:
        mobileSpacing.sm,
      paddingVertical:
        mobileSpacing.xs,
      borderRadius:
        mobileRadius.md,
      backgroundColor:
        'rgba(255,255,255,0.94)',
      shadowColor:
        '#78909C',
      shadowOffset: {
        width: 0,
        height: 3,
      },
      shadowOpacity: 0.06,
      shadowRadius: 9,
      elevation: 2,
    },

    menuRow: {
      flexDirection: 'row',
      alignItems: 'center',
    },

    iconCircle: {
      width: s(42),
      height: s(42),
      borderRadius: s(21),
      alignItems: 'center',
      justifyContent: 'center',
      borderWidth: 1,
      borderColor:
        mobileColors.border,
      backgroundColor:
        '#FFFFFF',
      marginRight:
        mobileSpacing.sm,
    },

    menuTextWrap: {
      flex: 1,
      paddingRight:
        mobileSpacing.xs,
    },

    menuTitle: {
      ...mobileTypography
        .cardTitle,
      color:
        mobileColors.text,
      marginBottom: 1,
    },

    menuDesc: {
      ...mobileTypography
        .caption,
      color:
        mobileColors.muted,
    },
  });
