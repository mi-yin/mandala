import {
  Ionicons,
  MaterialCommunityIcons,
} from '@expo/vector-icons';

import { StatusBar } from 'expo-status-bar';

import { useState } from 'react';

import {
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

import { BottomTabBar } from '../components/home/BottomTabBar';
import { ScreenContainer } from '../components/layout/ScreenContainer';
import { useResponsiveLayout } from '../styles/responsive';


type DeviceScreenProps = {
  onHome: () => void;
  onGarden: () => void;
  onCreate: () => void;
  onProfile: () => void;
};


export function DeviceScreen({
  onHome,
  onGarden,
  onCreate,
  onProfile,
}: DeviceScreenProps) {
  const layout = useResponsiveLayout();

  const [
    notice,
    setNotice,
  ] = useState<string | null>(
    null,
  );


  const showHardwareNotice = (
    feature: string,
  ) => {
    setNotice(
      `${feature}将在后续 Lite 硬件接入阶段开放。当前版本不会模拟蓝牙连接、电量或设备状态。`,
    );
  };


  return (
    <ScreenContainer horizontalPadding={false} backgroundColor="#FAFBFB">
      <StatusBar style="dark" />

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[
          styles.content,
          {
            paddingHorizontal: layout.contentPadding,
            paddingTop: layout.isTablet ? 16 : 18,
          },
        ]}
        showsVerticalScrollIndicator={
          false
        }
      >
        <View style={styles.topBar}>
          <View
            style={
              styles.topSpacer
            }
          />

          <Text style={styles.title}>
            Lite 智慧挂件
          </Text>

          <TouchableOpacity
            style={styles.iconButton}
            activeOpacity={0.72}
            onPress={() =>
              showHardwareNotice(
                '设备设置',
              )
            }
          >
            <Ionicons
              name="settings-outline"
              size={27}
              color="#263238"
            />
          </TouchableOpacity>
        </View>


        {/* Lite 挂件示意 */}
        <View
          style={
            styles.deviceHero
          }
        >
          <View
            style={
              styles.lanyardLeft
            }
          />

          <View
            style={
              styles.lanyardRight
            }
          />

          <View
            style={
              styles.pendantOuter
            }
          >
            <View
              style={
                styles.pendantInner
              }
            >
              <MaterialCommunityIcons
                name="flower-outline"
                size={72}
                color="#FFFFFF"
              />
            </View>
          </View>
        </View>


        <View
          style={
            styles.connectionBlock
          }
        >
          <View
            style={
              styles.statusRow
            }
          >
            <View
              style={
                styles.offlineDot
              }
            />

            <Text
              style={
                styles.connectionTitle
              }
            >
              尚未连接
            </Text>
          </View>

          <Text
            style={
              styles.connectionDesc
            }
          >
            连接 Lite 智慧挂件后，
            可在这里查看真实设备状态
          </Text>
        </View>


        {/* 状态 */}
        <View
          style={styles.statusCard}
        >
          <View
            style={
              styles.metricItem
            }
          >
            <View
              style={
                styles.metricIcon
              }
            >
              <Ionicons
                name="battery-half-outline"
                size={24}
                color="#18B7AA"
              />
            </View>

            <Text
              style={
                styles.metricLabel
              }
            >
              电量
            </Text>

            <Text
              style={
                styles.metricValue
              }
            >
              --
            </Text>
          </View>

          <View
            style={
              styles.metricDivider
            }
          />

          <View
            style={
              styles.metricItem
            }
          >
            <View
              style={
                styles.metricIcon
              }
            >
              <Ionicons
                name="bluetooth-outline"
                size={24}
                color="#18B7AA"
              />
            </View>

            <Text
              style={
                styles.metricLabel
              }
            >
              配对状态
            </Text>

            <Text
              style={
                styles.metricValueSmall
              }
            >
              未配对
            </Text>
          </View>
        </View>


        {notice ? (
          <View
            style={
              styles.noticeCard
            }
          >
            <Ionicons
              name="information-circle-outline"
              size={22}
              color="#168D84"
            />

            <Text
              style={
                styles.noticeText
              }
            >
              {notice}
            </Text>

            <TouchableOpacity
              style={
                styles.noticeClose
              }
              onPress={() =>
                setNotice(null)
              }
              activeOpacity={0.7}
            >
              <Ionicons
                name="close"
                size={20}
                color="#607D8B"
              />
            </TouchableOpacity>
          </View>
        ) : null}


        {/* 功能设置 */}
        <View style={styles.card}>
          <View
            style={
              styles.settingRow
            }
          >
            <View
              style={
                styles.settingIcon
              }
            >
              <Ionicons
                name="sync-outline"
                size={24}
                color="#18B7AA"
              />
            </View>

            <View
              style={
                styles.settingCopy
              }
            >
              <Text
                style={
                  styles.settingTitle
                }
              >
                同步今日花
              </Text>

              <Text
                style={
                  styles.settingDesc
                }
              >
                连接后可将今日作品同步到挂件
              </Text>
            </View>

            <Switch
              value={false}
              disabled
              trackColor={{
                false: '#DDE5E7',
                true: '#8EDBD5',
              }}
              thumbColor="#FFFFFF"
            />
          </View>


          <View
            style={
              styles.rowDivider
            }
          />


          <View
            style={
              styles.settingRow
            }
          >
            <View
              style={
                styles.settingIcon
              }
            >
              <Ionicons
                name="shield-checkmark-outline"
                size={24}
                color="#18B7AA"
              />
            </View>

            <View
              style={
                styles.settingCopy
              }
            >
              <Text
                style={
                  styles.settingTitle
                }
              >
                隐私模式
              </Text>

              <Text
                style={
                  styles.settingDesc
                }
              >
                连接设备后可配置挂件展示范围
              </Text>
            </View>

            <Switch
              value={false}
              disabled
              trackColor={{
                false: '#DDE5E7',
                true: '#8EDBD5',
              }}
              thumbColor="#FFFFFF"
            />
          </View>


          <View
            style={
              styles.rowDivider
            }
          />


          <TouchableOpacity
            style={
              styles.settingRow
            }
            activeOpacity={0.76}
            onPress={() =>
              showHardwareNotice(
                '配对模式',
              )
            }
          >
            <View
              style={
                styles.settingIcon
              }
            >
              <Ionicons
                name="radio-outline"
                size={24}
                color="#18B7AA"
              />
            </View>

            <View
              style={
                styles.settingCopy
              }
            >
              <Text
                style={
                  styles.settingTitle
                }
              >
                配对模式
              </Text>

              <Text
                style={
                  styles.settingDesc
                }
              >
                当前尚未连接 Lite 设备
              </Text>
            </View>

            <View
              style={
                styles.lockedPill
              }
            >
              <Text
                style={
                  styles.lockedText
                }
              >
                未连接
              </Text>
            </View>
          </TouchableOpacity>
        </View>


        {/* 快捷功能 */}
        <View
          style={
            styles.quickRow
          }
        >
          <TouchableOpacity
            style={
              styles.quickCard
            }
            activeOpacity={0.76}
            onPress={() =>
              setNotice(
                'Lite 智慧挂件用于承载作品展示与后续设备扩展。真实连接能力将在硬件接入阶段完成。',
              )
            }
          >
            <Ionicons
              name="information-circle-outline"
              size={28}
              color="#18B7AA"
            />

            <Text
              style={
                styles.quickTitle
              }
            >
              设备说明
            </Text>
          </TouchableOpacity>


          <TouchableOpacity
            style={
              styles.quickCard
            }
            activeOpacity={0.76}
            onPress={() =>
              showHardwareNotice(
                '查找设备',
              )
            }
          >
            <Ionicons
              name="location-outline"
              size={28}
              color="#18B7AA"
            />

            <Text
              style={
                styles.quickTitle
              }
            >
              查找设备
            </Text>
          </TouchableOpacity>


          <TouchableOpacity
            style={
              styles.quickCard
            }
            activeOpacity={0.76}
            onPress={() =>
              showHardwareNotice(
                '固件升级',
              )
            }
          >
            <Ionicons
              name="download-outline"
              size={28}
              color="#18B7AA"
            />

            <Text
              style={
                styles.quickTitle
              }
            >
              固件升级
            </Text>
          </TouchableOpacity>
        </View>


        <TouchableOpacity
          style={
            styles.connectButton
          }
          activeOpacity={0.84}
          onPress={() =>
            showHardwareNotice(
              'Lite 蓝牙连接',
            )
          }
        >
          <Ionicons
            name="bluetooth-outline"
            size={22}
            color="#FFFFFF"
          />

          <Text
            style={
              styles.connectButtonText
            }
          >
            连接设备
          </Text>
        </TouchableOpacity>


        <Text
          style={
            styles.footerHint
          }
        >
          当前阶段仅完成设备页面与导航结构，
          不生成任何虚拟硬件数据
        </Text>
      </ScrollView>


      <BottomTabBar
        activeTab="device"
        onHome={onHome}
        onGarden={onGarden}
        onCreate={onCreate}
        onDevice={() => undefined}
        onProfile={onProfile}
      />
    </ScreenContainer>
  );
}


