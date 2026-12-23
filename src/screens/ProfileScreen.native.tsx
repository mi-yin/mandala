import {
  Ionicons,
  MaterialCommunityIcons,
} from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import {
  useEffect,
  useMemo,
  useState,
} from 'react';
import {
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

import { BottomTabBar } from '../components/home/BottomTabBar';
import { ScreenContainer } from '../components/layout/ScreenContainer';
import {
  getArtworkDateLabel,
  readSavedArtworks,
  type SavedArtwork,
} from '../storage/savedArtworkStore';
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
  UserProfile,
} from '../types/userProfile';
import {
  getArtworkVisual,
} from '../utils/artworkVisual';

type ProfileScreenProps = {
  profile: UserProfile;
  onHome: () => void;
  onOpenGarden: () => void;
  onStartCreate: () => void;
  onOpenDevice: () => void;
  onOpenSettings: () => void;
  onOpenFavorites: () => void;
  onOpenArtwork:
    (artwork: SavedArtwork) => void;
};

const preferenceChips = [
  {
    key: 'calm' as const,
    label: '宁静',
    icon:
      'leaf-outline' as const,
    color:
      '#18B7AA',
    bg:
      '#EAF8F6',
  },
  {
    key: 'focus' as const,
    label: '专注',
    icon:
      'radio-button-on-outline' as const,
    color:
      '#0FAAA3',
    bg:
      '#EEF9F8',
  },
  {
    key:
      'release' as const,
    label: '释放',
    icon:
      'sunny-outline' as const,
    color:
      '#F28C28',
    bg:
      '#FFF4E8',
  },
  {
    key: 'bloom' as const,
    label: '绽放',
    icon:
      'flower-tulip-outline' as const,
    color:
      '#1CAEA3',
    bg:
      '#EAF8F6',
  },
] as const;

function getCreativeDays(
  artworks:
    SavedArtwork[],
) {
  return new Set(
    artworks.map(
      (artwork) =>
        new Date(
          artwork.createdAt,
        ).toDateString(),
    ),
  ).size;
}

function RecentArtworkPreview({
  artwork,
}: {
  artwork:
    SavedArtwork;
}) {
  const artworkVisual =
    getArtworkVisual(
      artwork,
    );

  if (
    !artworkVisual.source
  ) {
    return (
      <View
        style={
          styles.recentMissing
        }
      >
        <Ionicons
          name="image-outline"
          size={s(20)}
          color="#B7C9CE"
        />
      </View>
    );
  }

  return (
    <Image
      source={
        artworkVisual.source
      }
      style={[
        styles.recentDrawing,
        artworkVisual.tintColor
          ? {
              tintColor:
                artworkVisual.tintColor,
            }
          : null,
      ]}
      resizeMode="contain"
    />
  );
}

function RecentArtworkRow({
  artwork,
  onOpenArtwork,
}: {
  artwork:
    SavedArtwork;
  onOpenArtwork:
    (
      artwork:
        SavedArtwork,
    ) => void;
}) {
  return (
    <TouchableOpacity
      style={
        styles.recentRow
      }
      activeOpacity={0.82}
      onPress={() =>
        onOpenArtwork(
          artwork,
        )
      }
    >
      <View
        style={
          styles.recentThumb
        }
      >
        <RecentArtworkPreview
          artwork={artwork}
        />
      </View>

      <View
        style={
          styles.recentTextBlock
        }
      >
        <Text
          style={
            styles.recentTitle
          }
          numberOfLines={1}
        >
          {artwork
            .creationSession
            ?.creationMode ===
          'paper'
            ? '纸质曼陀罗'
            : artwork
                .pattern
                ?.name ??
              '我的曼陀罗'}
        </Text>

        <Text
          style={
            styles.recentDate
          }
        >
          {getArtworkDateLabel(
            artwork.createdAt,
          )}
        </Text>
      </View>

      <Ionicons
        name="chevron-forward"
        size={s(20)}
        color="#7D8A91"
      />
    </TouchableOpacity>
  );
}

