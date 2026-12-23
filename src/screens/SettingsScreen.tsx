import {
  Ionicons,
  MaterialCommunityIcons,
} from '@expo/vector-icons';

import { StatusBar } from 'expo-status-bar';

import { useState } from 'react';

import {
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';

import { ScreenContainer } from '../components/layout/ScreenContainer';
import { useResponsiveLayout } from '../styles/responsive';
import type {
  ProfilePreferenceKey,
  UserProfile,
} from '../types/userProfile';


type SettingsScreenProps = {
  profile: UserProfile;

  onBack: () => void;

  onSave: (
    profile: UserProfile
  ) => void;

  onSignOut: () => void;

  onOpenDataManagement: () => void;
};


const preferenceOptions = [
  {
    key: 'calm' as const,
    label: '宁静',
    desc: '偏爱舒缓、平静的创作体验',
    icon: 'leaf-outline' as const,
    color: '#18B7AA',
    bg: '#EAF8F6',
  },

  {
    key: 'focus' as const,
    label: '专注',
    desc: '享受沉浸、专注的绘画过程',
    icon:
      'radio-button-on-outline' as const,
    color: '#0FAAA3',
    bg: '#EEF9F8',
  },

  {
    key: 'release' as const,
    label: '释放',
    desc: '通过创作表达和释放情绪',
    icon: 'sunny-outline' as const,
    color: '#F28C28',
    bg: '#FFF4E8',
  },

  {
    key: 'bloom' as const,
    label: '绽放',
    desc: '记录成长、变化与积极感受',
    icon:
      'flower-tulip-outline' as const,
    color: '#1CAEA3',
    bg: '#EAF8F6',
  },
];

const difficultyOptions = [
  {
    value: 'all' as const,
    label: '全部',
  },

  {
    value: 'easy' as const,
    label: '简单',
  },

  {
    value: 'medium' as const,
    label: '中等',
  },

  {
    value: 'hard' as const,
    label: '困难',
  },
];


const draftColorOptions = [
  '#263238',
  '#18B7AA',
  '#36A3FF',
  '#7C6CE7',
  '#F28C28',
  '#EF476F',
];



export function SettingsScreen({
  profile,
  onBack,
  onSave,
  onSignOut,
  onOpenDataManagement,
}: SettingsScreenProps) {
  const layout = useResponsiveLayout();

  const [displayName, setDisplayName] =
    useState(profile.displayName);

  const [bio, setBio] =
    useState(profile.bio);

  const [
    preferences,
    setPreferences,
  ] = useState<
    ProfilePreferenceKey[]
  >([...profile.preferences]);

  const [
    defaultPatternDifficulty,
    setDefaultPatternDifficulty,
  ] = useState(
    profile.defaultPatternDifficulty
  );


  const [
    defaultDraftColor,
    setDefaultDraftColor,
  ] = useState(
    profile.defaultDraftColor
  );


  const [
    defaultArtworkPrivacy,
    setDefaultArtworkPrivacy,
  ] = useState(
    profile.defaultArtworkPrivacy
  );


  const [
    showSignOutConfirm,
    setShowSignOutConfirm,
  ] = useState(false);


  const togglePreference = (
    key: ProfilePreferenceKey
  ) => {
    setPreferences((current) =>
      current.includes(key)
        ? current.filter(
            (item) => item !== key
          )
        : [...current, key]
    );
  };


  const handleSave = () => {
    const normalizedName =
      displayName.trim() ||
      '花间行者';

    onSave({
      displayName: normalizedName,

      bio: bio.trim(),

      preferences,

      defaultPatternDifficulty,

      defaultDraftColor,

      defaultArtworkPrivacy,
    });
  };


  return (
    <ScreenContainer horizontalPadding={false} backgroundColor="#FAFBFB">
      <StatusBar style="dark" />

      <ScrollView
        contentContainerStyle={[
          styles.content,
          {
            maxWidth: undefined,
            paddingHorizontal: layout.contentPadding,
            paddingTop: layout.isTablet ? 16 : 16,
          },
        ]}
        showsVerticalScrollIndicator={
          false
        }
        keyboardShouldPersistTaps="handled"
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
            设置
          </Text>

          <View
            style={styles.topSpacer}
          />
        </View>


        <View style={styles.header}>
          <View
            style={styles.headerIcon}
          >
            <Ionicons
              name="person-outline"
              size={28}
              color="#18B7AA"
            />
          </View>

          <View
            style={styles.headerCopy}
          >
            <Text
              style={styles.headerTitle}
            >
              个人资料
            </Text>

            <Text
              style={styles.headerDesc}
            >
              设置你希望在曼陀罗花园中
              展示的信息
            </Text>
          </View>
        </View>


        <View style={styles.card}>
          <Text
            style={styles.inputLabel}
          >
            昵称
          </Text>

          <TextInput
            value={displayName}
            onChangeText={setDisplayName}
            placeholder="输入昵称"
            placeholderTextColor="#B0BEC5"
            maxLength={16}
            style={styles.input}
          />

          <View
            style={
              styles.inputMetaRow
            }
          >
            <Text
              style={styles.inputHint}
            >
              最多 16 个字符
            </Text>

            <Text
              style={styles.inputCount}
            >
              {displayName.length}/16
            </Text>
          </View>


          <View
            style={styles.fieldDivider}
          />


          <Text
            style={styles.inputLabel}
          >
            个人简介
          </Text>

          <TextInput
            value={bio}
            onChangeText={setBio}
            placeholder="写一句想对自己说的话"
            placeholderTextColor="#B0BEC5"
            maxLength={60}
            multiline
            textAlignVertical="top"
            style={[
              styles.input,
              styles.bioInput,
            ]}
          />

          <View
            style={
              styles.inputMetaRow
            }
          >
            <Text
              style={styles.inputHint}
            >
              可以留空
            </Text>

            <Text
              style={styles.inputCount}
            >
              {bio.length}/60
            </Text>
          </View>
        </View>


        <View style={styles.section}>
          <View
            style={
              styles.sectionTitleRow
            }
          >
            <View
              style={
                styles.sectionIcon
              }
            >
              <Ionicons
                name="heart-outline"
                size={20}
                color="#18B7AA"
              />
            </View>

            <View>
              <Text
                style={
                  styles.sectionTitle
                }
              >
                创作偏好
              </Text>

              <Text
                style={
                  styles.sectionDesc
                }
              >
                可多选，也可以全部取消
              </Text>
            </View>
          </View>


          <View
            style={
              styles.preferenceList
            }
          >
            {preferenceOptions.map(
              (option) => {
                const selected =
                  preferences.includes(
                    option.key
                  );

                return (
                  <TouchableOpacity
                    key={option.key}
                    style={[
                      styles.preferenceCard,

                      selected &&
                        styles.preferenceCardSelected,
                    ]}
                    onPress={() =>
                      togglePreference(
                        option.key
                      )
                    }
                    activeOpacity={0.8}
                  >
                    <View
                      style={[
                        styles.preferenceIcon,

                        {
                          backgroundColor:
                            option.bg,
                        },
                      ]}
                    >
                      {option.key ===
                      'bloom' ? (
                        <MaterialCommunityIcons
                          name={
                            option.icon
                          }
                          size={24}
                          color={
                            option.color
                          }
                        />
                      ) : (
                        <Ionicons
                          name={
                            option.icon
                          }
                          size={24}
                          color={
                            option.color
                          }
                        />
                      )}
                    </View>

                    <View
                      style={
                        styles.preferenceCopy
                      }
                    >
                      <Text
                        style={
                          styles.preferenceTitle
                        }
                      >
                        {option.label}
                      </Text>

                      <Text
                        style={
                          styles.preferenceDesc
                        }
                      >
                        {option.desc}
                      </Text>
                    </View>

                    <View
                      style={[
                        styles.checkCircle,

                        selected &&
                          styles.checkCircleSelected,
                      ]}
                    >
                      {selected ? (
                        <Ionicons
                          name="checkmark"
                          size={17}
                          color="#FFFFFF"
                        />
                      ) : null}
                    </View>
                  </TouchableOpacity>
                );
              }
            )}
          </View>
        </View>


        <View style={styles.section}>
          <View
            style={
              styles.sectionTitleRow
            }
          >
            <View
              style={
                styles.sectionIcon
              }
            >
              <Ionicons
                name="options-outline"
                size={20}
                color="#18B7AA"
              />
            </View>

            <View>
              <Text
                style={
                  styles.sectionTitle
                }
              >
                创作默认设置
              </Text>

              <Text
                style={
                  styles.sectionDesc
                }
              >
                只影响新一轮创作，进入后仍可调整
              </Text>
            </View>
          </View>


          <View
            style={
              styles.defaultsCard
            }
          >
            <View>
              <Text
                style={
                  styles.defaultLabel
                }
              >
                默认图案难度
              </Text>

              <Text
                style={
                  styles.defaultHelp
                }
              >
                进入“自己选图案”时默认打开的难度
              </Text>


              <View
                style={
                  styles.segmentRow
                }
              >
                {difficultyOptions.map(
                  (option) => {
                    const selected =
                      defaultPatternDifficulty ===
                      option.value;

                    return (
                      <TouchableOpacity
                        key={
                          option.value
                        }
                        style={[
                          styles.segmentButton,

                          selected &&
                            styles.segmentButtonSelected,
                        ]}
                        onPress={() =>
                          setDefaultPatternDifficulty(
                            option.value
                          )
                        }
                        activeOpacity={
                          0.8
                        }
                      >
                        <Text
                          style={[
                            styles.segmentText,

                            selected &&
                              styles.segmentTextSelected,
                          ]}
                        >
                          {
                            option.label
                          }
                        </Text>
                      </TouchableOpacity>
                    );
                  }
                )}
              </View>
            </View>


            <View
              style={
                styles.defaultsDivider
              }
            />


            <View>
              <Text
                style={
                  styles.defaultLabel
                }
              >
                默认线稿颜色
              </Text>

              <Text
                style={
                  styles.defaultHelp
                }
              >
                推荐和自选图案首次打开时使用，不改变 PencilKit 画笔颜色
              </Text>


              <View
                style={
                  styles.colorRow
                }
              >
                {draftColorOptions.map(
                  (color) => {
                    const selected =
                      defaultDraftColor
                        .toUpperCase() ===
                      color;

                    return (
                      <TouchableOpacity
                        key={color}
                        style={[
                          styles.colorButton,

                          selected &&
                            styles.colorButtonSelected,
                        ]}
                        onPress={() =>
                          setDefaultDraftColor(
                            color
                          )
                        }
                        activeOpacity={
                          0.8
                        }
                      >
                        <View
                          style={[
                            styles.colorSwatch,

                            {
                              backgroundColor:
                                color,
                            },
                          ]}
                        />

                        {selected ? (
                          <Ionicons
                            name="checkmark"
                            size={15}
                            color="#18B7AA"
                          />
                        ) : null}
                      </TouchableOpacity>
                    );
                  }
                )}
              </View>
            </View>


            <View
              style={
                styles.defaultsDivider
              }
            />


            <View>
              <Text
                style={
                  styles.defaultLabel
                }
              >
                默认作品隐私
              </Text>

              <Text
                style={
                  styles.defaultHelp
                }
              >
                设置新作品保存时的默认隐私状态
              </Text>


              <View
                style={
                  styles.privacyOptions
                }
              >
                <TouchableOpacity
                  style={[
                    styles.privacyOption,

                    defaultArtworkPrivacy ===
                      'private' &&
                      styles.privacyOptionSelected,
                  ]}
                  onPress={() =>
                    setDefaultArtworkPrivacy(
                      'private'
                    )
                  }
                  activeOpacity={0.8}
                >
                  <Ionicons
                    name="lock-closed-outline"
                    size={21}
                    color={
                      defaultArtworkPrivacy ===
                      'private'
                        ? '#18B7AA'
                        : '#78909C'
                    }
                  />

                  <View
                    style={
                      styles.privacyCopy
                    }
                  >
                    <Text
                      style={
                        styles.privacyTitle
                      }
                    >
                      仅自己
                    </Text>

                    <Text
                      style={
                        styles.privacyDesc
                      }
                    >
                      默认作为私密作品保存在本机
                    </Text>
                  </View>


                  {defaultArtworkPrivacy ===
                  'private' ? (
                    <Ionicons
                      name="checkmark-circle"
                      size={21}
                      color="#18B7AA"
                    />
                  ) : null}
                </TouchableOpacity>


                <TouchableOpacity
                  style={[
                    styles.privacyOption,

                    defaultArtworkPrivacy ===
                      'shareable' &&
                      styles.privacyOptionSelected,
                  ]}
                  onPress={() =>
                    setDefaultArtworkPrivacy(
                      'shareable'
                    )
                  }
                  activeOpacity={0.8}
                >
                  <Ionicons
                    name="share-social-outline"
                    size={21}
                    color={
                      defaultArtworkPrivacy ===
                      'shareable'
                        ? '#18B7AA'
                        : '#78909C'
                    }
                  />

                  <View
                    style={
                      styles.privacyCopy
                    }
                  >
                    <Text
                      style={
                        styles.privacyTitle
                      }
                    >
                      可分享
                    </Text>

                    <Text
                      style={
                        styles.privacyDesc
                      }
                    >
                      允许之后由你主动分享，不会自动公开
                    </Text>
                  </View>


                  {defaultArtworkPrivacy ===
                  'shareable' ? (
                    <Ionicons
                      name="checkmark-circle"
                      size={21}
                      color="#18B7AA"
                    />
                  ) : null}
                </TouchableOpacity>
              </View>
            </View>


            <View
              style={
                styles.toolNotice
              }
            >
              <Ionicons
                name="brush-outline"
                size={18}
                color="#78909C"
              />

              <Text
                style={
                  styles.toolNoticeText
                }
              >
                默认画笔继续由 PencilKit 系统工具栏管理；当前封装没有可靠的默认画笔接口，因此这里不做假设置。
              </Text>
            </View>
          </View>
        </View>


        <View style={styles.section}>
          <View
            style={
              styles.sectionTitleRow
            }
          >
            <View
              style={
                styles.sectionIcon
              }
            >
              <Ionicons
                name="folder-outline"
                size={20}
                color="#18B7AA"
              />
            </View>

            <View>
              <Text
                style={
                  styles.sectionTitle
                }
              >
                数据与存储
              </Text>

              <Text
                style={
                  styles.sectionDesc
                }
              >
                查看和管理保存在本机的数据
              </Text>
            </View>
          </View>


          <TouchableOpacity
            style={
              styles.dataManagementCard
            }
            activeOpacity={0.8}
            onPress={
              onOpenDataManagement
            }
          >
            <View
              style={
                styles.dataManagementIcon
              }
            >
              <Ionicons
                name="document-text-outline"
                size={24}
                color="#18B7AA"
              />
            </View>


            <View
              style={
                styles.dataManagementCopy
              }
            >
              <Text
                style={
                  styles.dataManagementTitle
                }
              >
                数据管理
              </Text>

              <Text
                style={
                  styles.dataManagementDesc
                }
              >
                查看作品和草稿数量，管理本地草稿
              </Text>
            </View>


            <Ionicons
              name="chevron-forward"
              size={22}
              color="#B0BEC5"
            />
          </TouchableOpacity>
        </View>


        <View style={styles.section}>
          <View
            style={
              styles.sectionTitleRow
            }
          >
            <View
              style={
                styles.sectionIcon
              }
            >
              <Ionicons
                name="person-circle-outline"
                size={21}
                color="#18B7AA"
              />
            </View>

            <View>
              <Text
                style={
                  styles.sectionTitle
                }
              >
                账号与会话
              </Text>

              <Text
                style={
                  styles.sectionDesc
                }
              >
                管理当前使用身份
              </Text>
            </View>
          </View>


          <View
            style={
              styles.sessionCard
            }
          >
            <View
              style={
                styles.sessionRow
              }
            >
              <View
                style={
                  styles.sessionCopy
                }
              >
                <Text
                  style={
                    styles.sessionLabel
                  }
                >
                  当前身份
                </Text>

                <Text
                  style={
                    styles.sessionDesc
                  }
                >
                  当前数据保存在本机
                </Text>
              </View>

              <View
                style={
                  styles.guestPill
                }
              >
                <Ionicons
                  name="person-outline"
                  size={16}
                  color="#168D84"
                />

                <Text
                  style={
                    styles.guestPillText
                  }
                >
                  游客模式
                </Text>
              </View>
            </View>


            <View
              style={
                styles.sessionDivider
              }
            />


            {!showSignOutConfirm ? (
              <TouchableOpacity
                style={
                  styles.signOutButton
                }
                activeOpacity={0.78}
                onPress={() =>
                  setShowSignOutConfirm(
                    true
                  )
                }
              >
                <Ionicons
                  name="log-out-outline"
                  size={21}
                  color="#C65C5C"
                />

                <Text
                  style={
                    styles.signOutButtonText
                  }
                >
                  退出游客模式
                </Text>
              </TouchableOpacity>
            ) : (
              <View
                style={
                  styles.signOutConfirmBox
                }
              >
                <View
                  style={
                    styles.signOutWarningRow
                  }
                >
                  <Ionicons
                    name="information-circle-outline"
                    size={20}
                    color="#C98416"
                  />

                  <Text
                    style={
                      styles.signOutWarningText
                    }
                  >
                    退出后会返回登录页，但不会删除作品、收藏、草稿或个人资料。
                  </Text>
                </View>

                <View
                  style={
                    styles.signOutActions
                  }
                >
                  <TouchableOpacity
                    style={
                      styles.confirmSignOutButton
                    }
                    activeOpacity={0.8}
                    onPress={
                      onSignOut
                    }
                  >
                    <Text
                      style={
                        styles.confirmSignOutText
                      }
                    >
                      确认退出
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={
                      styles.cancelSignOutButton
                    }
                    activeOpacity={0.75}
                    onPress={() =>
                      setShowSignOutConfirm(
                        false
                      )
                    }
                  >
                    <Text
                      style={
                        styles.cancelSignOutText
                      }
                    >
                      取消
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            )}
          </View>
        </View>


        <View style={styles.section}>
          <View
            style={
              styles.sectionTitleRow
            }
          >
            <View
              style={
                styles.sectionIcon
              }
            >
              <Ionicons
                name="information-circle-outline"
                size={21}
                color="#18B7AA"
              />
            </View>

            <Text
              style={
                styles.sectionTitle
              }
            >
              关于
            </Text>
          </View>

          <View style={styles.infoCard}>
            <View style={styles.infoRow}>
              <Text
                style={styles.infoLabel}
              >
                应用
              </Text>

              <Text
                style={styles.infoValue}
              >
                曼陀罗疗愈绘画
              </Text>
            </View>

            <View
              style={styles.infoDivider}
            />

            <View style={styles.infoRow}>
              <Text
                style={styles.infoLabel}
              >
                当前阶段
              </Text>

              <Text
                style={styles.infoValue}
              >
                功能开发版
              </Text>
            </View>

            <View
              style={styles.infoDivider}
            />

            <View
              style={
                styles.disclaimerRow
              }
            >
              <Ionicons
                name="shield-checkmark-outline"
                size={20}
                color="#78909C"
              />

              <Text
                style={
                  styles.disclaimer
                }
              >
                情绪记录、花语和作品分析
                用于创作体验与自我记录，
                不作为心理或医学诊断。
              </Text>
            </View>
          </View>
        </View>


        <TouchableOpacity
          style={styles.saveButton}
          onPress={handleSave}
          activeOpacity={0.84}
        >
          <Ionicons
            name="checkmark-circle-outline"
            size={22}
            color="#FFFFFF"
          />

          <Text
            style={
              styles.saveButtonText
            }
          >
            保存设置
          </Text>
        </TouchableOpacity>


        <TouchableOpacity
          style={styles.cancelButton}
          onPress={onBack}
          activeOpacity={0.75}
        >
          <Text
            style={
              styles.cancelButtonText
            }
          >
            取消
          </Text>
        </TouchableOpacity>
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

  header: {
    flexDirection: 'row',

    alignItems: 'center',

    marginBottom: 22,
  },

  headerIcon: {
    width: 58,
    height: 58,

    borderRadius: 29,

    backgroundColor: '#EAF9F7',

    alignItems: 'center',

    justifyContent: 'center',

    marginRight: 15,
  },

  headerCopy: {
    flex: 1,
  },

  headerTitle: {
    fontSize: 24,

    fontWeight: '800',

    color: '#263238',
  },

  headerDesc: {
    marginTop: 4,

    color: '#78909C',

    fontSize: 14,

    lineHeight: 21,
  },

  card: {
    borderRadius: 22,

    backgroundColor: '#FFFFFF',

    paddingHorizontal: 22,

    paddingVertical: 22,

    borderWidth: 1,

    borderColor: '#EEF2F3',

    marginBottom: 28,
  },

  inputLabel: {
    color: '#455A64',

    fontSize: 15,

    fontWeight: '700',

    marginBottom: 10,
  },

  input: {
    minHeight: 52,

    borderRadius: 14,

    borderWidth: 1,

    borderColor: '#DCE5E7',

    backgroundColor: '#FAFCFC',

    paddingHorizontal: 15,

    color: '#263238',

    fontSize: 16,
  },

  bioInput: {
    minHeight: 96,

    paddingTop: 14,

    paddingBottom: 14,
  },

  inputMetaRow: {
    marginTop: 7,

    flexDirection: 'row',

    alignItems: 'center',

    justifyContent:
      'space-between',
  },

  inputHint: {
    color: '#90A4AE',

    fontSize: 11,
  },

  inputCount: {
    color: '#90A4AE',

    fontSize: 11,
  },

  fieldDivider: {
    height: 1,

    backgroundColor: '#EEF2F3',

    marginVertical: 20,
  },

  section: {
    marginBottom: 28,
  },

  sectionTitleRow: {
    flexDirection: 'row',

    alignItems: 'center',

    marginBottom: 14,
  },

  sectionIcon: {
    width: 38,
    height: 38,

    borderRadius: 19,

    backgroundColor: '#EAF9F7',

    alignItems: 'center',

    justifyContent: 'center',

    marginRight: 10,
  },

  sectionTitle: {
    color: '#263238',

    fontSize: 20,

    fontWeight: '800',
  },

  sectionDesc: {
    marginTop: 2,

    color: '#90A4AE',

    fontSize: 11,
  },

  preferenceList: {
    gap: 10,
  },

  preferenceCard: {
    minHeight: 76,

    borderRadius: 18,

    borderWidth: 1,

    borderColor: '#E5EBED',

    backgroundColor: '#FFFFFF',

    paddingHorizontal: 16,

    flexDirection: 'row',

    alignItems: 'center',
  },

  preferenceCardSelected: {
    borderColor: '#79D5CD',

    backgroundColor: '#F5FCFB',
  },

  preferenceIcon: {
    width: 46,
    height: 46,

    borderRadius: 23,

    alignItems: 'center',

    justifyContent: 'center',

    marginRight: 13,
  },

  preferenceCopy: {
    flex: 1,

    paddingRight: 12,
  },

  preferenceTitle: {
    color: '#263238',

    fontSize: 16,

    fontWeight: '800',
  },

  preferenceDesc: {
    marginTop: 3,

    color: '#78909C',

    fontSize: 12,

    lineHeight: 18,
  },

  checkCircle: {
    width: 25,
    height: 25,

    borderRadius: 13,

    borderWidth: 1,

    borderColor: '#C9D4D7',

    alignItems: 'center',

    justifyContent: 'center',
  },

  checkCircleSelected: {
    borderColor: '#18B7AA',

    backgroundColor: '#18B7AA',
  },

  defaultsCard: {
    borderRadius: 20,

    backgroundColor:
      '#FFFFFF',

    borderWidth: 1,

    borderColor:
      '#EEF2F3',

    paddingHorizontal: 18,

    paddingVertical: 18,
  },


  defaultLabel: {
    color: '#263238',

    fontSize: 15,

    fontWeight: '800',
  },


  defaultHelp: {
    marginTop: 4,

    color: '#90A4AE',

    fontSize: 11,

    lineHeight: 17,
  },


  defaultsDivider: {
    height: 1,

    backgroundColor:
      '#EEF2F3',

    marginVertical: 18,
  },


  segmentRow: {
    marginTop: 12,

    flexDirection: 'row',

    gap: 8,
  },


  segmentButton: {
    flex: 1,

    minHeight: 38,

    borderRadius: 19,

    borderWidth: 1,

    borderColor:
      '#DCE5E7',

    backgroundColor:
      '#FAFCFC',

    alignItems: 'center',

    justifyContent:
      'center',
  },


  segmentButtonSelected: {
    borderColor:
      '#18B7AA',

    backgroundColor:
      '#EAF9F7',
  },


  segmentText: {
    color: '#78909C',

    fontSize: 12,

    fontWeight: '700',
  },


  segmentTextSelected: {
    color: '#168D84',
  },


  colorRow: {
    marginTop: 12,

    flexDirection: 'row',

    flexWrap: 'wrap',

    gap: 10,
  },


  colorButton: {
    width: 52,

    height: 52,

    borderRadius: 16,

    borderWidth: 1,

    borderColor:
      '#E3E8EA',

    backgroundColor:
      '#FAFCFC',

    alignItems: 'center',

    justifyContent:
      'center',
  },


  colorButtonSelected: {
    borderWidth: 2,

    borderColor:
      '#18B7AA',
  },


  colorSwatch: {
    width: 25,

    height: 25,

    borderRadius: 13,
  },


  privacyOptions: {
    marginTop: 12,

    gap: 10,
  },


  privacyOption: {
    minHeight: 66,

    borderRadius: 16,

    borderWidth: 1,

    borderColor:
      '#E3E8EA',

    backgroundColor:
      '#FAFCFC',

    paddingHorizontal: 14,

    flexDirection: 'row',

    alignItems: 'center',

    gap: 11,
  },


  privacyOptionSelected: {
    borderColor:
      '#79D5CD',

    backgroundColor:
      '#F5FCFB',
  },


  privacyCopy: {
    flex: 1,
  },


  privacyTitle: {
    color: '#263238',

    fontSize: 14,

    fontWeight: '800',
  },


  privacyDesc: {
    marginTop: 3,

    color: '#78909C',

    fontSize: 11,

    lineHeight: 17,
  },


  toolNotice: {
    marginTop: 18,

    borderRadius: 14,

    backgroundColor:
      '#F6F8F9',

    paddingHorizontal: 13,

    paddingVertical: 12,

    flexDirection: 'row',

    alignItems:
      'flex-start',

    gap: 8,
  },


  toolNoticeText: {
    flex: 1,

    color: '#78909C',

    fontSize: 11,

    lineHeight: 18,
  },


  dataManagementCard: {
    minHeight: 82,

    borderRadius: 20,

    borderWidth: 1,

    borderColor:
      '#EEF2F3',

    backgroundColor:
      '#FFFFFF',

    paddingHorizontal: 18,

    flexDirection: 'row',

    alignItems: 'center',
  },


  dataManagementIcon: {
    width: 46,

    height: 46,

    borderRadius: 23,

    backgroundColor:
      '#EAF9F7',

    alignItems: 'center',

    justifyContent:
      'center',

    marginRight: 13,
  },


  dataManagementCopy: {
    flex: 1,

    paddingRight: 10,
  },


  dataManagementTitle: {
    color: '#263238',

    fontSize: 15,

    fontWeight: '800',
  },


  dataManagementDesc: {
    marginTop: 4,

    color: '#78909C',

    fontSize: 12,

    lineHeight: 18,
  },


  sessionCard: {
    borderRadius: 20,

    backgroundColor: '#FFFFFF',

    paddingHorizontal: 20,

    borderWidth: 1,

    borderColor: '#EEF2F3',
  },

  sessionRow: {
    minHeight: 78,

    flexDirection: 'row',

    alignItems: 'center',

    justifyContent:
      'space-between',
  },

  sessionCopy: {
    flex: 1,

    paddingRight: 14,
  },

  sessionLabel: {
    color: '#263238',

    fontSize: 15,

    fontWeight: '800',
  },

  sessionDesc: {
    marginTop: 4,

    color: '#90A4AE',

    fontSize: 12,
  },

  guestPill: {
    minHeight: 36,

    borderRadius: 18,

    paddingHorizontal: 12,

    backgroundColor: '#EAF9F7',

    flexDirection: 'row',

    alignItems: 'center',

    gap: 6,
  },

  guestPillText: {
    color: '#168D84',

    fontSize: 13,

    fontWeight: '800',
  },

  sessionDivider: {
    height: 1,

    backgroundColor: '#EEF2F3',
  },

  signOutButton: {
    minHeight: 58,

    flexDirection: 'row',

    alignItems: 'center',

    justifyContent: 'center',

    gap: 8,
  },

  signOutButtonText: {
    color: '#C65C5C',

    fontSize: 14,

    fontWeight: '800',
  },

  signOutConfirmBox: {
    paddingVertical: 16,
  },

  signOutWarningRow: {
    borderRadius: 14,

    backgroundColor: '#FFF8EB',

    paddingHorizontal: 13,

    paddingVertical: 12,

    flexDirection: 'row',

    alignItems: 'flex-start',

    gap: 8,
  },

  signOutWarningText: {
    flex: 1,

    color: '#6E6250',

    fontSize: 12,

    lineHeight: 19,
  },

  signOutActions: {
    marginTop: 13,

    flexDirection: 'row',

    gap: 10,
  },

  confirmSignOutButton: {
    flex: 1,

    minHeight: 46,

    borderRadius: 23,

    backgroundColor: '#C65C5C',

    alignItems: 'center',

    justifyContent: 'center',
  },

  confirmSignOutText: {
    color: '#FFFFFF',

    fontSize: 14,

    fontWeight: '800',
  },

  cancelSignOutButton: {
    flex: 1,

    minHeight: 46,

    borderRadius: 23,

    borderWidth: 1,

    borderColor: '#DCE5E7',

    backgroundColor: '#FFFFFF',

    alignItems: 'center',

    justifyContent: 'center',
  },

  cancelSignOutText: {
    color: '#607D8B',

    fontSize: 14,

    fontWeight: '700',
  },

  infoCard: {
    borderRadius: 20,

    backgroundColor: '#FFFFFF',

    paddingHorizontal: 20,

    borderWidth: 1,

    borderColor: '#EEF2F3',
  },

  infoRow: {
    minHeight: 58,

    flexDirection: 'row',

    alignItems: 'center',

    justifyContent:
      'space-between',
  },

  infoLabel: {
    color: '#607D8B',

    fontSize: 14,
  },

  infoValue: {
    color: '#263238',

    fontSize: 14,

    fontWeight: '700',
  },

  infoDivider: {
    height: 1,

    backgroundColor: '#EEF2F3',
  },

  disclaimerRow: {
    minHeight: 80,

    paddingVertical: 14,

    flexDirection: 'row',

    alignItems: 'flex-start',

    gap: 9,
  },

  disclaimer: {
    flex: 1,

    color: '#78909C',

    fontSize: 12,

    lineHeight: 20,
  },

  saveButton: {
    minHeight: 56,

    borderRadius: 28,

    backgroundColor: '#18B7AA',

    flexDirection: 'row',

    alignItems: 'center',

    justifyContent: 'center',

    gap: 8,
  },

  saveButtonText: {
    color: '#FFFFFF',

    fontSize: 17,

    fontWeight: '800',
  },

  cancelButton: {
    minHeight: 50,

    alignItems: 'center',

    justifyContent: 'center',

    marginTop: 6,
  },

  cancelButtonText: {
    color: '#78909C',

    fontSize: 14,

    fontWeight: '700',
  },
});