const styles =
  StyleSheet.create({
    safe: {
      flex: 1,
      backgroundColor:
        '#FAFBFB',
    },

    scroll: {
      flex: 1,
    },

    content: {
      paddingHorizontal: 30,
      paddingTop: 24,
      paddingBottom: 44,
      alignItems: 'center',
    },

    topBar: {
      width: '100%',
      minHeight: 54,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent:
        'space-between',
      marginBottom: 12,
    },

    topSpacer: {
      width: 44,
    },

    title: {
      color: '#263238',
      fontSize: 24,
      fontWeight: '800',
    },

    iconButton: {
      width: 44,
      height: 44,
      alignItems: 'center',
      justifyContent:
        'center',
    },

    deviceHero: {
      width: 230,
      height: 240,
      marginTop: 8,
      position: 'relative',
      alignItems: 'center',
      justifyContent:
        'flex-end',
    },

    lanyardLeft: {
      position: 'absolute',
      top: 4,
      left: 86,
      width: 4,
      height: 104,
      borderRadius: 2,
      backgroundColor:
        '#263238',
      transform: [
        {
          rotate: '-12deg',
        },
      ],
    },

    lanyardRight: {
      position: 'absolute',
      top: 4,
      right: 86,
      width: 4,
      height: 104,
      borderRadius: 2,
      backgroundColor:
        '#263238',
      transform: [
        {
          rotate: '12deg',
        },
      ],
    },

    pendantOuter: {
      width: 150,
      height: 150,
      borderRadius: 75,
      padding: 8,
      backgroundColor:
        '#263238',
      alignItems: 'center',
      justifyContent:
        'center',
      shadowColor: '#78909C',
      shadowOffset: {
        width: 0,
        height: 12,
      },
      shadowOpacity: 0.18,
      shadowRadius: 22,
      elevation: 5,
    },

    pendantInner: {
      width: 126,
      height: 126,
      borderRadius: 63,
      backgroundColor:
        '#55656C',
      borderWidth: 2,
      borderColor: '#A9B5BA',
      alignItems: 'center',
      justifyContent:
        'center',
    },

    connectionBlock: {
      alignItems: 'center',
      marginTop: 10,
      marginBottom: 22,
    },

    statusRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
    },

    offlineDot: {
      width: 10,
      height: 10,
      borderRadius: 5,
      backgroundColor:
        '#B0BEC5',
    },

    connectionTitle: {
      color: '#263238',
      fontSize: 20,
      fontWeight: '800',
    },

    connectionDesc: {
      marginTop: 8,
      color: '#90A4AE',
      fontSize: 14,
      lineHeight: 21,
      textAlign: 'center',
    },

    statusCard: {
      width: '100%',
      minHeight: 108,
      borderRadius: 22,
      backgroundColor:
        '#FFFFFF',
      flexDirection: 'row',
      alignItems: 'center',
      marginBottom: 18,
      shadowColor: '#78909C',
      shadowOffset: {
        width: 0,
        height: 7,
      },
      shadowOpacity: 0.08,
      shadowRadius: 18,
      elevation: 3,
    },

    metricItem: {
      flex: 1,
      alignItems: 'center',
      justifyContent:
        'center',
    },

    metricIcon: {
      marginBottom: 4,
    },

    metricDivider: {
      width: 1,
      height: 60,
      backgroundColor:
        '#EEF2F3',
    },

    metricLabel: {
      color: '#78909C',
      fontSize: 13,
    },

    metricValue: {
      marginTop: 3,
      color: '#263238',
      fontSize: 20,
      fontWeight: '800',
    },

    metricValueSmall: {
      marginTop: 3,
      color: '#263238',
      fontSize: 15,
      fontWeight: '800',
    },

    noticeCard: {
      width: '100%',
      borderRadius: 16,
      backgroundColor:
        '#EAF9F7',
      borderWidth: 1,
      borderColor: '#D4EFEC',
      paddingHorizontal: 14,
      paddingVertical: 12,
      marginBottom: 18,
      flexDirection: 'row',
      alignItems:
        'flex-start',
      gap: 9,
    },

    noticeText: {
      flex: 1,
      color: '#45656A',
      fontSize: 14,
      lineHeight: 21,
    },

    noticeClose: {
      width: 30,
      height: 30,
      alignItems: 'center',
      justifyContent:
        'center',
    },

    card: {
      width: '100%',
      borderRadius: 22,
      backgroundColor:
        '#FFFFFF',
      paddingHorizontal: 18,
      marginBottom: 18,
      overflow: 'hidden',
      shadowColor: '#78909C',
      shadowOffset: {
        width: 0,
        height: 7,
      },
      shadowOpacity: 0.07,
      shadowRadius: 18,
      elevation: 2,
    },

    settingRow: {
      minHeight: 82,
      flexDirection: 'row',
      alignItems: 'center',
    },

    settingIcon: {
      width: 44,
      height: 44,
      borderRadius: 22,
      backgroundColor:
        '#EAF8F6',
      alignItems: 'center',
      justifyContent:
        'center',
      marginRight: 13,
    },

    settingCopy: {
      flex: 1,
      paddingRight: 10,
    },

    settingTitle: {
      color: '#263238',
      fontSize: 16,
      fontWeight: '800',
    },

    settingDesc: {
      marginTop: 4,
      color: '#90A4AE',
      fontSize: 12,
      lineHeight: 18,
    },

    rowDivider: {
      height: 1,
      marginLeft: 57,
      backgroundColor:
        '#EEF2F3',
    },

    lockedPill: {
      minHeight: 30,
      borderRadius: 15,
      paddingHorizontal: 10,
      backgroundColor:
        '#F1F4F5',
      alignItems: 'center',
      justifyContent:
        'center',
    },

    lockedText: {
      color: '#90A4AE',
      fontSize: 12,
      fontWeight: '700',
    },

    quickRow: {
      width: '100%',
      flexDirection: 'row',
      gap: 10,
      marginBottom: 20,
    },

    quickCard: {
      flex: 1,
      minHeight: 92,
      borderRadius: 18,
      backgroundColor:
        '#FFFFFF',
      alignItems: 'center',
      justifyContent:
        'center',
      gap: 8,
      shadowColor: '#78909C',
      shadowOffset: {
        width: 0,
        height: 5,
      },
      shadowOpacity: 0.06,
      shadowRadius: 14,
      elevation: 2,
    },

    quickTitle: {
      color: '#607D8B',
      fontSize: 13,
      fontWeight: '700',
    },

    connectButton: {
      width: '100%',
      maxWidth: 680,
      minHeight: 58,
      borderRadius: 29,
      backgroundColor:
        '#18B7AA',
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent:
        'center',
      gap: 8,
      shadowColor: '#18B7AA',
      shadowOffset: {
        width: 0,
        height: 7,
      },
      shadowOpacity: 0.2,
      shadowRadius: 14,
      elevation: 3,
    },

    connectButtonText: {
      color: '#FFFFFF',
      fontSize: 17,
      fontWeight: '800',
    },

    footerHint: {
      marginTop: 14,
      color: '#A1AFB4',
      fontSize: 12,
      textAlign: 'center',
      lineHeight: 18,
    },
  });
