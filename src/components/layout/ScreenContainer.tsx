import type {
  PropsWithChildren,
} from 'react';

import {
  StyleProp,
  StyleSheet,
  View,
  ViewStyle,
} from 'react-native';

import {
  useSafeAreaInsets,
} from 'react-native-safe-area-context';

import {
  mobileColors,
} from '../../styles/mobileTokens';
import {
  useResponsiveLayout,
} from '../../styles/responsive';

type ScreenContainerProps =
  PropsWithChildren<{
    style?: StyleProp<ViewStyle>;
    contentStyle?: StyleProp<ViewStyle>;
    backgroundColor?: string;
    edges?: Array<
      'top' |
      'bottom' |
      'left' |
      'right'
    >;
    horizontalPadding?: boolean;
    /** 使用更宽的内容上限，适合平板横屏的详情、设置等页面。 */
    wide?: boolean;
    /** 不限制内容最大宽度。 */
    fullWidth?: boolean;
    maxWidth?: number;
  }>;

export function ScreenContainer({
  children,
  style,
  contentStyle,
  backgroundColor =
    mobileColors.background,
  edges = [
    'top',
    'bottom',
    'left',
    'right',
  ],
  horizontalPadding = true,
  wide = false,
  fullWidth = false,
  maxWidth,
}: ScreenContainerProps) {
  const insets =
    useSafeAreaInsets();

  const layout =
    useResponsiveLayout();

  const useEdge =
    (
      edge:
        | 'top'
        | 'bottom'
        | 'left'
        | 'right',
    ) =>
      edges.includes(edge);

  const resolvedMaxWidth =
    maxWidth ??
    (fullWidth
      ? undefined
      : wide
        ? Math.min(
            layout.width -
              layout.contentPadding * 2,
            1040,
          )
        : layout.contentMaxWidth);

  return (
    <View
      style={[
        styles.root,
        {
          backgroundColor,
          paddingTop:
            useEdge('top')
              ? insets.top
              : 0,
          paddingBottom:
            useEdge('bottom')
              ? insets.bottom
              : 0,
          paddingLeft:
            useEdge('left')
              ? insets.left
              : 0,
          paddingRight:
            useEdge('right')
              ? insets.right
              : 0,
        },
        style,
      ]}
    >
      <View
        style={[
          styles.content,
          resolvedMaxWidth !== undefined
            ? { maxWidth: resolvedMaxWidth }
            : null,
          horizontalPadding && {
            paddingHorizontal:
              layout.contentPadding,
          },
          contentStyle,
        ]}
      >
        {children}
      </View>
    </View>
  );
}

const styles =
  StyleSheet.create({
    root: {
      flex: 1,
    },

    content: {
      flex: 1,
      width: '100%',
      alignSelf: 'center',
    },
  });
