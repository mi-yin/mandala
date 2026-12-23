import { Ionicons } from '@expo/vector-icons';
import { MandalaBloom3D } from '../components/MandalaBloom3D/MandalaBloom3D';
import { useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { ScreenContainer } from '../components/layout/ScreenContainer';
import { useResponsiveLayout } from '../styles/responsive';
import {
  getArtworkDateLabel,
  updateSavedArtworkFavorite,
  type SavedArtwork,
  type SavedArtworkColorGroupKey,
} from '../storage/savedArtworkStore';
import type { CreationSession } from '../types/creationSession';
import { getArtworkVisual } from '../utils/artworkVisual';
import { shareArtworkPreview } from '../utils/shareArtworkPreview';

type ArtworkDetailScreenProps = {
  artwork: SavedArtwork;

  onBack: () => void;

  /**
   * 修改当前这件作品自己的隐私状态。
   */
  onPrivacyChange: (
    privacy:
      CreationSession['artworkPrivacy']
  ) => Promise<void>;

  /**
   * 由 App 层真正执行作品删除。
   * 删除失败时应抛出错误。
   */
  onDelete: () => Promise<void>;
};

const colorGroupLabels: Record<SavedArtworkColorGroupKey, string> = {
  warm: '暖色系',
  cool: '冷色系',
  soft: '柔和色系',
  greenBlue: '绿蓝色系',
  neutral: '中性色系',
};

function getArtworkTitle(artwork: SavedArtwork) {
  if (artwork.creationSession?.creationMode === 'paper') {
    return '纸质曼陀罗';
  }
  return artwork.pattern?.name ?? artwork.analysis.flowerLanguage?.title ?? artwork.title;
}

function formatDuration(durationSeconds: number | null) {
  if (typeof durationSeconds !== 'number') {
    return '待记录';
  }

  if (durationSeconds < 60) {
    return `${Math.max(1, durationSeconds)} 秒`;
  }

  const minutes = Math.floor(durationSeconds / 60);
  const seconds = durationSeconds % 60;
  return seconds > 0 ? `${minutes}分${seconds}秒` : `${minutes} 分钟`;
}

function formatColorCount(value: number | null) {
  return typeof value === 'number' ? `${value} 种` : '待分析';
}

function getBeforeMoodText(session: CreationSession | null) {
  const text = session?.moodBefore?.text.trim();
  return text || '未记录';
}

function getAfterMoodText(session: CreationSession | null) {
  const moodAfter = session?.moodAfter;
  if (!moodAfter || moodAfter.skipped || !moodAfter.label) {
    return '未记录';
  }
  return moodAfter.label;
}

function getMoodChangeSummary(session: CreationSession | null) {
  const before = session?.moodBefore;
  const after = session?.moodAfter;

  if (!after || after.skipped || !after.label) {
    return '本次没有记录创作后状态，因此不对前后变化做推断。';
  }

  const beforeText = before?.text.trim();
  const tags = before?.tags ?? [];
  const afterLabel = after.label;

  if (tags.some((tag) => tag === '需要平静' || tag === '减压') && (afterLabel === '平静' || afterLabel === '放松')) {
    return `开始前的记录带有紧张或减压需求，创作后你选择了“${afterLabel}”。从这次自评看，状态呈现出更平稳的变化。`;
  }

  if (tags.includes('恢复能量') && (afterLabel === '开心' || afterLabel === '有力量')) {
    return `开始前的记录带有疲惫或恢复需求，创作后你选择了“${afterLabel}”。这次自评显示你的主观状态出现了变化。`;
  }

  if (beforeText) {
    return `开始前你记录了“${beforeText}”，创作后选择“${afterLabel}”。这里展示的是你两次自评的对照，不代表心理诊断。`;
  }

  return `创作后你记录的状态是“${afterLabel}”。本次没有可用于对照的创作前文字记录。`;
}

function SectionTitle({ icon, title }: { icon: keyof typeof Ionicons.glyphMap; title: string }) {
  return (
    <View style={styles.sectionTitleRow}>
      <View style={styles.sectionIconWrap}>
        <Ionicons name={icon} size={18} color="#18B7AA" />
      </View>
      <Text style={styles.sectionTitle}>{title}</Text>
    </View>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.metricCard}>
      <Text style={styles.metricLabel}>{label}</Text>
      <Text style={styles.metricValue} numberOfLines={2}>
        {value}
      </Text>
    </View>
  );
}

