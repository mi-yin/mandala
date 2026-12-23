import {
  Ionicons,
} from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import {
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  Alert,
  Animated,
  Easing,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import {
  ExpoSpeechRecognitionModule,
  useSpeechRecognitionEvent,
} from 'expo-speech-recognition';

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
import type {
  MoodEntrySource,
  MoodEntryValue,
} from '../types/creationSession';

type MoodEntryScreenProps = {
  onBack: () => void;
  onContinue:
    (mood: MoodEntryValue) => void;
  onPickPattern:
    (mood: MoodEntryValue) => void;
  onOpenHistory:
    (mood: MoodEntryValue) => void;
  onOpenSettings:
    (mood: MoodEntryValue) => void;
  initialMoodText?: string;
  initialMoodSource?:
    MoodEntrySource;
};

const waveSeeds = [
  0.35, 0.55, 0.78, 1,
  0.72, 0.48, 0.66, 0.9,
  1.08, 0.84, 0.62, 0.5,
  0.7, 0.94, 0.58, 0.42,
  0.64,
];

const prompts = [
  '我有点焦虑',
  '感觉很累',
  '需要放松',
  '想要平静',
  '压力很大',
  '想要专注',
];

function SideWave({
  level,
  tick,
  active,
}: {
  level: number;
  tick: number;
  active: boolean;
}) {
  const bars =
    useMemo(
      () =>
        waveSeeds.map(
          (seed, i) => {
            const pulse =
              active
                ? Math.abs(
                    Math.sin(
                      (
                        tick +
                        i * 2
                      ) *
                        0.55,
                    ),
                  )
                : 0.08;

            const factor =
              active
                ? 0.35 +
                  pulse *
                    0.9
                : 0.18;

            const height =
              7 +
              (
                9 +
                level * 7
              ) *
                seed *
                factor;

            return Math.max(
              6,
              Math.min(
                44,
                height,
              ),
            );
          },
        ),
      [
        active,
        level,
        tick,
      ],
    );

  return (
    <View
      style={styles.sideWave}
    >
      {bars.map(
        (height, index) => (
          <View
            key={index}
            style={[
              styles.waveBar,
              {
                height,
                opacity:
                  index %
                    3 ===
                  0
                    ? 1
                    : 0.78,
              },
            ]}
          />
        ),
      )}
    </View>
  );
}

function VoiceGlyph() {
  return (
    <Ionicons
      name="mic-outline"
      size={s(58)}
      color="#FFFFFF"
    />
  );
}

export function MoodEntryScreen({
  onBack,
  onContinue,
  onPickPattern,
  onOpenHistory,
  onOpenSettings,
  initialMoodText = '',
  initialMoodSource = 'skip',
}: MoodEntryScreenProps) {
  const layout = useResponsiveLayout();

  const contentWidth =
    Math.min(layout.width, layout.contentMaxWidth) -
    layout.contentPadding * 2;

  const promptChipWidth =
    (contentWidth - layout.gridGap * 2) / 3;

  const [
    isRecognizing,
    setIsRecognizing,
  ] =
    useState(false);

  const [
    transcript,
    setTranscript,
  ] =
    useState(
      initialMoodText,
    );

  const [
    moodSource,
    setMoodSource,
  ] =
    useState<MoodEntrySource>(
      initialMoodText.trim()
        ? initialMoodSource
        : 'skip',
    );

  const [
    volumeLevel,
    setVolumeLevel,
  ] =
    useState(0);

  const [
    waveTick,
    setWaveTick,
  ] =
    useState(0);

  const breath =
    useRef(
      new Animated.Value(0),
    ).current;

  useSpeechRecognitionEvent(
    'start',
    () =>
      setIsRecognizing(
        true,
      ),
  );

  useSpeechRecognitionEvent(
    'end',
    () =>
      setIsRecognizing(
        false,
      ),
  );

  useSpeechRecognitionEvent(
    'result',
    (event) => {
      const next =
        event.results?.[0]
          ?.transcript;

      if (!next) {
        return;
      }

      setTranscript(next);
      setMoodSource(
        'voice',
      );
    },
  );

  useSpeechRecognitionEvent(
    'volumechange',
    (event) => {
      const value =
        typeof event?.value ===
        'number'
          ? event.value
          : -2;

      const normalized =
        Math.max(
          0,
          Math.min(
            1,
            (
              value +
              2
            ) /
              12,
          ),
        );

      setVolumeLevel(
        normalized,
      );
    },
  );

  useSpeechRecognitionEvent(
    'error',
    (event) => {
      setIsRecognizing(
        false,
      );

      Alert.alert(
        '语音识别失败',
        event.message ||
          '请稍后再试',
      );
    },
  );

  useEffect(
    () => () => {
      try {
        ExpoSpeechRecognitionModule.stop();
      } catch {
        // noop
      }
    },
    [],
  );

  useEffect(() => {
    if (!isRecognizing) {
      setWaveTick(0);
      setVolumeLevel(0);
      breath.stopAnimation();
      breath.setValue(0);
      return;
    }

    const loop =
      Animated.loop(
        Animated.sequence([
          Animated.timing(
            breath,
            {
              toValue: 1,
              duration: 1300,
              easing:
                Easing.inOut(
                  Easing.sin,
                ),
              useNativeDriver:
                true,
            },
          ),
          Animated.timing(
            breath,
            {
              toValue: 0,
              duration: 1300,
              easing:
                Easing.inOut(
                  Easing.sin,
                ),
              useNativeDriver:
                true,
            },
          ),
        ]),
      );

    loop.start();

    const timer =
      setInterval(
        () => {
          setWaveTick(
            (value) =>
              value + 1,
          );
        },
        60,
      );

    return () => {
      clearInterval(
        timer,
      );
      loop.stop();
    };
  }, [
    breath,
    isRecognizing,
  ]);

  const startRecognition =
    async () => {
      const permission =
        await ExpoSpeechRecognitionModule
          .requestPermissionsAsync();

      if (
        !permission.granted
      ) {
        Alert.alert(
          '需要权限',
          '请在系统设置中开启麦克风和语音识别权限。',
        );
        return;
      }

      ExpoSpeechRecognitionModule.start(
        {
          lang: 'zh-CN',
          interimResults:
            true,
          continuous: true,
          maxAlternatives: 1,
          volumeChangeEventOptions:
            {
              enabled: true,
              intervalMillis:
                70,
            },
        },
      );
    };

  const stopRecognition =
    () => {
      ExpoSpeechRecognitionModule.stop();
    };

  const onToggleSpeech =
    async () => {
      if (
        isRecognizing
      ) {
        stopRecognition();
        return;
      }

      await startRecognition();
    };

  const getCurrentMood =
    (): MoodEntryValue => {
      const text =
        transcript.trim();

      return {
        text,
        source:
          text
            ? moodSource ===
              'skip'
              ? 'manual'
              : moodSource
            : 'skip',
      };
    };

  const leaveWithMood =
    (
      callback:
        (
          mood:
            MoodEntryValue,
        ) => void,
    ) => {
      if (
        isRecognizing
      ) {
        stopRecognition();
      }

      callback(
        getCurrentMood(),
      );
    };

  return (
    <ScreenContainer
      edges={[
        'top',
        'bottom',
        'left',
        'right',
      ]}
      horizontalPadding={
        false
      }
      backgroundColor="#F4F7F8"
    >
      <StatusBar style="dark" />

      <View
        style={styles.container}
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
          keyboardShouldPersistTaps="handled"
        >
          <View
            style={styles.topBar}
          >
            <TouchableOpacity
              style={
                styles.iconBtn
              }
              onPress={
                onBack
              }
              activeOpacity={
                0.75
              }
            >
              <Ionicons
                name="arrow-back"
                size={s(25)}
                color={
                  mobileColors.text
                }
              />
            </TouchableOpacity>

            <TouchableOpacity
              style={
                styles.iconBtn
              }
              activeOpacity={
                0.75
              }
              onPress={() =>
                leaveWithMood(
                  onOpenSettings,
                )
              }
            >
              <Ionicons
                name="settings-outline"
                size={s(24)}
                color={
                  mobileColors.text
                }
              />
            </TouchableOpacity>
          </View>

          <Text
            style={styles.title}
          >
            听见此刻的你
          </Text>

          <Text
            style={
              styles.subtitle
            }
          >
            说出你的感受，遇见合适的曼陀罗
          </Text>

          <View
            style={
              styles.voiceArea
            }
          >
            <SideWave
              level={
                volumeLevel
              }
              tick={waveTick}
              active={
                isRecognizing
              }
            />

            <TouchableOpacity
              style={
                styles.micWrap
              }
              activeOpacity={
                0.9
              }
              onPress={
                onToggleSpeech
              }
            >
              {isRecognizing ? (
                <Animated.View
                  pointerEvents="none"
                  style={[
                    styles.micHaloOuter,
                    {
                      opacity:
                        breath.interpolate(
                          {
                            inputRange:
                              [
                                0,
                                1,
                              ],
                            outputRange:
                              [
                                0.16,
                                0.34,
                              ],
                          },
                        ),
                      transform:
                        [
                          {
                            scale:
                              breath.interpolate(
                                {
                                  inputRange:
                                    [
                                      0,
                                      1,
                                    ],
                                  outputRange:
                                    [
                                      0.88,
                                      1.15,
                                    ],
                                },
                              ),
                          },
                        ],
                    },
                  ]}
                />
              ) : null}

              <Animated.View
                style={[
                  styles.micBtn,
                  isRecognizing &&
                    styles.micBtnActive,
                  {
                    opacity:
                      breath.interpolate(
                        {
                          inputRange:
                            [
                              0,
                              1,
                            ],
                          outputRange:
                            [
                              0.93,
                              1,
                            ],
                        },
                      ),
                    transform:
                      [
                        {
                          scale:
                            breath.interpolate(
                              {
                                inputRange:
                                  [
                                    0,
                                    1,
                                  ],
                                outputRange:
                                  [
                                    1,
                                    1.05,
                                  ],
                              },
                            ),
                        },
                      ],
                  },
                ]}
              >
                <VoiceGlyph />
              </Animated.View>
            </TouchableOpacity>

            <SideWave
              level={
                volumeLevel
              }
              tick={waveTick}
              active={
                isRecognizing
              }
            />
          </View>

          <Text
            style={[
              styles.hint,
              isRecognizing &&
                styles.hintActive,
            ]}
          >
            {isRecognizing
              ? '正在聆听'
              : '点击开始识别'}
          </Text>

          <TouchableOpacity
            style={[
              styles.speechActionButton,
              isRecognizing &&
                styles.speechActionButtonActive,
            ]}
            activeOpacity={
              0.85
            }
            onPress={
              onToggleSpeech
            }
          >
            <Text
              style={
                styles.speechActionText
              }
            >
              {isRecognizing
                ? '结束识别'
                : '开始识别'}
            </Text>
          </TouchableOpacity>

          <View
            style={
              styles.resultBox
            }
          >
            <TextInput
              style={
                styles.resultInput
              }
              value={
                transcript
              }
              onChangeText={(
                text,
              ) => {
                setTranscript(
                  text,
                );
                setMoodSource(
                  text.trim()
                    ? 'manual'
                    : 'skip',
                );
              }}
              placeholder="你的语音内容会显示在这里…"
              placeholderTextColor="#8FA1A8"
              multiline
              textAlignVertical="top"
            />
          </View>

          <View
            style={
              styles.promptBlock
            }
          >
            <Text
              style={
                styles.promptTitle
              }
            >
              你可以说：
            </Text>

            <View
              style={
                styles.promptGrid
              }
            >
              {prompts.map(
                (item) => (
                  <TouchableOpacity
                    key={item}
                    style={[
                      styles.promptChip,
                      { width: promptChipWidth },
                    ]}
                    activeOpacity={
                      0.85
                    }
                    onPress={() => {
                      setTranscript(
                        item,
                      );
                      setMoodSource(
                        'manual',
                      );
                    }}
                  >
                    <Text
                      style={
                        styles.promptText
                      }
                    >
                      {item}
                    </Text>
                  </TouchableOpacity>
                ),
              )}
            </View>
          </View>

          <TouchableOpacity
            style={
              styles.continueButton
            }
            activeOpacity={
              0.85
            }
            onPress={() =>
              leaveWithMood(
                onContinue,
              )
            }
          >
            <Text
              style={
                styles.continueText
              }
            >
              继续
            </Text>
          </TouchableOpacity>
        </ScrollView>

        <View
          style={
            styles.bottomNav
          }
        >
          <View
            style={
              styles.navItem
            }
          >
            <Ionicons
              name="pulse-outline"
              size={s(24)}
              color={
                mobileColors.primary
              }
            />
            <Text
              style={
                styles.navActiveText
              }
            >
              心情
            </Text>
            <View
              style={
                styles.navIndicator
              }
            />
          </View>

          <TouchableOpacity
            style={
              styles.navItem
            }
            activeOpacity={0.8}
            onPress={() =>
              leaveWithMood(
                onPickPattern,
              )
            }
          >
            <Ionicons
              name="color-palette-outline"
              size={s(24)}
              color={
                mobileColors.muted
              }
            />
            <Text
              style={
                styles.navText
              }
            >
              选择图案
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={
              styles.navItem
            }
            activeOpacity={0.8}
            onPress={() =>
              leaveWithMood(
                onOpenHistory,
              )
            }
          >
            <Ionicons
              name="time-outline"
              size={s(24)}
              color={
                mobileColors.muted
              }
            />
            <Text
              style={
                styles.navText
              }
            >
              历史
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </ScreenContainer>
  );
}

const styles =
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor:
        '#F4F7F8',
    },

    scroll: {
      flex: 1,
    },

    content: {
      paddingHorizontal:
        mobileLayout
          .screenHorizontal,
      paddingTop:
        mobileSpacing.xs,
      paddingBottom:
        mobileSpacing.lg,
    },

    topBar: {
      minHeight:
        mobileLayout
          .topBarHeight,
      flexDirection:
        'row',
      alignItems:
        'center',
      justifyContent:
        'space-between',
      marginBottom:
        mobileSpacing.sm,
    },

    iconBtn: {
      width:
        mobileLayout
          .iconButton,
      height:
        mobileLayout
          .iconButton,
      alignItems:
        'center',
      justifyContent:
        'center',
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
        mobileColors.muted,
      marginBottom:
        mobileSpacing.md,
    },

    voiceArea: {
      minHeight: vs(200),
      flexDirection:
        'row',
      alignItems:
        'center',
      justifyContent:
        'center',
      marginTop:
        mobileSpacing.xs,
    },

    sideWave: {
      width: s(58),
      flexDirection:
        'row',
      alignItems:
        'center',
      justifyContent:
        'space-between',
      overflow: 'hidden',
    },

    waveBar: {
      width: 2,
      borderRadius: 2,
      backgroundColor:
        '#67DAD2',
    },

    micWrap: {
      width: s(180),
      height: s(180),
      alignItems:
        'center',
      justifyContent:
        'center',
      marginHorizontal:
        mobileSpacing.sm,
    },

    micBtn: {
      width:
        mobileLayout
          .voiceCircle,
      height:
        mobileLayout
          .voiceCircle,
      borderRadius:
        mobileLayout
          .voiceCircle /
        2,
      alignItems:
        'center',
      justifyContent:
        'center',
      backgroundColor:
        '#31B9B1',
      borderWidth: 1,
      borderColor:
        '#6DD8D1',
    },

    micBtnActive: {
      backgroundColor:
        mobileColors.primary,
    },

    micHaloOuter: {
      position:
        'absolute',
      width: s(202),
      height: s(202),
      borderRadius: s(101),
      backgroundColor:
        '#7AE1DA',
    },

    hint: {
      fontSize: fs(16),
      lineHeight: fs(22),
      textAlign:
        'center',
      color:
        mobileColors.muted,
      fontWeight: '600',
      marginTop:
        mobileSpacing.xs,
    },

    hintActive: {
      color:
        mobileColors.primary,
    },

    speechActionButton: {
      width: '64%',
      maxWidth: s(250),
      height:
        mobileLayout
          .compactButtonHeight,
      alignSelf:
        'center',
      alignItems:
        'center',
      justifyContent:
        'center',
      borderRadius:
        mobileRadius.pill,
      backgroundColor:
        mobileColors.primary,
      marginTop:
        mobileSpacing.sm,
    },

    speechActionButtonActive: {
      backgroundColor:
        '#119F97',
    },

    speechActionText: {
      fontSize: fs(17),
      lineHeight: fs(22),
      fontWeight: '700',
      color: '#FFFFFF',
    },

    resultBox: {
      minHeight: vs(96),
      borderWidth: 1,
      borderColor:
        '#D7E1E4',
      borderRadius:
        mobileRadius.md,
      backgroundColor:
        '#FFFFFF',
      marginTop:
        mobileSpacing.md,
    },

    resultInput: {
      minHeight: vs(94),
      paddingHorizontal:
        mobileSpacing.md,
      paddingVertical:
        mobileSpacing.sm,
      ...mobileTypography.body,
      color:
        mobileColors.text,
    },

    promptBlock: {
      marginTop:
        mobileSpacing.lg,
    },

    promptTitle: {
      ...mobileTypography
        .sectionTitle,
      fontSize: fs(20),
      lineHeight: fs(26),
      color:
        mobileColors.text,
      marginBottom:
        mobileSpacing.sm,
    },

    promptGrid: {
      flexDirection:
        'row',
      flexWrap: 'wrap',
      gap:
        mobileSpacing.xs,
    },

    promptChip: {
      minWidth: '30%',
      justifyContent:
        'center',
      paddingHorizontal:
        mobileSpacing.sm,
      paddingVertical:
        mobileSpacing.xs,
      borderWidth: 1,
      borderColor:
        '#DDE7E9',
      borderRadius:
        mobileRadius.md,
      backgroundColor:
        '#FFFFFF',
      alignItems:
        'center',
    },

    promptText: {
      fontSize: fs(13),
      lineHeight: fs(18),
      color:
        mobileColors.text,
    },

    continueButton: {
      width: '100%',
      height:
        mobileLayout
          .buttonHeight,
      borderRadius:
        mobileRadius.pill,
      alignItems:
        'center',
      justifyContent:
        'center',
      backgroundColor:
        mobileColors.primary,
      marginTop:
        mobileSpacing.lg,
    },

    continueText: {
      fontSize: fs(18),
      fontWeight: '700',
      color: '#FFFFFF',
    },

    bottomNav: {
      minHeight: vs(72),
      flexDirection:
        'row',
      alignItems:
        'center',
      justifyContent:
        'space-around',
      paddingTop:
        mobileSpacing.xs,
      borderTopWidth:
        StyleSheet
          .hairlineWidth,
      borderTopColor:
        '#E5EBED',
      backgroundColor:
        '#FFFFFF',
    },

    navItem: {
      minWidth: '30%',
      alignItems:
        'center',
      justifyContent:
        'center',
      gap: 2,
    },

    navText: {
      fontSize: fs(12),
      color:
        mobileColors.muted,
    },

    navActiveText: {
      fontSize: fs(12),
      color:
        mobileColors.primary,
      fontWeight: '700',
    },

    navIndicator: {
      width: s(38),
      height: 3,
      borderRadius: 2,
      backgroundColor:
        mobileColors.primary,
      marginTop: 2,
    },
  });