export function ProfileScreen({
  profile,
  onHome,
  onOpenGarden,
  onStartCreate,
  onOpenDevice,
  onOpenSettings,
  onOpenFavorites,
  onOpenArtwork,
}: ProfileScreenProps) {
  const layout = useResponsiveLayout();

  const contentWidth =
    Math.min(layout.width, layout.contentMaxWidth) -
    layout.contentPadding * 2;

  const preferenceChipWidth =
    (contentWidth -
      layout.gridGap * (layout.gridColumns - 1)) /
    layout.gridColumns;

  const [
    artworks,
    setArtworks,
  ] =
    useState<
      SavedArtwork[]
    >([]);

  useEffect(() => {
    let cancelled =
      false;

    const loadArtworks =
      async () => {
        const savedArtworks =
          await readSavedArtworks();

        if (!cancelled) {
          setArtworks(
            savedArtworks,
          );
        }
      };

    void loadArtworks();

    return () => {
      cancelled =
        true;
    };
  }, []);

  const stats =
    useMemo(
      () => [
        {
          label:
            '创作天数',
          value:
            getCreativeDays(
              artworks,
            ),
        },
        {
          label: '作品数',
          value:
            artworks.length,
        },
        {
          label: '收藏',
          value:
            artworks.filter(
              (
                artwork,
              ) =>
                artwork
                  .isFavorite,
            ).length,
        },
      ],
      [artworks],
    );

  const recentArtworks =
    artworks.slice(
      0,
      3,
    );

  return (
    <ScreenContainer
      edges={['top', 'left', 'right']}
      horizontalPadding={
        false
      }
      backgroundColor={
        mobileColors.background
      }
    >
      <StatusBar style="dark" />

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
          style={styles.topBar}
        >
          <View />

          <TouchableOpacity
            style={
              styles.iconButton
            }
            activeOpacity={
              0.75
            }
            onPress={
              onOpenSettings
            }
          >
            <Ionicons
              name="settings-outline"
              size={s(25)}
              color={
                mobileColors.text
              }
            />
          </TouchableOpacity>
        </View>

        <View
          style={
            styles.identityRow
          }
        >
          <View
            style={
              styles.avatarWrap
            }
          >
            <View
              style={
                styles.avatar
              }
            >
              <Text
                style={
                  styles.avatarText
                }
              >
                {profile
                  .displayName
                  .trim()
                  .slice(
                    0,
                    1,
                  ) ||
                  '花'}
              </Text>
            </View>

            <View
              style={
                styles.avatarBadge
              }
            >
              <Ionicons
                name="leaf"
                size={s(15)}
                color="#FFFFFF"
              />
            </View>
          </View>

          <View
            style={
              styles.identityText
            }
          >
            <Text
              style={
                styles.name
              }
            >
              {profile.displayName}
            </Text>

            <Text
              style={
                styles.bio
              }
              numberOfLines={2}
            >
              {profile.bio ||
                '还没有填写个人简介'}
            </Text>
          </View>
        </View>

        <View
          style={
            styles.statsCard
          }
        >
          {stats.map(
            (
              item,
              index,
            ) =>
              item.label ===
              '收藏' ? (
                <TouchableOpacity
                  key={
                    item.label
                  }
                  style={
                    styles.statItem
                  }
                  onPress={
                    onOpenFavorites
                  }
                  activeOpacity={
                    0.72
                  }
                >
                  {index >
                  0 ? (
                    <View
                      style={
                        styles.statDivider
                      }
                    />
                  ) : null}

                  <Text
                    style={
                      styles.statLabel
                    }
                  >
                    {item.label}
                  </Text>

                  <View
                    style={
                      styles.favoriteValueRow
                    }
                  >
                    <Text
                      style={
                        styles.statValue
                      }
                    >
                      {item.value}
                    </Text>

                    <Ionicons
                      name="chevron-forward"
                      size={s(14)}
                      color="#90A4AE"
                    />
                  </View>
                </TouchableOpacity>
              ) : (
                <View
                  key={
                    item.label
                  }
                  style={
                    styles.statItem
                  }
                >
                  {index >
                  0 ? (
                    <View
                      style={
                        styles.statDivider
                      }
                    />
                  ) : null}

                  <Text
                    style={
                      styles.statLabel
                    }
                  >
                    {item.label}
                  </Text>

                  <Text
                    style={
                      styles.statValue
                    }
                  >
                    {item.value}
                  </Text>
                </View>
              ),
          )}
        </View>

        <View
          style={styles.section}
        >
          <Text
            style={
              styles.sectionTitle
            }
          >
            我的偏好
          </Text>

          <View
            style={
              styles.preferenceRow
            }
          >
            {profile
              .preferences
              .length >
            0 ? (
              preferenceChips
                .filter(
                  (chip) =>
                    profile
                      .preferences
                      .includes(
                        chip.key,
                      ),
                )
                .map(
                  (
                    chip,
                  ) => (
                    <View
                      key={
                        chip.key
                      }
                      style={[
                        styles.preferenceChip,
                        {
                          width: preferenceChipWidth,
                          backgroundColor:
                            chip.bg,
                        },
                      ]}
                    >
                      {chip.key ===
                      'bloom' ? (
                        <MaterialCommunityIcons
                          name={
                            chip.icon
                          }
                          size={s(18)}
                          color={
                            chip.color
                          }
                        />
                      ) : (
                        <Ionicons
                          name={
                            chip.icon
                          }
                          size={s(18)}
                          color={
                            chip.color
                          }
                        />
                      )}

                      <Text
                        style={[
                          styles.preferenceText,
                          {
                            color:
                              chip.color,
                          },
                        ]}
                      >
                        {chip.label}
                      </Text>
                    </View>
                  ),
                )
            ) : (
              <Text
                style={
                  styles.emptyPreferenceText
                }
              >
                还没有设置创作偏好
              </Text>
            )}
          </View>
        </View>

        <View
          style={
            styles.recentHeader
          }
        >
          <Text
            style={
              styles.sectionTitle
            }
          >
            最近作品
          </Text>

          <TouchableOpacity
            style={
              styles.moreButton
            }
            onPress={
              onOpenGarden
            }
            activeOpacity={
              0.75
            }
          >
            <Text
              style={
                styles.moreText
              }
            >
              查看更多
            </Text>

            <Ionicons
              name="chevron-forward"
              size={s(17)}
              color="#7D8A91"
            />
          </TouchableOpacity>
        </View>

        <View
          style={
            styles.recentCard
          }
        >
          {recentArtworks
            .length >
          0 ? (
            recentArtworks.map(
              (
                artwork,
                index,
              ) => (
                <View
                  key={
                    artwork.id
                  }
                >
                  <RecentArtworkRow
                    artwork={
                      artwork
                    }
                    onOpenArtwork={
                      onOpenArtwork
                    }
                  />

                  {index <
                  recentArtworks.length -
                    1 ? (
                    <View
                      style={
                        styles.rowDivider
                      }
                    />
                  ) : null}
                </View>
              ),
            )
          ) : (
            <View
              style={
                styles.emptyRecent
              }
            >
              <Ionicons
                name="flower-outline"
                size={s(34)}
                color="#B7C9CE"
              />

              <Text
                style={
                  styles.emptyTitle
                }
              >
                还没有作品
              </Text>
            </View>
          )}
        </View>
      </ScrollView>

      <BottomTabBar
        activeTab="profile"
        onHome={onHome}
        onGarden={
          onOpenGarden
        }
        onCreate={
          onStartCreate
        }
        onDevice={
          onOpenDevice
        }
        onProfile={() =>
          undefined
        }
      />
    </ScreenContainer>
  );
}

