import { Ionicons } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import {
  useCallback,
  useEffect,
  useState,
} from 'react';

import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';

import { ScreenContainer } from '../components/layout/ScreenContainer';
import { useResponsiveLayout } from '../styles/responsive';

import {
  clearAllDrawingDrafts,
  getDrawingDraftCount,
} from '../storage/drawingDraftStore';

import {
  clearAllSavedArtworks,
  getSavedArtworkCount,
} from '../storage/savedArtworkStore';


type DataManagementScreenProps = {
  onBack: () => void;
};


export function DataManagementScreen({
  onBack,
}: DataManagementScreenProps) {
  const layout = useResponsiveLayout();

  const [
    artworkCount,
    setArtworkCount,
  ] = useState(0);

  const [
    draftCount,
    setDraftCount,
  ] = useState(0);

  const [
    isLoading,
    setIsLoading,
  ] = useState(true);

  const [
    isClearing,
    setIsClearing,
  ] = useState(false);

  const [
    showClearConfirm,
    setShowClearConfirm,
  ] = useState(false);

  const [
    notice,
    setNotice,
  ] = useState('');


  const [
    showClearAllConfirm,
    setShowClearAllConfirm,
  ] = useState(false);


  const [
    clearAllConfirmText,
    setClearAllConfirmText,
  ] = useState('');


  const [
    isClearingAll,
    setIsClearingAll,
  ] = useState(false);


  const loadStats =
    useCallback(
      async () => {
        setIsLoading(true);

        try {
          const [
            nextArtworkCount,
            nextDraftCount,
          ] = await Promise.all([
            getSavedArtworkCount(),
            getDrawingDraftCount(),
          ]);

          setArtworkCount(
            nextArtworkCount
          );

          setDraftCount(
            nextDraftCount
          );
        } catch {
          setNotice(
            '暂时无法读取本地数据，请稍后再试。'
          );
        } finally {
          setIsLoading(false);
        }
      },
      [],
    );


  useEffect(() => {
    void loadStats();
  }, [loadStats]);


  const handleClearDrafts =
    async () => {
      if (
        isClearing ||
        draftCount <= 0
      ) {
        return;
      }

      setIsClearing(true);
      setNotice('');

      try {
        const removed =
          await clearAllDrawingDrafts();

        const nextDraftCount =
          await getDrawingDraftCount();

        setDraftCount(
          nextDraftCount
        );

        setShowClearConfirm(
          false
        );

        setNotice(
          removed > 0
            ? `已清空 ${removed} 个草稿。`
            : '当前没有需要清理的草稿。'
        );
      } catch {
        await loadStats();

        setNotice(
          '部分草稿可能未能清理，请重新确认草稿数量。'
        );
      } finally {
        setIsClearing(false);
      }
    };


  const handleClearAllCreationData =
    async () => {

      if (
        isClearingAll ||
        clearAllConfirmText.trim() !==
          '清空'
      ) {
        return;
      }


      setIsClearingAll(true);
      setNotice('');


      let artworkFailed =
        false;

      let draftFailed =
        false;

      let removedArtworks =
        0;

      let removedDrafts =
        0;


      /*
       * 两类数据分别清理。
       *
       * 即使其中一类失败，
       * 仍会检查真实剩余数量，
       * 不显示虚假的成功结果。
       */
      try {
        removedArtworks =
          await clearAllSavedArtworks();
      } catch {
        artworkFailed =
          true;
      }


      try {
        removedDrafts =
          await clearAllDrawingDrafts();
      } catch {
        draftFailed =
          true;
      }


      try {

        const [
          nextArtworkCount,
          nextDraftCount,
        ] = await Promise.all([
          getSavedArtworkCount(),
          getDrawingDraftCount(),
        ]);


        setArtworkCount(
          nextArtworkCount
        );


        setDraftCount(
          nextDraftCount
        );


        const fullyCleared =
          !artworkFailed &&
          !draftFailed &&
          nextArtworkCount === 0 &&
          nextDraftCount === 0;


        if (fullyCleared) {

          setShowClearAllConfirm(
            false
          );


          setClearAllConfirmText(
            ''
          );


          setNotice(
            `已清空全部创作数据：${removedArtworks} 件正式作品，${removedDrafts} 个草稿。个人资料、创作默认设置和登录状态已保留。`
          );

        } else {

          setNotice(
            `清理未完全完成。当前仍有 ${nextArtworkCount} 件正式作品、${nextDraftCount} 个草稿，请再次确认后重试。`
          );
        }

      } catch {

        setNotice(
          '清理操作已经执行，但暂时无法重新读取本地数据数量。请离开此页后重新进入确认。'
        );
      }


      setIsClearingAll(
        false
      );
    };


  return (
    <ScreenContainer
      horizontalPadding={false}
      backgroundColor="#FAFBFB"
    >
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
        <View
          style={styles.topBar}
        >
          <TouchableOpacity
            style={
              styles.iconButton
            }
            onPress={onBack}
            activeOpacity={0.75}
          >
            <Ionicons
              name="chevron-back"
              size={30}
              color="#263238"
            />
          </TouchableOpacity>

          <Text
            style={styles.title}
          >
            数据管理
          </Text>

          <View
            style={styles.topSpacer}
          />
        </View>


        <View
          style={styles.header}
        >
          <View
            style={
              styles.headerIcon
            }
          >
            <Ionicons
              name="folder-open-outline"
              size={28}
              color="#18B7AA"
            />
          </View>

          <View
            style={styles.headerCopy}
          >
            <Text
              style={
                styles.headerTitle
              }
            >
              本地数据
            </Text>

            <Text
              style={
                styles.headerDesc
              }
            >
              当前作品、草稿和创作记录均保存在本机
            </Text>
          </View>
        </View>


        <View
          style={styles.statsCard}
        >
          {isLoading ? (
            <View
              style={
                styles.loadingBox
              }
            >
              <ActivityIndicator
                size="small"
                color="#18B7AA"
              />

              <Text
                style={
                  styles.loadingText
                }
              >
                正在读取本地数据
              </Text>
            </View>
          ) : (
            <View
              style={styles.statsRow}
            >
              <View
                style={
                  styles.statItem
                }
              >
                <View
                  style={
                    styles.statIcon
                  }
                >
                  <Ionicons
                    name="flower-outline"
                    size={24}
                    color="#18B7AA"
                  />
                </View>

                <Text
                  style={
                    styles.statNumber
                  }
                >
                  {artworkCount}
                </Text>

                <Text
                  style={
                    styles.statLabel
                  }
                >
                  正式作品
                </Text>
              </View>


              <View
                style={
                  styles.statDivider
                }
              />


              <View
                style={
                  styles.statItem
                }
              >
                <View
                  style={
                    styles.statIcon
                  }
                >
                  <Ionicons
                    name="create-outline"
                    size={24}
                    color="#18B7AA"
                  />
                </View>

                <Text
                  style={
                    styles.statNumber
                  }
                >
                  {draftCount}
                </Text>

                <Text
                  style={
                    styles.statLabel
                  }
                >
                  创作草稿
                </Text>
              </View>
            </View>
          )}
        </View>


        <View
          style={styles.section}
        >
          <View
            style={
              styles.sectionHeader
            }
          >
            <Ionicons
              name="create-outline"
              size={20}
              color="#18B7AA"
            />

            <Text
              style={
                styles.sectionTitle
              }
            >
              草稿管理
            </Text>
          </View>


          <View
            style={
              styles.manageCard
            }
          >
            <View
              style={
                styles.manageRow
              }
            >
              <View
                style={
                  styles.manageCopy
                }
              >
                <Text
                  style={
                    styles.manageTitle
                  }
                >
                  清空全部草稿
                </Text>

                <Text
                  style={
                    styles.manageDesc
                  }
                >
                  删除尚未完成的绘画草稿，不影响已经保存的正式作品
                </Text>
              </View>


              <TouchableOpacity
                style={[
                  styles.clearButton,

                  (
                    draftCount <= 0 ||
                    isLoading
                  ) &&
                    styles.clearButtonDisabled,
                ]}
                disabled={
                  draftCount <= 0 ||
                  isLoading
                }
                activeOpacity={0.8}
                onPress={() => {
                  setNotice('');

                  setShowClearConfirm(
                    true
                  );
                }}
              >
                <Text
                  style={[
                    styles.clearButtonText,

                    (
                      draftCount <= 0 ||
                      isLoading
                    ) &&
                      styles.clearButtonTextDisabled,
                  ]}
                >
                  清空
                </Text>
              </TouchableOpacity>
            </View>


            {showClearConfirm ? (
              <View
                style={
                  styles.confirmBox
                }
              >
                <View
                  style={
                    styles.warningRow
                  }
                >
                  <Ionicons
                    name="warning-outline"
                    size={20}
                    color="#C98416"
                  />

                  <Text
                    style={
                      styles.warningText
                    }
                  >
                    确定清空全部草稿吗？此操作无法撤销，但不会删除正式作品、收藏或个人资料。
                  </Text>
                </View>


                <View
                  style={
                    styles.confirmActions
                  }
                >
                  <TouchableOpacity
                    style={
                      styles.confirmButton
                    }
                    disabled={
                      isClearing
                    }
                    activeOpacity={0.8}
                    onPress={() => {
                      void handleClearDrafts();
                    }}
                  >
                    {isClearing ? (
                      <ActivityIndicator
                        size="small"
                        color="#FFFFFF"
                      />
                    ) : (
                      <Text
                        style={
                          styles.confirmButtonText
                        }
                      >
                        确认清空
                      </Text>
                    )}
                  </TouchableOpacity>


                  <TouchableOpacity
                    style={
                      styles.cancelButton
                    }
                    disabled={
                      isClearing
                    }
                    activeOpacity={0.8}
                    onPress={() =>
                      setShowClearConfirm(
                        false
                      )
                    }
                  >
                    <Text
                      style={
                        styles.cancelButtonText
                      }
                    >
                      取消
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            ) : null}
          </View>
        </View>


        <View
          style={
            styles.section
          }
        >
          <View
            style={
              styles.sectionHeader
            }
          >
            <Ionicons
              name="warning-outline"
              size={20}
              color="#C65C5C"
            />

            <Text
              style={[
                styles.sectionTitle,

                styles.dangerSectionTitle,
              ]}
            >
              完整创作数据
            </Text>
          </View>


          <View
            style={
              styles.dangerCard
            }
          >
            <View
              style={
                styles.manageRow
              }
            >
              <View
                style={
                  styles.manageCopy
                }
              >
                <Text
                  style={
                    styles.dangerTitle
                  }
                >
                  清空全部创作数据
                </Text>

                <Text
                  style={
                    styles.manageDesc
                  }
                >
                  删除全部正式作品和全部草稿。个人资料、创作默认设置和登录状态会保留。
                </Text>
              </View>


              <TouchableOpacity
                style={[
                  styles.clearButton,

                  (
                    isLoading ||
                    isClearingAll ||
                    (
                      artworkCount <= 0 &&
                      draftCount <= 0
                    )
                  ) &&
                    styles.clearButtonDisabled,
                ]}
                disabled={
                  isLoading ||
                  isClearingAll ||
                  (
                    artworkCount <= 0 &&
                    draftCount <= 0
                  )
                }
                activeOpacity={0.8}
                onPress={() => {

                  setNotice('');


                  setClearAllConfirmText(
                    ''
                  );


                  setShowClearAllConfirm(
                    true
                  );
                }}
              >
                <Text
                  style={[
                    styles.clearButtonText,

                    (
                      isLoading ||
                      isClearingAll ||
                      (
                        artworkCount <= 0 &&
                        draftCount <= 0
                      )
                    ) &&
                      styles.clearButtonTextDisabled,
                  ]}
                >
                  清空
                </Text>
              </TouchableOpacity>
            </View>


            {
              showClearAllConfirm
                ? (
                  <View
                    style={
                      styles.dangerConfirmBox
                    }
                  >
                    <View
                      style={
                        styles.dangerWarningBox
                      }
                    >
                      <Ionicons
                        name="alert-circle-outline"
                        size={22}
                        color="#C65C5C"
                      />

                      <Text
                        style={
                          styles.dangerWarningText
                        }
                      >
                        这是不可撤销操作。将永久删除本机中的全部正式作品、图片、绘画数据、分析记录、收藏状态和全部草稿。
                      </Text>
                    </View>


                    <Text
                      style={
                        styles.confirmInputLabel
                      }
                    >
                      请输入“清空”以继续
                    </Text>


                    <TextInput
                      value={
                        clearAllConfirmText
                      }
                      onChangeText={
                        setClearAllConfirmText
                      }
                      editable={
                        !isClearingAll
                      }
                      autoCorrect={false}
                      autoCapitalize="none"
                      placeholder="清空"
                      placeholderTextColor="#B0BEC5"
                      style={
                        styles.confirmInput
                      }
                    />


                    <View
                      style={
                        styles.confirmActions
                      }
                    >
                      <TouchableOpacity
                        style={[
                          styles.confirmDangerButton,

                          (
                            isClearingAll ||
                            clearAllConfirmText
                              .trim() !==
                              '清空'
                          ) &&
                            styles.confirmDangerButtonDisabled,
                        ]}
                        disabled={
                          isClearingAll ||
                          clearAllConfirmText
                            .trim() !==
                            '清空'
                        }
                        activeOpacity={
                          0.8
                        }
                        onPress={() => {
                          void handleClearAllCreationData();
                        }}
                      >
                        <Text
                          style={
                            styles.confirmButtonText
                          }
                        >
                          {
                            isClearingAll
                              ? '正在清理…'
                              : '永久清空'
                          }
                        </Text>
                      </TouchableOpacity>


                      <TouchableOpacity
                        style={
                          styles.cancelButton
                        }
                        disabled={
                          isClearingAll
                        }
                        activeOpacity={
                          0.8
                        }
                        onPress={() => {

                          setShowClearAllConfirm(
                            false
                          );


                          setClearAllConfirmText(
                            ''
                          );
                        }}
                      >
                        <Text
                          style={
                            styles.cancelButtonText
                          }
                        >
                          取消
                        </Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                )
                : null
            }
          </View>
        </View>


        {notice ? (
          <View
            style={styles.notice}
          >
            <Ionicons
              name="information-circle-outline"
              size={19}
              color="#607D8B"
            />

            <Text
              style={
                styles.noticeText
              }
            >
              {notice}
            </Text>
          </View>
        ) : null}


        <View
          style={styles.infoCard}
        >
          <Ionicons
            name="shield-checkmark-outline"
            size={21}
            color="#18B7AA"
          />

          <Text
            style={
              styles.infoText
            }
          >
            数据管理不会自动上传任何内容。单件正式作品可在作品详情中删除；完整清理需要展开警告并输入“清空”后才能执行。个人资料、创作默认设置和登录状态不会被这项操作删除。
          </Text>
        </View>
      </ScrollView>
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

    content: {
      width: '100%',
      maxWidth: 820,
      alignSelf: 'center',
      paddingHorizontal: 28,
      paddingTop: 22,
      paddingBottom: 48,
    },

    topBar: {
      height: 58,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent:
        'space-between',
      marginBottom: 20,
    },

    iconButton: {
      width: 48,
      height: 48,
      alignItems: 'center',
      justifyContent:
        'center',
    },

    topSpacer: {
      width: 48,
    },

    title: {
      color: '#263238',
      fontSize: 24,
      fontWeight: '800',
    },

    header: {
      flexDirection: 'row',
      alignItems: 'center',
      marginBottom: 22,
    },

    headerIcon: {
      width: 58,
      height: 58,
      borderRadius: 29,
      backgroundColor:
        '#EAF9F7',
      alignItems: 'center',
      justifyContent:
        'center',
      marginRight: 15,
    },

    headerCopy: {
      flex: 1,
    },

    headerTitle: {
      color: '#263238',
      fontSize: 23,
      fontWeight: '800',
    },

    headerDesc: {
      marginTop: 4,
      color: '#78909C',
      fontSize: 13,
      lineHeight: 20,
    },

    statsCard: {
      minHeight: 150,
      borderRadius: 22,
      borderWidth: 1,
      borderColor:
        '#EEF2F3',
      backgroundColor:
        '#FFFFFF',
      marginBottom: 28,
      justifyContent:
        'center',
    },

    loadingBox: {
      alignItems: 'center',
      justifyContent:
        'center',
      gap: 10,
    },

    loadingText: {
      color: '#78909C',
      fontSize: 13,
    },

    statsRow: {
      minHeight: 150,
      flexDirection: 'row',
      alignItems: 'center',
    },

    statItem: {
      flex: 1,
      alignItems: 'center',
      justifyContent:
        'center',
    },

    statIcon: {
      width: 42,
      height: 42,
      borderRadius: 21,
      backgroundColor:
        '#EAF9F7',
      alignItems: 'center',
      justifyContent:
        'center',
      marginBottom: 8,
    },

    statNumber: {
      color: '#263238',
      fontSize: 28,
      fontWeight: '900',
    },

    statLabel: {
      marginTop: 3,
      color: '#78909C',
      fontSize: 12,
    },

    statDivider: {
      width: 1,
      height: 72,
      backgroundColor:
        '#EEF2F3',
    },

    section: {
      marginBottom: 24,
    },

    sectionHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      marginBottom: 12,
    },

    sectionTitle: {
      color: '#263238',
      fontSize: 18,
      fontWeight: '800',
    },

    manageCard: {
      borderRadius: 20,
      borderWidth: 1,
      borderColor:
        '#EEF2F3',
      backgroundColor:
        '#FFFFFF',
      paddingHorizontal: 18,
      paddingVertical: 18,
    },

    manageRow: {
      flexDirection: 'row',
      alignItems: 'center',
    },

    manageCopy: {
      flex: 1,
      paddingRight: 14,
    },

    manageTitle: {
      color: '#263238',
      fontSize: 15,
      fontWeight: '800',
    },

    manageDesc: {
      marginTop: 4,
      color: '#78909C',
      fontSize: 12,
      lineHeight: 18,
    },

    clearButton: {
      minWidth: 70,
      height: 40,
      borderRadius: 20,
      borderWidth: 1,
      borderColor:
        '#D67A7A',
      alignItems: 'center',
      justifyContent:
        'center',
      paddingHorizontal: 15,
    },

    clearButtonDisabled: {
      borderColor:
        '#DDE3E5',
      backgroundColor:
        '#F6F8F9',
    },

    clearButtonText: {
      color: '#C65C5C',
      fontSize: 13,
      fontWeight: '800',
    },

    clearButtonTextDisabled: {
      color: '#B0BEC5',
    },

    confirmBox: {
      marginTop: 18,
      borderTopWidth: 1,
      borderTopColor:
        '#EEF2F3',
      paddingTop: 16,
    },

    warningRow: {
      borderRadius: 14,
      backgroundColor:
        '#FFF8EB',
      paddingHorizontal: 13,
      paddingVertical: 12,
      flexDirection: 'row',
      alignItems:
        'flex-start',
      gap: 8,
    },

    warningText: {
      flex: 1,
      color: '#6E6250',
      fontSize: 12,
      lineHeight: 19,
    },

    confirmActions: {
      marginTop: 12,
      flexDirection: 'row',
      gap: 10,
    },

    confirmButton: {
      flex: 1,
      minHeight: 44,
      borderRadius: 22,
      backgroundColor:
        '#C65C5C',
      alignItems: 'center',
      justifyContent:
        'center',
    },

    confirmButtonText: {
      color: '#FFFFFF',
      fontSize: 13,
      fontWeight: '800',
    },

    cancelButton: {
      flex: 1,
      minHeight: 44,
      borderRadius: 22,
      borderWidth: 1,
      borderColor:
        '#DCE5E7',
      backgroundColor:
        '#FFFFFF',
      alignItems: 'center',
      justifyContent:
        'center',
    },

    cancelButtonText: {
      color: '#607D8B',
      fontSize: 13,
      fontWeight: '700',
    },

    dangerSectionTitle: {
      color: '#A65353',
    },


    dangerCard: {
      borderRadius: 20,

      borderWidth: 1,

      borderColor:
        '#F0D6D6',

      backgroundColor:
        '#FFFBFB',

      paddingHorizontal: 18,

      paddingVertical: 18,
    },


    dangerTitle: {
      color: '#A65353',

      fontSize: 15,

      fontWeight: '800',
    },


    dangerConfirmBox: {
      marginTop: 18,

      borderTopWidth: 1,

      borderTopColor:
        '#F0D6D6',

      paddingTop: 16,
    },


    dangerWarningBox: {
      borderRadius: 14,

      backgroundColor:
        '#FFF0F0',

      paddingHorizontal: 13,

      paddingVertical: 12,

      flexDirection: 'row',

      alignItems:
        'flex-start',

      gap: 9,
    },


    dangerWarningText: {
      flex: 1,

      color: '#8D5050',

      fontSize: 12,

      lineHeight: 19,
    },


    confirmInputLabel: {
      marginTop: 15,

      color: '#607D8B',

      fontSize: 12,

      fontWeight: '700',
    },


    confirmInput: {
      marginTop: 8,

      minHeight: 46,

      borderRadius: 14,

      borderWidth: 1,

      borderColor:
        '#E4BFC0',

      backgroundColor:
        '#FFFFFF',

      paddingHorizontal: 14,

      color: '#263238',

      fontSize: 15,
    },


    confirmDangerButton: {
      flex: 1,

      minHeight: 44,

      borderRadius: 22,

      backgroundColor:
        '#C65C5C',

      alignItems:
        'center',

      justifyContent:
        'center',
    },


    confirmDangerButtonDisabled: {
      backgroundColor:
        '#D9B4B4',

      opacity: 0.72,
    },


    notice: {
      borderRadius: 15,
      backgroundColor:
        '#F2F6F7',
      paddingHorizontal: 14,
      paddingVertical: 12,
      flexDirection: 'row',
      alignItems:
        'flex-start',
      gap: 8,
      marginBottom: 18,
    },

    noticeText: {
      flex: 1,
      color: '#607D8B',
      fontSize: 12,
      lineHeight: 19,
    },

    infoCard: {
      borderRadius: 18,
      backgroundColor:
        '#EAF9F7',
      paddingHorizontal: 16,
      paddingVertical: 15,
      flexDirection: 'row',
      alignItems:
        'flex-start',
      gap: 9,
    },

    infoText: {
      flex: 1,
      color: '#58706F',
      fontSize: 12,
      lineHeight: 20,
    },
  });