export function ArtworkDetailScreen({
  artwork,
  onBack,
  onPrivacyChange,
  onDelete,
}: ArtworkDetailScreenProps) {
  const layout = useResponsiveLayout();

  const contentWidth =
    Math.min(layout.width, layout.contentMaxWidth) -
    layout.contentPadding * 2;

  const bloomSize = Math.min(
    layout.isTablet && layout.isLandscape ? 380 : 350,
    contentWidth,
  );

  const colorAnalysis = artwork.analysis.color;
  const language = artwork.analysis.flowerLanguage;
  const report = artwork.analysis.report;
  const session = artwork.creationSession;
  const moodAfter = session?.moodAfter;
  const todayFlower = session?.todayFlower;
  const afterMoodText = getAfterMoodText(session);
  const dominantGroup = colorAnalysis?.dominantGroup ?? null;
  const isPaperArtwork = session?.creationMode === 'paper';
  const artworkVisual = getArtworkVisual(artwork);

  const [isFavorite, setIsFavorite] =
    useState(
      artwork.isFavorite === true,
    );

  const [
    isFavoriteSaving,
    setIsFavoriteSaving,
  ] = useState(false);

  const toggleFavorite = async () => {
    if (isFavoriteSaving) {
      return;
    }

    const nextFavorite =
      !isFavorite;

    // 先更新界面，让操作立即有反馈。
    setIsFavorite(nextFavorite);
    setIsFavoriteSaving(true);

    try {
      const updated =
        await updateSavedArtworkFavorite(
          artwork.id,
          nextFavorite,
        );

      if (!updated) {
        // 保存失败时恢复原状态。
        setIsFavorite(
          !nextFavorite,
        );
      }
    } catch {
      setIsFavorite(
        !nextFavorite,
      );
    } finally {
      setIsFavoriteSaving(false);
    }
  };

  const [
    artworkPrivacy,
    setArtworkPrivacy,
  ] = useState<
    CreationSession['artworkPrivacy']
  >(
    artwork.artworkPrivacy ??
    artwork.creationSession
      ?.artworkPrivacy ??
    'private'
  );


  const [
    isPrivacySaving,
    setIsPrivacySaving,
  ] = useState(false);


  const [
    privacyNotice,
    setPrivacyNotice,
  ] = useState<
    string | null
  >(null);


  const [
    isSharing,
    setIsSharing,
  ] = useState(false);

  const [
    shareNotice,
    setShareNotice,
  ] = useState<string | null>(
    null,
  );

  const handleShare =
    async () => {
      if (isSharing) {
        return;
      }


      if (
        artworkPrivacy !==
        'shareable'
      ) {
        setShareNotice(
          '当前作品设置为“仅自己”。如需分享，请先在下方“作品管理”中改为“可分享”。'
        );

        return;
      }


      /*
       * 注意：
       * artworkVisual 可能只是
       * Web 的图案兜底。
       *
       * 分享功能只允许真实
       * previewBase64。
       */
      const realPreview =
        artwork.previewBase64
          ?.trim();

      if (!realPreview) {
        setShareNotice(
          '当前作品来自 Web 流程预览，没有真实绘画成品，因此暂时无法导出。iOS PencilKit 完成真实绘画并保存后即可正常分享。',
        );

        return;
      }

      setShareNotice(null);

      setIsSharing(true);

      try {
        const result =
          await shareArtworkPreview({
            base64:
              realPreview,

            artworkId:
              artwork.id,

            title:
              getArtworkTitle(
                artwork,
              ),
          });

        if (
          result ===
          'downloaded'
        ) {
          setShareNotice(
            '作品已导出，浏览器已经开始下载这幅作品的图片。',
          );
        }
      } catch {
        setShareNotice(
          '分享失败，暂时无法分享或导出这幅作品，请稍后重试。',
        );
      } finally {
        setIsSharing(
          false,
        );
      }
    };


  const handlePrivacyChange =
    async (
      nextPrivacy:
        CreationSession[
          'artworkPrivacy'
        ]
    ) => {

      if (
        isPrivacySaving ||
        nextPrivacy ===
          artworkPrivacy
      ) {
        return;
      }


      setIsPrivacySaving(
        true
      );

      setPrivacyNotice(
        null
      );


      try {

        await onPrivacyChange(
          nextPrivacy
        );


        setArtworkPrivacy(
          nextPrivacy
        );


        setShareNotice(
          null
        );


        if (
          nextPrivacy ===
          'shareable'
        ) {

          setPrivacyNotice(
            '已设为“可分享”。只有你主动点击分享时才会导出，不会自动公开。'
          );

        } else {

          setPrivacyNotice(
            '已设为“仅自己”。当前作品的分享入口已受到限制。'
          );
        }

      } catch {

        setPrivacyNotice(
          '隐私设置保存失败，作品仍保持原来的状态，请稍后重试。'
        );

      } finally {

        setIsPrivacySaving(
          false
        );
      }
    };


  const [
    showDeleteConfirm,
    setShowDeleteConfirm,
  ] = useState(false);


  const [
    isDeleting,
    setIsDeleting,
  ] = useState(false);


  const [
    deleteNotice,
    setDeleteNotice,
  ] = useState<
    string | null
  >(null);


  const handleDelete =
    async () => {
      if (isDeleting) {
        return;
      }


      setIsDeleting(true);

      setDeleteNotice(null);


      try {
        /*
         * 真正的数据删除由 App /
         * savedArtworkStore 完成。
         *
         * 成功后页面会被 App 卸载，
         * 所以这里不显示假成功提示。
         */
        await onDelete();
      } catch {
        setDeleteNotice(
          '作品删除失败，本地数据可能仍然存在。请稍后重试。'
        );

        setIsDeleting(false);
      }
    };


  return (
    <ScreenContainer horizontalPadding={false} backgroundColor="#FAFBFB">
      <ScrollView
        contentContainerStyle={[
          styles.content,
          {
            maxWidth: undefined,
            paddingHorizontal: layout.contentPadding,
            paddingTop: layout.isTablet ? 14 : 16,
          },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.topBar}>
          <TouchableOpacity style={styles.iconButton} onPress={onBack} activeOpacity={0.75}>
            <Ionicons name="chevron-back" size={24} color="#263238" />
          </TouchableOpacity>
          <Text style={styles.title}>作品详情</Text>
          <View style={styles.topActions}>
            <TouchableOpacity
              style={[
                styles.iconButton,
                isFavorite &&
                  styles.favoriteButtonActive,
              ]}
              onPress={() => {
                void toggleFavorite();
              }}
              activeOpacity={0.75}
              disabled={
                isFavoriteSaving
              }
              accessibilityLabel={
                isFavorite
                  ? '取消收藏'
                  : '收藏作品'
              }
            >
              <Ionicons
                name={
                  isFavorite
                    ? 'heart'
                    : 'heart-outline'
                }
                size={24}
                color={
                  isFavorite
                    ? '#18B7AA'
                    : '#263238'
                }
              />
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.iconButton}
              activeOpacity={0.75}
              onPress={() => {
                void handleShare();
              }}
              disabled={
                isSharing
              }
              accessibilityLabel="分享作品"
            >
              <Ionicons
                name={
                  isSharing
                    ? 'hourglass-outline'
                    : 'share-outline'
                }
                size={24}
                color={
                  isSharing
                    ? '#90A4AE'
                    : '#263238'
                }
              />
            </TouchableOpacity>
          </View>
        </View>

        {shareNotice ? (
          <View
            style={
              styles.shareNotice
            }
          >
            <Ionicons
              name="information-circle-outline"
              size={21}
              color="#168D84"
            />

            <Text
              style={
                styles.shareNoticeText
              }
            >
              {shareNotice}
            </Text>

            <TouchableOpacity
              style={
                styles.shareNoticeClose
              }
              onPress={() =>
                setShareNotice(null)
              }
              activeOpacity={0.7}
              accessibilityLabel="关闭提示"
            >
              <Ionicons
                name="close"
                size={20}
                color="#607D8B"
              />
            </TouchableOpacity>
          </View>
        ) : null}

        <View style={styles.heroWrap}>
          {artworkVisual.source ? (
            <MandalaBloom3D
              artworkSource={
                artworkVisual.source
              }
              artworkTintColor={
                artworkVisual.tintColor
              }
              accentColor={
                todayFlower
                  ?.accentColor ??
                '#18B7AA'
              }
              size={bloomSize}
              autoPlay
            />
          ) : (
            <View style={styles.previewFallback}>
              <Ionicons
                name="image-outline"
                size={32}
                color="#18B7AA"
              />
              <Text
                style={
                  styles.previewFallbackText
                }
              >
                当前作品暂无可用预览
              </Text>
            </View>
          )}
        </View>

        <View style={styles.summaryCard}>
          <View style={styles.summaryMain}>
            <Text style={styles.artworkTitle} numberOfLines={1}>
              {getArtworkTitle(artwork)}
            </Text>
            <Text style={styles.dateText}>{getArtworkDateLabel(artwork.createdAt)}</Text>
          </View>
          <View style={[styles.moodPill, afterMoodText === '未记录' && styles.moodPillMuted]}>
            <Text style={[styles.moodPillText, afterMoodText === '未记录' && styles.moodPillTextMuted]}>
              {afterMoodText}
            </Text>
          </View>
        </View>

        {todayFlower ? (
          <View style={styles.todayFlowerCard}>
            <View style={styles.todayFlowerHeader}>
              <View style={[styles.todayFlowerIcon, { backgroundColor: `${todayFlower.accentColor}18` }]}>
                <Ionicons name="flower-outline" size={22} color={todayFlower.accentColor} />
              </View>
              <View style={styles.todayFlowerTitleWrap}>
                <Text style={styles.todayFlowerLabel}>今日花</Text>
                <Text style={styles.todayFlowerTitle}>{todayFlower.title}</Text>
              </View>
            </View>
            <Text style={styles.todayFlowerMessage}>{todayFlower.message}</Text>
            <View style={styles.todayFlowerKeywordRow}>
              {todayFlower.keywords.map((keyword) => (
                <View key={keyword} style={styles.todayFlowerKeyword}>
                  <Text style={styles.todayFlowerKeywordText}>{keyword}</Text>
                </View>
              ))}
            </View>
          </View>
        ) : null}

        <View style={styles.card}>
          <SectionTitle icon="swap-horizontal-outline" title="状态前后对照" />
          <View style={styles.moodCompareRow}>
            <View style={styles.moodCompareCard}>
              <Text style={styles.moodCompareLabel}>创作前</Text>
              <Text style={styles.moodCompareValue}>{getBeforeMoodText(session)}</Text>
              {session?.moodBefore?.tags?.length ? (
                <View style={styles.tagRow}>
                  {session.moodBefore.tags.slice(0, 2).map((tag) => (
                    <View key={tag} style={styles.softTag}>
                      <Text style={styles.softTagText}>{tag}</Text>
                    </View>
                  ))}
                </View>
              ) : null}
            </View>

            <View style={styles.arrowWrap}>
              <Ionicons name="arrow-forward" size={22} color="#18B7AA" />
            </View>

            <View style={[styles.moodCompareCard, styles.moodCompareCardAfter]}>
              <Text style={styles.moodCompareLabel}>创作后</Text>
              <Text style={styles.moodCompareValue}>{afterMoodText}</Text>
              {moodAfter?.intensity ? (
                <Text style={styles.intensityText}>感受强度 {moodAfter.intensity}/5</Text>
              ) : null}
            </View>
          </View>

          {moodAfter?.text.trim() ? (
            <View style={styles.afterNoteCard}>
              <Ionicons name="chatbubble-ellipses-outline" size={18} color="#18B7AA" />
              <Text style={styles.afterNoteText}>{moodAfter.text.trim()}</Text>
            </View>
          ) : null}

          <View style={styles.changeSummaryBox}>
            <Text style={styles.changeSummaryLabel}>本次记录</Text>
            <Text style={styles.changeSummaryText}>{getMoodChangeSummary(session)}</Text>
          </View>
        </View>

        <View style={styles.card}>
          <SectionTitle icon="analytics-outline" title="创作数据" />
          <View style={styles.metricGrid}>
            <Metric
              label={isPaperArtwork ? '作品来源' : '所选图案'}
              value={isPaperArtwork ? '纸质作品上传' : artwork.pattern?.name ?? '未记录'}
            />
            <Metric label="创作时长" value={formatDuration(report.durationSeconds)} />
            <Metric label="色彩数量" value={formatColorCount(report.colorCount)} />
            <Metric label="主色系" value={dominantGroup ? colorGroupLabels[dominantGroup] : '待分析'} />
          </View>
        </View>

        <View style={styles.card}>
          <SectionTitle icon="color-palette-outline" title="色彩记录" />
          {colorAnalysis ? (
            <>
              <View style={styles.dominantColorRow}>
                <View style={[styles.dominantSwatch, { backgroundColor: colorAnalysis.dominantColor }]} />
                <View style={styles.dominantColorCopy}>
                  <Text style={styles.dominantColorLabel}>主要色彩</Text>
                  <Text style={styles.dominantColorValue}>
                    {colorGroupLabels[colorAnalysis.dominantGroup]} · {colorAnalysis.dominantColor.toUpperCase()}
                  </Text>
                </View>
              </View>
              {colorAnalysis.palette.length ? (
                <View style={styles.paletteWrap}>
                  {colorAnalysis.palette.map((item, index) => (
                    <View key={`${item.color}-${index}`} style={styles.paletteItem}>
                      <View style={[styles.paletteSwatch, { backgroundColor: item.color }]} />
                      <Text style={styles.paletteWeight}>{Math.round(item.weight * 100)}%</Text>
                    </View>
                  ))}
                </View>
              ) : null}
            </>
          ) : (
            <View style={styles.emptyAnalysisBox}>
              <Ionicons name="information-circle-outline" size={20} color="#78909C" />
              <Text style={styles.emptyAnalysisText}>
                {isPaperArtwork
                  ? '当前纸质作品暂未进行图像色彩分析，后续会接入纸质作品的颜色提取与报告。'
                  : '这件作品没有可用的笔迹颜色记录。新完成的绘画作品会在这里显示使用过的颜色。'}
              </Text>
            </View>
          )}
        </View>

        <View style={styles.card}>
          <SectionTitle icon="leaf-outline" title="色彩花语" />
          <Text style={styles.descriptionText}>
            {language?.text ??
              (isPaperArtwork
                ? '纸质作品的色彩花语会在图像色彩分析功能接入后生成。'
                : '当前作品还没有可用于生成色彩花语的真实色彩数据。')}
          </Text>
          <Text style={styles.disclaimerText}>色彩花语是基于作品色彩规则生成的创作提示，不代表心理或医学诊断。</Text>
        </View>

        <View
          style={[
            styles.card,
            styles.managementCard,
          ]}
        >
          <SectionTitle
            icon="settings-outline"
            title="作品管理"
          />


          <View
            style={
              styles.privacyPanel
            }
          >
            <View
              style={
                styles.privacyHeader
              }
            >
              <View
                style={
                  styles.privacyHeaderIcon
                }
              >
                <Ionicons
                  name="shield-checkmark-outline"
                  size={20}
                  color="#18B7AA"
                />
              </View>


              <View
                style={
                  styles.privacyHeaderCopy
                }
              >
                <Text
                  style={
                    styles.privacyTitle
                  }
                >
                  作品隐私
                </Text>

                <Text
                  style={
                    styles.privacyDesc
                  }
                >
                  只修改当前作品，不影响新作品的默认隐私
                </Text>
              </View>
            </View>


            <View
              style={
                styles.privacyOptions
              }
            >
              <TouchableOpacity
                style={[
                  styles.privacyOption,

                  artworkPrivacy ===
                    'private' &&
                    styles.privacyOptionSelected,
                ]}
                disabled={
                  isPrivacySaving
                }
                activeOpacity={0.8}
                onPress={() => {
                  void handlePrivacyChange(
                    'private'
                  );
                }}
              >
                <Ionicons
                  name="lock-closed-outline"
                  size={21}
                  color={
                    artworkPrivacy ===
                    'private'
                      ? '#18B7AA'
                      : '#78909C'
                  }
                />

                <View
                  style={
                    styles.privacyOptionCopy
                  }
                >
                  <Text
                    style={[
                      styles.privacyOptionTitle,

                      artworkPrivacy ===
                        'private' &&
                        styles.privacyOptionTitleSelected,
                    ]}
                  >
                    仅自己
                  </Text>

                  <Text
                    style={
                      styles.privacyOptionDesc
                    }
                  >
                    限制当前作品的分享
                  </Text>
                </View>

                {
                  artworkPrivacy ===
                    'private'
                    ? (
                      <Ionicons
                        name="checkmark-circle"
                        size={21}
                        color="#18B7AA"
                      />
                    )
                    : null
                }
              </TouchableOpacity>


              <TouchableOpacity
                style={[
                  styles.privacyOption,

                  artworkPrivacy ===
                    'shareable' &&
                    styles.privacyOptionSelected,
                ]}
                disabled={
                  isPrivacySaving
                }
                activeOpacity={0.8}
                onPress={() => {
                  void handlePrivacyChange(
                    'shareable'
                  );
                }}
              >
                <Ionicons
                  name="share-social-outline"
                  size={21}
                  color={
                    artworkPrivacy ===
                      'shareable'
                      ? '#18B7AA'
                      : '#78909C'
                  }
                />

                <View
                  style={
                    styles.privacyOptionCopy
                  }
                >
                  <Text
                    style={[
                      styles.privacyOptionTitle,

                      artworkPrivacy ===
                        'shareable' &&
                        styles.privacyOptionTitleSelected,
                    ]}
                  >
                    可分享
                  </Text>

                  <Text
                    style={
                      styles.privacyOptionDesc
                    }
                  >
                    允许你主动导出或分享
                  </Text>
                </View>

                {
                  artworkPrivacy ===
                    'shareable'
                    ? (
                      <Ionicons
                        name="checkmark-circle"
                        size={21}
                        color="#18B7AA"
                      />
                    )
                    : null
                }
              </TouchableOpacity>
            </View>


            {
              isPrivacySaving
                ? (
                  <Text
                    style={
                      styles.privacySavingText
                    }
                  >
                    正在保存隐私设置…
                  </Text>
                )
                : null
            }


            {
              privacyNotice
                ? (
                  <View
                    style={
                      styles.privacyNotice
                    }
                  >
                    <Ionicons
                      name="information-circle-outline"
                      size={18}
                      color="#168D84"
                    />

                    <Text
                      style={
                        styles.privacyNoticeText
                      }
                    >
                      {privacyNotice}
                    </Text>
                  </View>
                )
                : null
            }


            <Text
              style={
                styles.privacyFootnote
              }
            >
              “可分享”不会自动上传、发布或公开作品，只会解除本机的分享限制。
            </Text>
          </View>


          <View
            style={
              styles.managementDivider
            }
          />


          {!showDeleteConfirm ? (
            <TouchableOpacity
              style={
                styles.deleteArtworkButton
              }
              activeOpacity={0.8}
              onPress={() => {
                setDeleteNotice(null);

                setShowDeleteConfirm(
                  true
                );
              }}
            >
              <Ionicons
                name="trash-outline"
                size={21}
                color="#C65C5C"
              />

              <Text
                style={
                  styles.deleteArtworkButtonText
                }
              >
                删除这件作品
              </Text>
            </TouchableOpacity>
          ) : (
            <View
              style={
                styles.deleteConfirmBox
              }
            >
              <View
                style={
                  styles.deleteWarningRow
                }
              >
                <Ionicons
                  name="warning-outline"
                  size={21}
                  color="#C98416"
                />

                <Text
                  style={
                    styles.deleteWarningText
                  }
                >
                  确认删除这件作品吗？作品图片、绘画数据、分析记录和收藏状态都会被删除，并且无法恢复。
                </Text>
              </View>


              {deleteNotice ? (
                <View
                  style={
                    styles.deleteNotice
                  }
                >
                  <Ionicons
                    name="alert-circle-outline"
                    size={19}
                    color="#C65C5C"
                  />

                  <Text
                    style={
                      styles.deleteNoticeText
                    }
                  >
                    {deleteNotice}
                  </Text>
                </View>
              ) : null}


              <View
                style={
                  styles.deleteActions
                }
              >
                <TouchableOpacity
                  style={[
                    styles.confirmDeleteButton,

                    isDeleting &&
                      styles.deleteButtonDisabled,
                  ]}
                  disabled={
                    isDeleting
                  }
                  activeOpacity={0.8}
                  onPress={() => {
                    void handleDelete();
                  }}
                >
                  <Text
                    style={
                      styles.confirmDeleteText
                    }
                  >
                    {
                      isDeleting
                        ? '正在删除…'
                        : '确认删除'
                    }
                  </Text>
                </TouchableOpacity>


                <TouchableOpacity
                  style={
                    styles.cancelDeleteButton
                  }
                  disabled={
                    isDeleting
                  }
                  activeOpacity={0.8}
                  onPress={() => {
                    setDeleteNotice(null);

                    setShowDeleteConfirm(
                      false
                    );
                  }}
                >
                  <Text
                    style={
                      styles.cancelDeleteText
                    }
                  >
                    取消
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          )}
        </View>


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
    alignSelf: 'center',
    paddingHorizontal: 24,
    paddingTop: 20,
    paddingBottom: 42,
  },
  topBar: {
    height: 58,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  iconButton: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },

  topActions: {
    flexDirection: 'row',
    alignItems: 'center',
  },

  favoriteButtonActive: {
    borderRadius: 24,
    backgroundColor: '#EAF9F7',
  },

  shareNotice: {
    minHeight: 56,
    borderRadius: 16,
    backgroundColor: '#EAF9F7',
    borderWidth: 1,
    borderColor: '#D4EFEC',
    paddingHorizontal: 15,
    paddingVertical: 12,
    marginBottom: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },

  shareNoticeText: {
    flex: 1,
    color: '#45656A',
    fontSize: 14,
    lineHeight: 21,
  },

  shareNoticeClose: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },

  title: {
    fontSize: 24,
    fontWeight: '800',
    color: '#263238',
  },
  heroWrap: {
    minHeight: 390,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 18,
    borderRadius: 24,
    backgroundColor: '#F8FCFB',
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#E4F0EE',
  },
  heroPattern: {
    width: '78%',
    maxWidth: 500,
    aspectRatio: 1,
    opacity: 0.32,
    position: 'absolute',
  },
  heroArtwork: {
    width: '82%',
    maxWidth: 530,
    aspectRatio: 1,
  },

  heroPatternFallback: {
    opacity: 0.9,
  },
  previewFallback: {
    position: 'absolute',
    left: 24,
    right: 24,
    bottom: 24,
    minHeight: 54,
    borderRadius: 16,
    backgroundColor: 'rgba(240,250,249,0.94)',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 9,
    paddingHorizontal: 16,
  },
  previewFallbackText: {
    color: '#607D8B',
    fontSize: 14,
    fontWeight: '600',
  },
  summaryCard: {
    minHeight: 96,
    borderRadius: 20,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 24,
    paddingVertical: 18,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#EEF2F3',
    marginBottom: 18,
  },
  summaryMain: {
    flex: 1,
    paddingRight: 14,
  },
  artworkTitle: {
    fontSize: 27,
    fontWeight: '800',
    color: '#263238',
  },
  dateText: {
    marginTop: 6,
    fontSize: 15,
    color: '#7D8A91',
  },
  moodPill: {
    minWidth: 76,
    minHeight: 40,
    borderRadius: 20,
    paddingHorizontal: 16,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#DDF6F3',
  },
  moodPillMuted: {
    backgroundColor: '#F0F3F4',
  },
  moodPillText: {
    fontSize: 16,
    fontWeight: '800',
    color: '#108F8A',
  },
  moodPillTextMuted: {
    color: '#78909C',
  },
  card: {
    borderRadius: 20,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 24,
    paddingVertical: 24,
    borderWidth: 1,
    borderColor: '#EEF2F3',
    marginBottom: 18,
  },
  todayFlowerCard: {
    borderRadius: 20,
    backgroundColor: '#F4FBFA',
    paddingHorizontal: 22,
    paddingVertical: 20,
    borderWidth: 1,
    borderColor: '#D8EFEC',
    marginBottom: 18,
  },
  todayFlowerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  todayFlowerIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  todayFlowerTitleWrap: {
    marginLeft: 12,
    flex: 1,
  },
  todayFlowerLabel: {
    color: '#78909C',
    fontSize: 12,
    fontWeight: '700',
  },
  todayFlowerTitle: {
    marginTop: 3,
    color: '#263238',
    fontSize: 20,
    fontWeight: '800',
  },
  todayFlowerMessage: {
    marginTop: 15,
    color: '#54656D',
    fontSize: 15,
    lineHeight: 24,
  },
  todayFlowerKeywordRow: {
    marginTop: 14,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 7,
  },
  todayFlowerKeyword: {
    borderRadius: 13,
    paddingHorizontal: 10,
    paddingVertical: 5,
    backgroundColor: '#FFFFFF',
  },
  todayFlowerKeywordText: {
    color: '#168D84',
    fontSize: 12,
    fontWeight: '700',
  },
  sectionTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 18,
    gap: 9,
  },
  sectionIconWrap: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#EAF9F7',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sectionTitle: {
    fontSize: 21,
    fontWeight: '800',
    color: '#263238',
  },
  moodCompareRow: {
    flexDirection: 'row',
    alignItems: 'stretch',
    gap: 10,
  },
  moodCompareCard: {
    flex: 1,
    minHeight: 130,
    borderRadius: 18,
    paddingHorizontal: 17,
    paddingVertical: 16,
    backgroundColor: '#F6F9FA',
    borderWidth: 1,
    borderColor: '#E7ECEE',
  },
  moodCompareCardAfter: {
    backgroundColor: '#F0FAF9',
    borderColor: '#D8EFEC',
  },
  moodCompareLabel: {
    color: '#78909C',
    fontSize: 13,
    fontWeight: '700',
  },
  moodCompareValue: {
    marginTop: 8,
    color: '#34454D',
    fontSize: 18,
    lineHeight: 27,
    fontWeight: '800',
  },
  arrowWrap: {
    width: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tagRow: {
    marginTop: 12,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  softTag: {
    borderRadius: 12,
    paddingHorizontal: 9,
    paddingVertical: 4,
    backgroundColor: '#EAF1F3',
  },
  softTagText: {
    color: '#607D8B',
    fontSize: 11,
    fontWeight: '600',
  },
  intensityText: {
    marginTop: 12,
    color: '#168D84',
    fontSize: 13,
    fontWeight: '700',
  },
  afterNoteCard: {
    marginTop: 14,
    borderRadius: 15,
    backgroundColor: '#FAFCFC',
    borderWidth: 1,
    borderColor: '#E7ECEE',
    paddingHorizontal: 15,
    paddingVertical: 13,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 9,
  },
  afterNoteText: {
    flex: 1,
    color: '#54656D',
    fontSize: 14,
    lineHeight: 21,
  },
  changeSummaryBox: {
    marginTop: 16,
    borderRadius: 16,
    backgroundColor: '#EAF9F7',
    paddingHorizontal: 17,
    paddingVertical: 15,
  },
  changeSummaryLabel: {
    color: '#168D84',
    fontSize: 12,
    fontWeight: '800',
  },
  changeSummaryText: {
    marginTop: 6,
    color: '#455A64',
    fontSize: 15,
    lineHeight: 24,
  },
  metricGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  metricCard: {
    flexGrow: 1,
    flexBasis: '46%',
    minHeight: 92,
    borderRadius: 16,
    backgroundColor: '#F7FAFA',
    paddingHorizontal: 16,
    paddingVertical: 14,
    justifyContent: 'center',
  },
  metricLabel: {
    color: '#7D8A91',
    fontSize: 13,
  },
  metricValue: {
    marginTop: 7,
    color: '#0F9DA0',
    fontSize: 18,
    lineHeight: 24,
    fontWeight: '800',
  },
  dominantColorRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  dominantSwatch: {
    width: 54,
    height: 54,
    borderRadius: 27,
    borderWidth: 3,
    borderColor: '#FFFFFF',
    shadowColor: '#78909C',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.16,
    shadowRadius: 6,
    elevation: 2,
  },
  dominantColorCopy: {
    marginLeft: 14,
    flex: 1,
  },
  dominantColorLabel: {
    color: '#90A4AE',
    fontSize: 12,
  },
  dominantColorValue: {
    marginTop: 4,
    color: '#34454D',
    fontSize: 17,
    fontWeight: '800',
  },
  paletteWrap: {
    marginTop: 18,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  paletteItem: {
    minWidth: 74,
    borderRadius: 14,
    backgroundColor: '#F7FAFA',
    paddingHorizontal: 10,
    paddingVertical: 10,
    alignItems: 'center',
  },
  paletteSwatch: {
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: 1,
    borderColor: '#E3E8EA',
  },
  paletteWeight: {
    marginTop: 6,
    color: '#607D8B',
    fontSize: 12,
    fontWeight: '700',
  },
  emptyAnalysisBox: {
    borderRadius: 16,
    backgroundColor: '#F6F9FA',
    paddingHorizontal: 16,
    paddingVertical: 15,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 9,
  },
  emptyAnalysisText: {
    flex: 1,
    color: '#66737A',
    fontSize: 14,
    lineHeight: 22,
  },
  descriptionText: {
    fontSize: 16,
    lineHeight: 27,
    color: '#66737A',
  },
  disclaimerText: {
    marginTop: 14,
    color: '#90A4AE',
    fontSize: 12,
    lineHeight: 19,
  },
  managementCard: {
    marginTop: 4,
  },

  privacyPanel: {
    borderRadius: 17,

    borderWidth: 1,

    borderColor:
      '#DDEBE9',

    backgroundColor:
      '#FAFDFD',

    paddingHorizontal: 16,

    paddingVertical: 16,
  },


  privacyHeader: {
    flexDirection: 'row',

    alignItems: 'center',
  },


  privacyHeaderIcon: {
    width: 38,

    height: 38,

    borderRadius: 19,

    backgroundColor:
      '#EAF9F7',

    alignItems: 'center',

    justifyContent:
      'center',

    marginRight: 11,
  },


  privacyHeaderCopy: {
    flex: 1,
  },


  privacyTitle: {
    color: '#263238',

    fontSize: 15,

    fontWeight: '800',
  },


  privacyDesc: {
    marginTop: 3,

    color: '#78909C',

    fontSize: 11,

    lineHeight: 17,
  },


  privacyOptions: {
    marginTop: 14,

    gap: 9,
  },


  privacyOption: {
    minHeight: 64,

    borderRadius: 15,

    borderWidth: 1,

    borderColor:
      '#E3E8EA',

    backgroundColor:
      '#FFFFFF',

    paddingHorizontal: 13,

    flexDirection: 'row',

    alignItems: 'center',

    gap: 10,
  },


  privacyOptionSelected: {
    borderColor:
      '#79D5CD',

    backgroundColor:
      '#F0FAF9',
  },


  privacyOptionCopy: {
    flex: 1,
  },


  privacyOptionTitle: {
    color: '#546E7A',

    fontSize: 14,

    fontWeight: '700',
  },


  privacyOptionTitleSelected: {
    color: '#168D84',
  },


  privacyOptionDesc: {
    marginTop: 3,

    color: '#90A4AE',

    fontSize: 11,
  },


  privacySavingText: {
    marginTop: 11,

    color: '#78909C',

    fontSize: 12,
  },


  privacyNotice: {
    marginTop: 11,

    borderRadius: 13,

    backgroundColor:
      '#EAF9F7',

    paddingHorizontal: 12,

    paddingVertical: 10,

    flexDirection: 'row',

    alignItems:
      'flex-start',

    gap: 7,
  },


  privacyNoticeText: {
    flex: 1,

    color: '#58706F',

    fontSize: 11,

    lineHeight: 18,
  },


  privacyFootnote: {
    marginTop: 12,

    color: '#90A4AE',

    fontSize: 11,

    lineHeight: 18,
  },


  managementDivider: {
    height: 1,

    backgroundColor:
      '#EEF2F3',

    marginVertical: 18,
  },



  deleteArtworkButton: {
    minHeight: 52,

    borderRadius: 16,

    borderWidth: 1,

    borderColor:
      '#E8CACA',

    backgroundColor:
      '#FFF9F9',

    flexDirection: 'row',

    alignItems: 'center',

    justifyContent:
      'center',

    gap: 9,
  },


  deleteArtworkButtonText: {
    color: '#C65C5C',

    fontSize: 15,

    fontWeight: '800',
  },


  deleteConfirmBox: {
    borderRadius: 17,

    borderWidth: 1,

    borderColor:
      '#F0D6D6',

    backgroundColor:
      '#FFFBFB',

    paddingHorizontal: 15,

    paddingVertical: 15,
  },


  deleteWarningRow: {
    borderRadius: 14,

    backgroundColor:
      '#FFF8EB',

    paddingHorizontal: 13,

    paddingVertical: 12,

    flexDirection: 'row',

    alignItems:
      'flex-start',

    gap: 9,
  },


  deleteWarningText: {
    flex: 1,

    color: '#6E6250',

    fontSize: 13,

    lineHeight: 20,
  },


  deleteNotice: {
    marginTop: 12,

    borderRadius: 13,

    backgroundColor:
      '#FFF0F0',

    paddingHorizontal: 12,

    paddingVertical: 10,

    flexDirection: 'row',

    alignItems:
      'flex-start',

    gap: 8,
  },


  deleteNoticeText: {
    flex: 1,

    color: '#A65353',

    fontSize: 12,

    lineHeight: 18,
  },


  deleteActions: {
    marginTop: 14,

    flexDirection: 'row',

    gap: 10,
  },


  confirmDeleteButton: {
    flex: 1,

    minHeight: 46,

    borderRadius: 23,

    backgroundColor:
      '#C65C5C',

    alignItems: 'center',

    justifyContent:
      'center',
  },


  deleteButtonDisabled: {
    opacity: 0.55,
  },


  confirmDeleteText: {
    color: '#FFFFFF',

    fontSize: 14,

    fontWeight: '800',
  },


  cancelDeleteButton: {
    flex: 1,

    minHeight: 46,

    borderRadius: 23,

    borderWidth: 1,

    borderColor:
      '#DCE5E7',

    backgroundColor:
      '#FFFFFF',

    alignItems: 'center',

    justifyContent:
      'center',
  },


  cancelDeleteText: {
    color: '#607D8B',

    fontSize: 14,

    fontWeight: '700',
  },


});