const styles =
  StyleSheet.create({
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

    iconButton: {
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

    identityRow: {
      flexDirection:
        'row',
      alignItems:
        'center',
      marginBottom:
        mobileSpacing.lg,
    },

    avatarWrap: {
      width: s(96),
      height: s(96),
      marginRight:
        mobileSpacing.lg,
    },

    avatar: {
      width:
        mobileLayout
          .largeAvatar,
      height:
        mobileLayout
          .largeAvatar,
      borderRadius:
        mobileLayout
          .largeAvatar /
        2,
      borderWidth: 5,
      borderColor:
        '#FFFFFF',
      backgroundColor:
        '#EAF8F6',
      alignItems:
        'center',
      justifyContent:
        'center',
      shadowColor:
        '#78909C',
      shadowOffset: {
        width: 0,
        height: 5,
      },
      shadowOpacity: 0.11,
      shadowRadius: 12,
      elevation: 3,
    },

    avatarText: {
      fontSize: fs(32),
      fontWeight: '800',
      color:
        mobileColors.primary,
    },

    avatarBadge: {
      position:
        'absolute',
      right: 2,
      bottom: 4,
      width: s(30),
      height: s(30),
      borderRadius: s(15),
      backgroundColor:
        mobileColors.primary,
      borderWidth: 3,
      borderColor:
        '#FFFFFF',
      alignItems:
        'center',
      justifyContent:
        'center',
    },

    identityText: {
      flex: 1,
    },

    name: {
      ...mobileTypography
        .pageTitle,
      color:
        mobileColors.text,
      marginBottom:
        mobileSpacing.xxs,
    },

    bio: {
      ...mobileTypography.body,
      color:
        mobileColors.muted,
    },

    statsCard: {
      minHeight: vs(104),
      borderRadius:
        mobileRadius.lg,
      backgroundColor:
        '#FFFFFF',
      flexDirection:
        'row',
      alignItems:
        'center',
      paddingVertical:
        mobileSpacing.md,
      shadowColor:
        '#78909C',
      shadowOffset: {
        width: 0,
        height: 6,
      },
      shadowOpacity: 0.08,
      shadowRadius: 14,
      elevation: 3,
      marginBottom:
        mobileSpacing.xl,
    },

    statItem: {
      flex: 1,
      alignItems:
        'center',
      position:
        'relative',
    },

    statDivider: {
      position:
        'absolute',
      left: 0,
      top: 8,
      bottom: 8,
      width: 1,
      backgroundColor:
        mobileColors.border,
    },

    statLabel: {
      fontSize: fs(14),
      lineHeight: fs(19),
      color:
        mobileColors.muted,
      marginBottom:
        mobileSpacing.xs,
    },

    statValue: {
      fontSize: fs(28),
      lineHeight: fs(34),
      fontWeight: '700',
      color:
        '#101820',
    },

    favoriteValueRow: {
      flexDirection:
        'row',
      alignItems:
        'center',
      gap: 2,
    },

    section: {
      marginBottom:
        mobileSpacing.xl,
    },

    sectionTitle: {
      ...mobileTypography
        .sectionTitle,
      color:
        '#101820',
    },

    preferenceRow: {
      flexDirection:
        'row',
      flexWrap: 'wrap',
      columnGap: 12,
      rowGap: 12,
      marginTop:
        mobileSpacing.md,
    },

    preferenceChip: {
      width: '47%',
      minHeight: vs(44),
      borderRadius:
        mobileRadius.pill,
      paddingHorizontal:
        mobileSpacing.sm,
      flexDirection:
        'row',
      alignItems:
        'center',
      justifyContent:
        'center',
      gap:
        mobileSpacing.xs,
    },

    preferenceText: {
      fontSize: fs(16),
      fontWeight: '700',
    },

    emptyPreferenceText: {
      ...mobileTypography.body,
      color:
        '#90A4AE',
    },

    recentHeader: {
      paddingTop:
        mobileSpacing.lg,
      borderTopWidth: 1,
      borderTopColor:
        '#E5EBED',
      flexDirection:
        'row',
      alignItems:
        'center',
      justifyContent:
        'space-between',
      marginBottom:
        mobileSpacing.sm,
    },

    moreButton: {
      flexDirection:
        'row',
      alignItems:
        'center',
      gap: 2,
    },

    moreText: {
      fontSize: fs(14),
      color:
        mobileColors.muted,
    },

    recentCard: {
      borderRadius:
        mobileRadius.md,
      backgroundColor:
        '#FFFFFF',
      overflow: 'hidden',
      shadowColor:
        '#78909C',
      shadowOffset: {
        width: 0,
        height: 4,
      },
      shadowOpacity: 0.06,
      shadowRadius: 10,
      elevation: 2,
    },

    recentRow: {
      minHeight: vs(82),
      paddingHorizontal:
        mobileSpacing.sm,
      flexDirection:
        'row',
      alignItems:
        'center',
    },

    recentThumb: {
      width: s(62),
      height: s(62),
      marginRight:
        mobileSpacing.sm,
      position:
        'relative',
    },

    recentDrawing: {
      ...StyleSheet
        .absoluteFillObject,
      width: '100%',
      height: '100%',
    },

    recentMissing: {
      ...StyleSheet
        .absoluteFillObject,
      alignItems:
        'center',
      justifyContent:
        'center',
      backgroundColor:
        '#F7FAFA',
    },

    recentTextBlock: {
      flex: 1,
    },

    recentTitle: {
      fontSize: fs(17),
      lineHeight: fs(22),
      fontWeight: '700',
      color:
        '#101820',
      marginBottom: 3,
    },

    recentDate: {
      fontSize: fs(13),
      lineHeight: fs(18),
      color:
        mobileColors.muted,
    },

    rowDivider: {
      height: 1,
      marginLeft: s(86),
      backgroundColor:
        '#EEF2F3',
    },

    emptyRecent: {
      minHeight: vs(126),
      alignItems:
        'center',
      justifyContent:
        'center',
      paddingVertical:
        mobileSpacing.lg,
    },

    emptyTitle: {
      marginTop:
        mobileSpacing.xs,
      fontSize: fs(16),
      fontWeight: '700',
      color:
        mobileColors.text,
    },
  });
