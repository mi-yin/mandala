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
  mobileLayout,
} from '../../styles/mobileTokens';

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
  ],
  horizontalPadding = true,
}: ScreenContainerProps) {
  const insets =
    useSafeAreaInsets();

  const useEdge =
    (
      edge:
        | 'top'
        | 'bottom'
        | 'left'
        | 'right',
    ) =>
      edges.includes(edge);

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
          horizontalPadding &&
            styles.horizontal,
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
      maxWidth:
        mobileLayout
          .contentMaxWidth,
    },

    horizontal: {
      paddingHorizontal:
        mobileLayout
          .screenHorizontal,
    },
  });
