import { useEffect, useRef } from 'react';

import {
  Animated,
  Easing,
  Image,
  ImageSourcePropType,
  StyleSheet,
  View,
} from 'react-native';


type BloomMandalaAnimationProps = {
  artworkSource: ImageSourcePropType;
  artworkTintColor?: string;
  size?: number;
  accentColor?: string;
  petalColors?: string[];
  autoPlay?: boolean;
};


export function BloomMandalaAnimation({
  artworkSource,
  artworkTintColor,
  size = 350,
  accentColor = '#18B7AA',
  autoPlay = true,
}: BloomMandalaAnimationProps) {
  const progress =
    useRef(
      new Animated.Value(
        autoPlay ? 0 : 1,
      ),
    ).current;


  const breathe =
    useRef(
      new Animated.Value(0),
    ).current;


  useEffect(() => {
    progress.stopAnimation();
    breathe.stopAnimation();

    progress.setValue(
      autoPlay ? 0 : 1,
    );

    breathe.setValue(0);


    if (!autoPlay) {
      return;
    }


    const bloomAnimation =
      Animated.timing(
        progress,
        {
          toValue: 1,

          duration: 5550,

          easing:
            Easing.bezier(
              0.22,
              1,
              0.36,
              1,
            ),

          useNativeDriver:
            true,
        },
      );


    bloomAnimation.start();


    const breatheAnimation =
      Animated.loop(
        Animated.sequence([
          Animated.timing(
            breathe,
            {
              toValue: 1,

              duration: 1500,

              easing:
                Easing.inOut(
                  Easing.quad,
                ),

              useNativeDriver:
                true,
            },
          ),

          Animated.timing(
            breathe,
            {
              toValue: 0,

              duration: 1500,

              easing:
                Easing.inOut(
                  Easing.quad,
                ),

              useNativeDriver:
                true,
            },
          ),
        ]),
      );


    const timer =
      setTimeout(
        () => {
          breatheAnimation.start();
        },
        5550,
      );


    return () => {
      clearTimeout(timer);

      bloomAnimation.stop();

      breatheAnimation.stop();
    };
  }, [
    artworkSource,
    autoPlay,
    breathe,
    progress,
  ]);


  const translateY =
    progress.interpolate({
      inputRange: [
        0,
        0.68,
        1,
      ],

      outputRange: [
        22,
        4,
        0,
      ],
    });


  /*
   * 前约 68% 保持倾斜，
   * 最后一段才慢慢转正。
   */
  const rotateX =
    progress.interpolate({
      inputRange: [
        0,
        0.68,
        1,
      ],

      outputRange: [
        '20deg',
        '18deg',
        '0deg',
      ],
    });


  const rotateY =
    progress.interpolate({
      inputRange: [
        0,
        0.68,
        1,
      ],

      outputRange: [
        '11deg',
        '9deg',
        '0deg',
      ],
    });


  const rotateZ =
    progress.interpolate({
      inputRange: [
        0,
        0.68,
        1,
      ],

      outputRange: [
        '-24deg',
        '-19deg',
        '0deg',
      ],
    });


  /*
   * Native 暂时只是 fallback。
   *
   * 真正的 3D 花瓣形变
   * 由 MandalaBloom3D.web.tsx
   * 的 Three.js 版本完成。
   */
  const scaleX =
    progress.interpolate({
      inputRange: [
        0,
        0.12,
        0.68,
        1,
      ],

      outputRange: [
        0.24,
        0.27,
        1,
        1,
      ],
    });


  const scaleY =
    progress.interpolate({
      inputRange: [
        0,
        0.12,
        0.68,
        1,
      ],

      outputRange: [
        0.72,
        0.74,
        1.02,
        1,
      ],
    });


  const breatheScale =
    breathe.interpolate({
      inputRange: [
        0,
        1,
      ],

      outputRange: [
        1,
        1.006,
      ],
    });


  const glowOpacity =
    progress.interpolate({
      inputRange: [
        0,
        0.35,
        0.68,
        1,
      ],

      outputRange: [
        0.02,
        0.08,
        0.14,
        0.10,
      ],
    });


  return (
    <View
      style={[
        styles.stage,

        {
          width: size,

          height: size,
        },
      ]}
    >
      <Animated.View
        pointerEvents="none"

        style={[
          styles.glow,

          {
            width:
              size * 0.72,

            height:
              size * 0.72,

            borderRadius:
              size * 0.36,

            backgroundColor:
              accentColor,

            opacity:
              glowOpacity,
          },
        ]}
      />


      <Animated.View
        style={{
          width: size,

          height: size,

          alignItems:
            'center',

          justifyContent:
            'center',

          transform: [
            {
              perspective:
                1000,
            },

            {
              translateY,
            },

            {
              rotateX,
            },

            {
              rotateY,
            },

            {
              rotateZ,
            },

            {
              scaleX,
            },

            {
              scaleY,
            },

            {
              scale:
                breatheScale,
            },
          ],
        }}
      >
        <Image
          source={
            artworkSource
          }

          resizeMode="contain"

          style={{
            width: size,

            height: size,

            tintColor:
              artworkTintColor,
          }}
        />
      </Animated.View>
    </View>
  );
}


const styles =
  StyleSheet.create({
    stage: {
      alignSelf:
        'center',

      alignItems:
        'center',

      justifyContent:
        'center',

      overflow:
        'visible',
    },


    glow: {
      position:
        'absolute',
    },
  });
