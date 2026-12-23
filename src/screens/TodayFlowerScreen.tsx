import { Ionicons } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import { useMemo } from 'react';
import {
  ImageSourcePropType,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

import { MandalaBloom3D } from '../components/MandalaBloom3D/MandalaBloom3D';
import { ScreenContainer } from '../components/layout/ScreenContainer';
import { useResponsiveLayout } from '../styles/responsive';
import { getPatternById, patternCatalog } from '../data/patternCatalog';
import type { SavedArtwork } from '../storage/savedArtworkStore';
import { buildTodayFlower } from '../utils/todayFlower';


const fallbackFlowerImage =
  require(
    '../../assets/homepage/flower1.png',
  ) as ImageSourcePropType;


type TodayFlowerScreenProps = {
  artwork: SavedArtwork;
  onViewDetail: () => void;
  onHome: () => void;
};


type ArtworkVisualKind =
  | 'actual'
  | 'pattern'
  | 'fallback';


type ArtworkVisual = {
  source: ImageSourcePropType;
  kind: ArtworkVisualKind;
  tintColor?: string;
};


function getArtworkVisual(
  artwork: SavedArtwork,
): ArtworkVisual {
  /**
   * 第一优先级：
   * 真正保存下来的作品预览。
   *
   * iOS PencilKit：
   * 实际完成的上色作品。
   *
   * 纸质作品：
   * 上传并校正后的实际作品。
   */
  if (artwork.previewBase64) {
    return {
      source: {
        uri:
          `data:image/png;base64,${artwork.previewBase64}`,
      },

      kind: 'actual',
    };
  }


  /**
   * 第二优先级：
   * Web 没有 PencilKit 真正笔迹。
   *
   * 因此使用这一次真正选择的
   * 曼陀罗底稿，
   * 而不是固定 flower1。
   */
  const patternId =
    artwork.pattern?.id ??
    artwork.creationSession
      ?.selectedPattern?.id;


  const patternName =
    artwork.pattern?.name ??
    artwork.creationSession
      ?.selectedPattern?.name;


  let catalogPattern =
    patternId
      ? getPatternById(
          patternId,
        )
      : null;


  /**
   * 兼容一部分旧作品：
   * 老数据可能只有图案名称，
   * 没有可靠 id。
   */
  if (
    !catalogPattern &&
    patternName
  ) {
    catalogPattern =
      patternCatalog.find(
        (item) =>
          item.name ===
          patternName,
      ) ?? null;
  }


  if (catalogPattern) {
    return {
      source:
        catalogPattern.asset as
          ImageSourcePropType,

      kind: 'pattern',

      tintColor:
        artwork.pattern
          ?.draftColor ??
        artwork.creationSession
          ?.selectedPattern
          ?.draftColor,
    };
  }


  /**
   * 最后一层兼容：
   * 非常老的作品既没有 preview，
   * 也没有可识别的 pattern。
   */
  return {
    source:
      fallbackFlowerImage,

    kind:
      'fallback',
  };
}


export function TodayFlowerScreen({
  artwork,
  onViewDetail,
  onHome,
}: TodayFlowerScreenProps) {
  const session =
    artwork.creationSession;


  const flower =
    useMemo(() => {
      if (
        session?.todayFlower
      ) {
        return (
          session.todayFlower
        );
      }

      return session
        ? buildTodayFlower(
            session,
            artwork.updatedAt,
          )
        : null;
    }, [
      artwork.updatedAt,
      session,
    ]);


  const moodAfter =
    session?.moodAfter;

  const hasAfterMood = Boolean(moodAfter && !moodAfter.skipped && moodAfter.label);
  const recordedColors = artwork.analysis.color?.palette ?? [];


  const moodLabel =
    moodAfter &&
    !moodAfter.skipped &&
    moodAfter.label
      ? moodAfter.label
      : '未记录';


  const accentColor =
    flower?.accentColor ??
    '#18B7AA';


  const isPaperArtwork =
    session?.creationMode ===
    'paper';


  const artworkName =
    isPaperArtwork
      ? '纸质曼陀罗'
      : artwork.pattern
          ?.name ??
        artwork.title;


  const artworkVisual =
    useMemo(
      () =>
        getArtworkVisual(
          artwork,
        ),
      [artwork],
    );


  const layout = useResponsiveLayout();

  const contentWidth =
    Math.min(layout.width, layout.contentMaxWidth) -
    layout.contentPadding * 2;

  const bloomSize = Math.min(
    layout.isTablet ? 420 : 350,
    contentWidth,
  );

  return (
    <ScreenContainer horizontalPadding={false} backgroundColor="#FAFBFB">
      <StatusBar
        style="dark"
      />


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
          style={
            styles.topBar
          }
        >
          <View
            style={
              styles.topSpacer
            }
          />


          <View
            style={
              styles.savedPill
            }
          >
            <Ionicons
              name="checkmark-circle"
              size={17}
              color="#18B7AA"
            />

            <Text
              style={
                styles.savedPillText
              }
            >
              已收藏到花园
            </Text>
          </View>


          <TouchableOpacity
            style={
              styles.closeButton
            }
            onPress={
              onHome
            }
            activeOpacity={
              0.75
            }
          >
            <Ionicons
              name="close"
              size={27}
              color="#607D8B"
            />
          </TouchableOpacity>
        </View>


        <View
          style={
            styles.headingWrap
          }
        >
          <Text
            style={
              styles.eyebrow
            }
          >
            TODAY&apos;S FLOWER
          </Text>


          <Text
            style={
              styles.title
            }
          >
            今日花已盛开
          </Text>


          <Text
            style={
              styles.subtitle
            }
          >
            {isPaperArtwork
              ? '这幅纸质作品已经被好好收进花园'
              : '这次创作已经成为花园里的一朵新花'}
          </Text>
        </View>


        {/*
         * 这里开始是真正的 3D 曼陀罗花。
         *
         * Web：
         * 使用 MandalaBloom3D.web.tsx，
         * 运行 Three.js / React Three Fiber。
         *
         * iOS / Android：
         * 使用原生 GL 绘制花苞与绽放，
         * 结束时显示这件作品的真实预览。
         */}
        <View
          style={
            styles.flowerStage
          }
        >
          <MandalaBloom3D
            artworkSource={
              artworkVisual.source
            }

            artworkTintColor={
              artworkVisual.tintColor
            }

            accentColor={
              accentColor
            }

            petalColors={
              artwork.analysis.color?.palette
                .slice(0, 5)
                .map((item) => item.color)
            }

            size={bloomSize}

            autoPlay
          />
        </View>


        <View
          style={
            styles.flowerCard
          }
        >
          <View
            style={
              styles.cardTitleRow
            }
          >
            <View
              style={[
                styles.flowerIconWrap,

                {
                  backgroundColor:
                    `${accentColor}18`,
                },
              ]}
            >
              <Ionicons
                name="flower-outline"
                size={22}
                color={
                  accentColor
                }
              />
            </View>


            <View
              style={
                styles.cardTitleCopy
              }
            >
              <Text
                style={
                  styles.flowerTitle
                }
              >
                {flower?.title ??
                  '今日之花'}
              </Text>


              <Text
                style={
                  styles.patternName
                }
              >
                {artworkName}
              </Text>
            </View>
          </View>


          <Text style={styles.flowerMessage}>
            {hasAfterMood ? flower?.message : `你完成了「${artworkName}」。这件作品和创作时的记录已保存在花园里。`}
          </Text>


          <View
            style={
              styles.keywordRow
            }
          >
            {(
              flower?.keywords ??
              ['今日创作']
            ).map(
              (
                keyword,
              ) => (
                <View
                  key={
                    keyword
                  }
                  style={
                    styles.keywordPill
                  }
                >
                  <Text
                    style={
                      styles.keywordText
                    }
                  >
                    {keyword}
                  </Text>
                </View>
              ),
            )}
          </View>

          {recordedColors.length > 0 ? (
            <View style={styles.colorSummary}>
              <Text style={styles.colorSummaryLabel}>这次用过的颜色</Text>
              <View style={styles.colorSummarySwatches}>
                {recordedColors.map(({ color }) => (
                  <View key={color} style={[styles.colorSummarySwatch, { backgroundColor: color }]} />
                ))}
              </View>
            </View>
          ) : null}


          {hasAfterMood ? <View
            style={
              styles.stateRow
            }
          >
            <View
              style={
                styles.stateItem
              }
            >
              <Text
                style={
                  styles.stateLabel
                }
              >
                创作后状态
              </Text>


              <Text
                style={
                  styles.stateValue
                }
              >
                {moodLabel}
              </Text>
            </View>


            <View
              style={
                styles.stateDivider
              }
            />


            <View
              style={
                styles.stateItem
              }
            >
              <Text
                style={
                  styles.stateLabel
                }
              >
                感受强度
              </Text>


              <Text
                style={
                  styles.stateValue
                }
              >
                {moodAfter
                  ?.intensity
                  ? `${moodAfter.intensity}/5`
                  : '未记录'}
              </Text>
            </View>
          </View> : null}
        </View>


        {Platform.OS ===
          'web' &&
        artworkVisual.kind !==
          'actual' ? (
          <View
            style={
              styles.webNote
            }
          >
            <Ionicons
              name="information-circle-outline"
              size={18}
              color="#78909C"
            />


            <Text
              style={
                styles.webNoteText
              }
            >
              {artworkVisual.kind ===
              'pattern'
                ? `Web 模拟创作没有真实 PencilKit 笔迹，因此当前 3D 花使用的是本次选择的「${artworkName}」作为纹理；在 iPhone / iPad 完成实际绘画以后，3D 花会使用真正完成的作品。`
                : '这是一份旧作品，目前没有保存作品预览或可识别的图案信息，因此暂时使用示意图案生成 3D 花。'}
            </Text>
          </View>
        ) : null}


        <TouchableOpacity
          style={
            styles.primaryButton
          }
          onPress={
            onViewDetail
          }
          activeOpacity={
            0.84
          }
        >
          <Text
            style={
              styles.primaryButtonText
            }
          >
            查看作品详情
          </Text>


          <Ionicons
            name="arrow-forward"
            size={20}
            color="#FFFFFF"
          />
        </TouchableOpacity>


        <TouchableOpacity
          style={
            styles.secondaryButton
          }
          onPress={
            onHome
          }
          activeOpacity={
            0.78
          }
        >
          <Text
            style={
              styles.secondaryButtonText
            }
          >
            先回首页
          </Text>
        </TouchableOpacity>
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
      width:
        '100%',

      maxWidth:
        760,

      alignSelf:
        'center',

      paddingHorizontal:
        24,

      paddingTop:
        18,

      paddingBottom:
        42,
    },


    topBar: {
      minHeight:
        52,

      flexDirection:
        'row',

      alignItems:
        'center',

      justifyContent:
        'space-between',
    },


    topSpacer: {
      width:
        46,
    },


    savedPill: {
      minHeight:
        34,

      flexDirection:
        'row',

      alignItems:
        'center',

      gap:
        6,

      paddingHorizontal:
        12,

      borderRadius:
        17,

      backgroundColor:
        '#EAF9F7',
    },


    savedPillText: {
      color:
        '#168D84',

      fontSize:
        13,

      fontWeight:
        '700',
    },


    closeButton: {
      width:
        46,

      height:
        46,

      alignItems:
        'center',

      justifyContent:
        'center',
    },


    headingWrap: {
      marginTop:
        10,

      alignItems:
        'center',
    },


    eyebrow: {
      color:
        '#18B7AA',

      fontSize:
        11,

      letterSpacing:
        2,

      fontWeight:
        '800',
    },


    title: {
      marginTop:
        8,

      color:
        '#263238',

      fontSize:
        26,

      fontWeight:
        '800',
    },


    subtitle: {
      marginTop:
        7,

      color:
        '#78909C',

      fontSize:
        14,

      lineHeight:
        21,

      textAlign:
        'center',
    },


    flowerStage: {
      minHeight:
        390,

      marginTop:
        4,

      alignItems:
        'center',

      justifyContent:
        'center',
    },


    flowerCard: {
      borderRadius:
        24,

      backgroundColor:
        '#FFFFFF',

      paddingHorizontal:
        22,

      paddingVertical:
        22,

      borderWidth:
        1,

      borderColor:
        '#E7ECEE',
    },


    cardTitleRow: {
      flexDirection:
        'row',

      alignItems:
        'center',
    },


    flowerIconWrap: {
      width:
        46,

      height:
        46,

      borderRadius:
        23,

      alignItems:
        'center',

      justifyContent:
        'center',
    },


    cardTitleCopy: {
      flex:
        1,

      marginLeft:
        12,
    },


    flowerTitle: {
      color:
        '#263238',

      fontSize:
        22,

      fontWeight:
        '800',
    },


    patternName: {
      marginTop:
        3,

      color:
        '#90A4AE',

      fontSize:
        13,
    },


    flowerMessage: {
      marginTop:
        17,

      color:
        '#54656D',

      fontSize:
        15,

      lineHeight:
        25,
    },


    keywordRow: {
      marginTop:
        16,

      flexDirection:
        'row',

      flexWrap:
        'wrap',

      gap:
        8,
    },


    keywordPill: {
      borderRadius:
        15,

      backgroundColor:
        '#F0FAF9',

      paddingHorizontal:
        11,

      paddingVertical:
        6,
    },


    keywordText: {
      color:
        '#168D84',

      fontSize:
        12,

      fontWeight:
        '700',
    },

    colorSummary: {
      marginTop: 16,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    colorSummaryLabel: { fontSize: 13, color: '#607D8B' },
    colorSummarySwatches: { flexDirection: 'row', gap: 7 },
    colorSummarySwatch: { width: 19, height: 19, borderRadius: 10 },


    stateRow: {
      marginTop:
        18,

      borderRadius:
        16,

      backgroundColor:
        '#F7FAFA',

      paddingHorizontal:
        14,

      paddingVertical:
        14,

      flexDirection:
        'row',

      alignItems:
        'center',
    },


    stateItem: {
      flex:
        1,

      alignItems:
        'center',
    },


    stateDivider: {
      width:
        1,

      height:
        34,

      backgroundColor:
        '#DCE4E6',
    },


    stateLabel: {
      color:
        '#90A4AE',

      fontSize:
        12,
    },


    stateValue: {
      marginTop:
        4,

      color:
        '#34454D',

      fontSize:
        16,

      fontWeight:
        '800',
    },


    webNote: {
      marginTop:
        14,

      borderRadius:
        15,

      backgroundColor:
        '#F5F8F9',

      paddingHorizontal:
        14,

      paddingVertical:
        12,

      flexDirection:
        'row',

      alignItems:
        'flex-start',

      gap:
        8,
    },


    webNoteText: {
      flex:
        1,

      color:
        '#78909C',

      fontSize:
        12,

      lineHeight:
        19,
    },


    primaryButton: {
      marginTop:
        20,

      minHeight:
        54,

      borderRadius:
        27,

      backgroundColor:
        '#18B7AA',

      flexDirection:
        'row',

      alignItems:
        'center',

      justifyContent:
        'center',

      gap:
        8,
    },


    primaryButtonText: {
      color:
        '#FFFFFF',

      fontSize:
        16,

      fontWeight:
        '800',
    },


    secondaryButton: {
      minHeight:
        48,

      marginTop:
        8,

      alignItems:
        'center',

      justifyContent:
        'center',
    },


    secondaryButtonText: {
      color:
        '#78909C',

      fontSize:
        14,

      fontWeight:
        '700',
    },
  });
