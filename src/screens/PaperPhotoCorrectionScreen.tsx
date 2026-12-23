import { Ionicons } from '@expo/vector-icons';
import * as ImageManipulator from 'expo-image-manipulator';
import { StatusBar } from 'expo-status-bar';
import { useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  PanResponder,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

import { ScreenContainer } from '../components/layout/ScreenContainer';
import { useResponsiveLayout } from '../styles/responsive';
import {
  addSavedArtwork,
  type SavedArtwork,
} from '../storage/savedArtworkStore';
import type { CreationSession } from '../types/creationSession';
import type { PaperImageAsset } from '../types/paperArtwork';
import { analyzePaperArtworkColors } from '../utils/paperColorAnalysis';


type PaperPhotoCorrectionScreenProps = {
  image: PaperImageAsset;
  creationSession: CreationSession | null;
  onBack: () => void;
  onSaved: (artwork: SavedArtwork) => void;
};


type WorkingImage = {
  uri: string;
  width: number;
  height: number;
};


type SelectionPoint = {
  x: number;
  y: number;
};


type SelectionCorners = {
  topLeft: SelectionPoint;
  topRight: SelectionPoint;
  bottomRight: SelectionPoint;
  bottomLeft: SelectionPoint;
};


type CornerKey =
  keyof SelectionCorners;


type StageSize = {
  width: number;
  height: number;
};


type ImageFrame = {
  x: number;
  y: number;
  width: number;
  height: number;
};


function clamp(
  value: number,
  min: number,
  max: number,
) {
  return Math.max(
    min,
    Math.min(
      max,
      value,
    ),
  );
}


function createDefaultSelection(): SelectionCorners {
  return {
    topLeft: {
      x: 0.08,
      y: 0.08,
    },

    topRight: {
      x: 0.92,
      y: 0.08,
    },

    bottomRight: {
      x: 0.92,
      y: 0.92,
    },

    bottomLeft: {
      x: 0.08,
      y: 0.92,
    },
  };
}


function getContainedImageFrame(
  stage: StageSize,
  image: WorkingImage,
): ImageFrame {
  if (
    stage.width <= 0 ||
    stage.height <= 0 ||
    image.width <= 0 ||
    image.height <= 0
  ) {
    return {
      x: 0,
      y: 0,
      width: 0,
      height: 0,
    };
  }

  const stageRatio =
    stage.width /
    stage.height;

  const imageRatio =
    image.width /
    image.height;

  if (
    imageRatio >
    stageRatio
  ) {
    const width =
      stage.width;

    const height =
      width /
      imageRatio;

    return {
      x: 0,

      y:
        (
          stage.height -
          height
        ) / 2,

      width,
      height,
    };
  }

  const height =
    stage.height;

  const width =
    height *
    imageRatio;

  return {
    x:
      (
        stage.width -
        width
      ) / 2,

    y: 0,
    width,
    height,
  };
}


function SelectionEdge({
  from,
  to,
  width,
  height,
}: {
  from: SelectionPoint;
  to: SelectionPoint;
  width: number;
  height: number;
}) {
  const x1 =
    from.x * width;

  const y1 =
    from.y * height;

  const x2 =
    to.x * width;

  const y2 =
    to.y * height;

  const dx =
    x2 - x1;

  const dy =
    y2 - y1;

  const length =
    Math.sqrt(
      dx * dx +
      dy * dy,
    );

  const angle =
    Math.atan2(
      dy,
      dx,
    ) *
    180 /
    Math.PI;

  return (
    <View
      pointerEvents="none"
      style={[
        styles.selectionEdge,
        {
          left:
            (
              x1 +
              x2
            ) / 2 -
            length / 2,

          top:
            (
              y1 +
              y2
            ) / 2 -
            1,

          width: length,

          transform: [
            {
              rotate:
                `${angle}deg`,
            },
          ],
        },
      ]}
    />
  );
}


function CornerHandle({
  point,
  width,
  height,
  onMove,
}: {
  point: SelectionPoint;
  width: number;
  height: number;
  onMove: (
    point: SelectionPoint
  ) => void;
}) {
  const pointRef =
    useRef(point);

  const widthRef =
    useRef(width);

  const heightRef =
    useRef(height);

  const onMoveRef =
    useRef(onMove);

  const startRef =
    useRef({
      x: 0,
      y: 0,
    });

  pointRef.current =
    point;

  widthRef.current =
    width;

  heightRef.current =
    height;

  onMoveRef.current =
    onMove;


  const panResponderRef =
    useRef(
      PanResponder.create({
        onStartShouldSetPanResponder:
          () => true,

        onMoveShouldSetPanResponder:
          () => true,

        onPanResponderTerminationRequest:
          () => false,

        onPanResponderGrant:
          () => {
            startRef.current = {
              x:
                pointRef.current.x *
                widthRef.current,

              y:
                pointRef.current.y *
                heightRef.current,
            };
          },

        onPanResponderMove:
          (
            _event,
            gesture,
          ) => {
            const currentWidth =
              widthRef.current;

            const currentHeight =
              heightRef.current;

            if (
              currentWidth <= 0 ||
              currentHeight <= 0
            ) {
              return;
            }

            onMoveRef.current({
              x:
                (
                  startRef.current.x +
                  gesture.dx
                ) /
                currentWidth,

              y:
                (
                  startRef.current.y +
                  gesture.dy
                ) /
                currentHeight,
            });
          },
      }),
    );


  return (
    <View
      {...panResponderRef.current.panHandlers}
      hitSlop={8}
      style={[
        styles.cornerHandle,
        {
          left:
            point.x *
            width -
            19,

          top:
            point.y *
            height -
            19,
        },
      ]}
    >
      <View
        style={
          styles.cornerHandleInner
        }
      />
    </View>
  );
}


export function PaperPhotoCorrectionScreen({
  image,
  creationSession,
  onBack,
  onSaved,
}: PaperPhotoCorrectionScreenProps) {
  const layout = useResponsiveLayout();

  const original =
    useMemo<WorkingImage>(
      () => ({
        uri: image.uri,
        width: image.width,
        height: image.height,
      }),
      [
        image.height,
        image.uri,
        image.width,
      ],
    );


  const [
    workingImage,
    setWorkingImage,
  ] =
    useState<WorkingImage>(
      original,
    );

  const [
    isProcessing,
    setIsProcessing,
  ] =
    useState(false);

  const [
    hasEdited,
    setHasEdited,
  ] =
    useState(false);

  const [
    stageSize,
    setStageSize,
  ] =
    useState<StageSize>({
      width: 0,
      height: 0,
    });

  const [
    selection,
    setSelection,
  ] =
    useState<SelectionCorners>(
      () =>
        createDefaultSelection(),
    );

  const [
    selectionEdited,
    setSelectionEdited,
  ] =
    useState(false);


  const imageFrame =
    useMemo(
      () =>
        getContainedImageFrame(
          stageSize,
          workingImage,
        ),

      [
        stageSize,
        workingImage,
      ],
    );


  const hasAnyAdjustment =
    hasEdited ||
    selectionEdited;


  const applyActions =
    async (
      actions:
        ImageManipulator.Action[],
    ) => {
      if (isProcessing) {
        return;
      }

      setIsProcessing(
        true,
      );

      try {
        const result =
          await ImageManipulator.manipulateAsync(
            workingImage.uri,
            actions,
            {
              compress: 1,

              format:
                ImageManipulator
                  .SaveFormat
                  .PNG,
            },
          );

        setWorkingImage({
          uri: result.uri,
          width: result.width,
          height: result.height,
        });

        setHasEdited(
          true,
        );

        /*
         * 图片尺寸或方向发生变化后，
         * 原四角坐标已经没有意义，
         * 因此重新初始化定位框。
         */
        setSelection(
          createDefaultSelection(),
        );

        setSelectionEdited(
          false,
        );
      } catch {
        Alert.alert(
          '调整失败',
          '这次调整没有完成，请再试一次。',
        );
      } finally {
        setIsProcessing(
          false,
        );
      }
    };


  const rotate =
    (
      degrees: number,
    ) => {
      void applyActions([
        {
          rotate:
            degrees,
        },
      ]);
    };


  const cropSquare =
    () => {
      const side =
        Math.min(
          workingImage.width,
          workingImage.height,
        );

      const originX =
        Math.max(
          0,
          Math.round(
            (
              workingImage.width -
              side
            ) / 2,
          ),
        );

      const originY =
        Math.max(
          0,
          Math.round(
            (
              workingImage.height -
              side
            ) / 2,
          ),
        );

      void applyActions([
        {
          crop: {
            originX,
            originY,
            width: side,
            height: side,
          },
        },
      ]);
    };


  const reset = () => {
    if (isProcessing) {
      return;
    }

    setWorkingImage(
      original,
    );

    setHasEdited(
      false,
    );

    setSelection(
      createDefaultSelection(),
    );

    setSelectionEdited(
      false,
    );
  };


  const resetSelection =
    () => {
      if (isProcessing) {
        return;
      }

      setSelection(
        createDefaultSelection(),
      );

      setSelectionEdited(
        false,
      );
    };


  const updateSelectionCorner =
    (
      key: CornerKey,
      point: SelectionPoint,
    ) => {
      /*
       * 四个点限制在各自区域内，
       * 防止边界互相穿越。
       *
       * 下一步真实透视变换会直接
       * 使用这四个独立坐标。
       */
      let x =
        clamp(
          point.x,
          0.04,
          0.96,
        );

      let y =
        clamp(
          point.y,
          0.04,
          0.96,
        );

      if (
        key === 'topLeft'
      ) {
        x = clamp(
          x,
          0.04,
          0.48,
        );

        y = clamp(
          y,
          0.04,
          0.48,
        );
      }

      if (
        key === 'topRight'
      ) {
        x = clamp(
          x,
          0.52,
          0.96,
        );

        y = clamp(
          y,
          0.04,
          0.48,
        );
      }

      if (
        key === 'bottomRight'
      ) {
        x = clamp(
          x,
          0.52,
          0.96,
        );

        y = clamp(
          y,
          0.52,
          0.96,
        );
      }

      if (
        key === 'bottomLeft'
      ) {
        x = clamp(
          x,
          0.04,
          0.48,
        );

        y = clamp(
          y,
          0.52,
          0.96,
        );
      }

      setSelection(
        (current) => ({
          ...current,

          [key]: {
            x,
            y,
          },
        }),
      );

      setSelectionEdited(
        true,
      );
    };


  const saveArtwork =
    async () => {
      if (isProcessing) {
        return;
      }

      setIsProcessing(
        true,
      );

      try {
        const maxSide =
          Platform.OS === 'web'
            ? 900
            : 1400;

        const largestDimension =
          Math.max(
            workingImage.width,
            workingImage.height,
          );

        const scale =
          largestDimension >
          maxSide
            ? maxSide /
              largestDimension
            : 1;

        const targetWidth =
          Math.max(
            1,
            Math.round(
              workingImage.width *
              scale,
            ),
          );

        const targetHeight =
          Math.max(
            1,
            Math.round(
              workingImage.height *
              scale,
            ),
          );

        const resizeActions:
          ImageManipulator.Action[] =
          scale < 1
            ? [
                {
                  resize: {
                    width:
                      targetWidth,

                    height:
                      targetHeight,
                  },
                },
              ]
            : [];


        const result =
          await ImageManipulator.manipulateAsync(
            workingImage.uri,
            resizeActions,
            {
              base64: true,
              compress: 1,

              format:
                ImageManipulator
                  .SaveFormat
                  .PNG,
            },
          );


        if (!result.base64) {
          throw new Error(
            'Missing base64 image data',
          );
        }


        /*
         * 颜色分析只读取用户真实上传、
         * 并经过当前画面调整后的图片。
         *
         * 单独缩到 128px 左右，
         * 只用于像素统计，避免高分辨率
         * PNG 在手机端占用过多内存。
         */
        let colorAnalysis:
          ReturnType<
            typeof analyzePaperArtworkColors
          > = null;


        try {
          const analysisMaxSide =
            128;

          const resultMaxSide =
            Math.max(
              result.width,
              result.height,
            );

          const analysisScale =
            resultMaxSide >
            analysisMaxSide
              ? analysisMaxSide /
                resultMaxSide
              : 1;

          const analysisWidth =
            Math.max(
              1,
              Math.round(
                result.width *
                analysisScale,
              ),
            );

          const analysisHeight =
            Math.max(
              1,
              Math.round(
                result.height *
                analysisScale,
              ),
            );


          const analysisImage =
            await ImageManipulator.manipulateAsync(
              result.uri,
              [
                {
                  resize: {
                    width:
                      analysisWidth,

                    height:
                      analysisHeight,
                  },
                },
              ],
              {
                base64: true,
                compress: 1,

                format:
                  ImageManipulator
                    .SaveFormat
                    .PNG,
              },
            );


          if (
            analysisImage.base64
          ) {
            colorAnalysis =
              analyzePaperArtworkColors(
                analysisImage.base64,
              );
          }
        } catch {
          /*
           * 色彩分析失败也不能
           * 阻止用户保存作品。
           */
          colorAnalysis =
            null;
        }


        const paperSession:
          CreationSession | null =
          creationSession
            ? {
                ...creationSession,

                creationMode:
                  'paper',

                selectedPattern:
                  null,

                selectionSource:
                  null,
              }
            : null;


        const artwork =
          await addSavedArtwork({
            /*
             * 纸质作品没有 PencilKit
             * 可编辑画布。
             */
            drawingBase64:
              'paper-upload-image',

            previewBase64:
              result.base64,

            pattern:
              null,

            colorAnalysis,

            strokesData:
              null,

            creationTiming:
              null,

            creationSession:
              paperSession,
          });


        onSaved(
          artwork,
        );
      } catch {
        Alert.alert(
          '保存失败',
          '图片没有丢失，请稍后再试一次。',
        );
      } finally {
        setIsProcessing(
          false,
        );
      }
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
          },
        ]}
        showsVerticalScrollIndicator={
          false
        }
      >
        <View style={styles.topBar}>
          <TouchableOpacity
            style={
              styles.iconButton
            }
            onPress={onBack}
            activeOpacity={0.75}
          >
            <Ionicons
              name="chevron-back"
              size={24}
              color="#263238"
            />
          </TouchableOpacity>


          <Text
            style={
              styles.pageTitle
            }
          >
            调整画面
          </Text>


          <TouchableOpacity
            style={[
              styles.resetButton,

              !hasAnyAdjustment &&
                styles.resetButtonDisabled,
            ]}
            onPress={reset}
            disabled={
              !hasAnyAdjustment ||
              isProcessing
            }
            activeOpacity={0.75}
          >
            <Text
              style={[
                styles.resetText,

                !hasAnyAdjustment &&
                  styles.resetTextDisabled,
              ]}
            >
              重置
            </Text>
          </TouchableOpacity>
        </View>


        <Text
          style={
            styles.subtitle
          }
        >
          把画作摆正、定位纸张四角，再保存到花园
        </Text>


        <View
          style={
            styles.imageStage
          }
          onLayout={(event) => {
            const {
              width,
              height,
            } =
              event.nativeEvent.layout;

            setStageSize(
              (current) => {
                if (
                  Math.abs(
                    current.width -
                    width,
                  ) < 0.5 &&
                  Math.abs(
                    current.height -
                    height,
                  ) < 0.5
                ) {
                  return current;
                }

                return {
                  width,
                  height,
                };
              },
            );
          }}
        >
          <Image
            source={{
              uri:
                workingImage.uri,
            }}
            style={
              styles.image
            }
            resizeMode="contain"
          />


          {imageFrame.width > 0 &&
          imageFrame.height > 0 ? (
            <View
              pointerEvents="box-none"
              style={[
                styles.selectionOverlay,
                {
                  left:
                    imageFrame.x,

                  top:
                    imageFrame.y,

                  width:
                    imageFrame.width,

                  height:
                    imageFrame.height,
                },
              ]}
            >
              <SelectionEdge
                from={
                  selection.topLeft
                }
                to={
                  selection.topRight
                }
                width={
                  imageFrame.width
                }
                height={
                  imageFrame.height
                }
              />

              <SelectionEdge
                from={
                  selection.topRight
                }
                to={
                  selection.bottomRight
                }
                width={
                  imageFrame.width
                }
                height={
                  imageFrame.height
                }
              />

              <SelectionEdge
                from={
                  selection.bottomRight
                }
                to={
                  selection.bottomLeft
                }
                width={
                  imageFrame.width
                }
                height={
                  imageFrame.height
                }
              />

              <SelectionEdge
                from={
                  selection.bottomLeft
                }
                to={
                  selection.topLeft
                }
                width={
                  imageFrame.width
                }
                height={
                  imageFrame.height
                }
              />


              <CornerHandle
                point={
                  selection.topLeft
                }
                width={
                  imageFrame.width
                }
                height={
                  imageFrame.height
                }
                onMove={(point) =>
                  updateSelectionCorner(
                    'topLeft',
                    point,
                  )
                }
              />

              <CornerHandle
                point={
                  selection.topRight
                }
                width={
                  imageFrame.width
                }
                height={
                  imageFrame.height
                }
                onMove={(point) =>
                  updateSelectionCorner(
                    'topRight',
                    point,
                  )
                }
              />

              <CornerHandle
                point={
                  selection.bottomRight
                }
                width={
                  imageFrame.width
                }
                height={
                  imageFrame.height
                }
                onMove={(point) =>
                  updateSelectionCorner(
                    'bottomRight',
                    point,
                  )
                }
              />

              <CornerHandle
                point={
                  selection.bottomLeft
                }
                width={
                  imageFrame.width
                }
                height={
                  imageFrame.height
                }
                onMove={(point) =>
                  updateSelectionCorner(
                    'bottomLeft',
                    point,
                  )
                }
              />
            </View>
          ) : null}


          {isProcessing ? (
            <View
              style={
                styles.processingOverlay
              }
            >
              <ActivityIndicator
                size="large"
                color="#18B7AA"
              />

              <Text
                style={
                  styles.processingText
                }
              >
                正在处理画面…
              </Text>
            </View>
          ) : null}
        </View>


        <View
          style={
            styles.imageMetaRow
          }
        >
          <View>
            <Text
              style={
                styles.metaLabel
              }
            >
              当前尺寸
            </Text>

            <Text
              style={
                styles.metaValue
              }
            >
              {workingImage.width}
              {' × '}
              {workingImage.height}
            </Text>
          </View>


          <View
            style={
              styles.statusPill
            }
          >
            <Ionicons
              name="checkmark-circle-outline"
              size={17}
              color="#18B7AA"
            />

            <Text
              style={
                styles.statusPillText
              }
            >
              {selectionEdited
                ? '四角已定位'
                : hasEdited
                  ? '已调整'
                  : '原始画面'}
            </Text>
          </View>
        </View>


        <View
          style={
            styles.selectionInfoRow
          }
        >
          <View
            style={
              styles.selectionInfoCopy
            }
          >
            <View
              style={
                styles.selectionTitleRow
              }
            >
              <Ionicons
                name="scan-outline"
                size={20}
                color="#18B7AA"
              />

              <Text
                style={
                  styles.selectionInfoTitle
                }
              >
                四角定位
              </Text>
            </View>


            <Text
              style={
                styles.selectionInfoText
              }
            >
              {selectionEdited
                ? '四角位置已调整；当前尚未执行透视变换'
                : '拖动四个青绿色控制点，对准纸张四个角'}
            </Text>
          </View>


          <TouchableOpacity
            style={[
              styles.resetSelectionButton,

              !selectionEdited &&
                styles.resetSelectionButtonDisabled,
            ]}
            activeOpacity={0.72}
            disabled={
              !selectionEdited ||
              isProcessing
            }
            onPress={
              resetSelection
            }
          >
            <Text
              style={[
                styles.resetSelectionText,

                !selectionEdited &&
                  styles.resetSelectionTextDisabled,
              ]}
            >
              重置四角
            </Text>
          </TouchableOpacity>
        </View>


        <Text
          style={
            styles.sectionTitle
          }
        >
          画面工具
        </Text>


        <View
          style={
            styles.toolGrid
          }
        >
          <TouchableOpacity
            style={
              styles.toolButton
            }
            onPress={() =>
              rotate(-90)
            }
            disabled={
              isProcessing
            }
            activeOpacity={0.8}
          >
            <View
              style={
                styles.toolIconWrap
              }
            >
              <Ionicons
                name="arrow-undo"
                size={25}
                color="#18B7AA"
              />
            </View>

            <Text
              style={
                styles.toolLabel
              }
            >
              向左旋转
            </Text>
          </TouchableOpacity>


          <TouchableOpacity
            style={
              styles.toolButton
            }
            onPress={() =>
              rotate(90)
            }
            disabled={
              isProcessing
            }
            activeOpacity={0.8}
          >
            <View
              style={
                styles.toolIconWrap
              }
            >
              <Ionicons
                name="arrow-redo"
                size={25}
                color="#18B7AA"
              />
            </View>

            <Text
              style={
                styles.toolLabel
              }
            >
              向右旋转
            </Text>
          </TouchableOpacity>


          <TouchableOpacity
            style={
              styles.toolButton
            }
            onPress={
              cropSquare
            }
            disabled={
              isProcessing
            }
            activeOpacity={0.8}
          >
            <View
              style={
                styles.toolIconWrap
              }
            >
              <Ionicons
                name="scan-outline"
                size={25}
                color="#18B7AA"
              />
            </View>

            <Text
              style={
                styles.toolLabel
              }
            >
              居中裁切
            </Text>
          </TouchableOpacity>


          <TouchableOpacity
            style={
              styles.toolButton
            }
            onPress={reset}
            disabled={
              !hasAnyAdjustment ||
              isProcessing
            }
            activeOpacity={0.8}
          >
            <View
              style={[
                styles.toolIconWrap,

                !hasAnyAdjustment &&
                  styles.toolIconWrapDisabled,
              ]}
            >
              <Ionicons
                name="refresh"
                size={25}
                color={
                  hasAnyAdjustment
                    ? '#18B7AA'
                    : '#B0BEC5'
                }
              />
            </View>

            <Text
              style={[
                styles.toolLabel,

                !hasAnyAdjustment &&
                  styles.toolLabelDisabled,
              ]}
            >
              恢复原图
            </Text>
          </TouchableOpacity>
        </View>


        <View
          style={
            styles.noticeCard
          }
        >
          <Ionicons
            name="information-circle-outline"
            size={20}
            color="#36A3FF"
          />

          <Text
            style={
              styles.noticeText
            }
          >
            现在可以真实拖动四个控制点定位画纸边界。本步骤不会伪造透视效果：如果现在保存，仍保存当前矩形画面；真正的四边形透视校正会在下一步接入。
          </Text>
        </View>


        <TouchableOpacity
          style={[
            styles.saveButton,

            isProcessing &&
              styles.saveButtonDisabled,
          ]}
          onPress={() =>
            void saveArtwork()
          }
          disabled={
            isProcessing
          }
          activeOpacity={0.84}
        >
          {isProcessing ? (
            <ActivityIndicator
              color="#FFFFFF"
            />
          ) : (
            <>
              <Ionicons
                name="flower-outline"
                size={22}
                color="#FFFFFF"
              />

              <Text
                style={
                  styles.saveButtonText
                }
              >
                保存到花园
              </Text>
            </>
          )}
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
      width: '100%',
      maxWidth: 760,
      alignSelf: 'center',
      paddingHorizontal: 24,
      paddingTop: 18,
      paddingBottom: 46,
    },

    topBar: {
      height: 58,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent:
        'space-between',
    },

    iconButton: {
      width: 48,
      height: 48,
      alignItems: 'center',
      justifyContent:
        'center',
    },

    pageTitle: {
      color: '#263238',
      fontSize: 24,
      fontWeight: '800',
    },

    resetButton: {
      minWidth: 48,
      height: 44,
      alignItems: 'center',
      justifyContent:
        'center',
    },

    resetButtonDisabled: {
      opacity: 0.5,
    },

    resetText: {
      color: '#168F86',
      fontSize: 15,
      fontWeight: '700',
    },

    resetTextDisabled: {
      color: '#B0BEC5',
    },

    subtitle: {
      marginTop: 7,
      color: '#78909C',
      fontSize: 16,
      textAlign: 'center',
    },

    imageStage: {
      marginTop: 26,
      width: '100%',
      aspectRatio: 1.08,
      borderRadius: 22,
      overflow: 'hidden',
      backgroundColor:
        '#EEF2F3',
      alignItems: 'center',
      justifyContent:
        'center',
      position: 'relative',
    },

    image: {
      width: '100%',
      height: '100%',
    },

    selectionOverlay: {
      position: 'absolute',
      zIndex: 6,
    },

    selectionEdge: {
      position: 'absolute',
      height: 2,
      borderRadius: 1,
      backgroundColor:
        '#18B7AA',
      zIndex: 6,
    },

    cornerHandle: {
      position: 'absolute',
      width: 38,
      height: 38,
      borderRadius: 19,
      backgroundColor:
        '#FFFFFF',
      borderWidth: 2,
      borderColor:
        '#18B7AA',
      alignItems: 'center',
      justifyContent:
        'center',
      zIndex: 10,
      shadowColor: '#263238',
      shadowOffset: {
        width: 0,
        height: 3,
      },
      shadowOpacity: 0.18,
      shadowRadius: 6,
      elevation: 5,
    },

    cornerHandleInner: {
      width: 14,
      height: 14,
      borderRadius: 7,
      backgroundColor:
        '#18B7AA',
    },

    processingOverlay: {
      ...StyleSheet.absoluteFillObject,
      backgroundColor:
        'rgba(250,251,251,0.78)',
      alignItems: 'center',
      justifyContent:
        'center',
      gap: 12,
      zIndex: 20,
    },

    processingText: {
      color: '#607D8B',
      fontSize: 15,
      fontWeight: '600',
    },

    imageMetaRow: {
      marginTop: 12,
      minHeight: 54,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent:
        'space-between',
    },

    metaLabel: {
      color: '#90A4AE',
      fontSize: 12,
    },

    metaValue: {
      marginTop: 3,
      color: '#455A64',
      fontSize: 14,
      fontWeight: '600',
    },

    statusPill: {
      minHeight: 34,
      borderRadius: 17,
      paddingHorizontal: 12,
      backgroundColor:
        '#E8F8F6',
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
    },

    statusPillText: {
      color: '#168F86',
      fontSize: 13,
      fontWeight: '700',
    },

    selectionInfoRow: {
      marginTop: 12,
      minHeight: 80,
      borderRadius: 16,
      backgroundColor:
        '#FFFFFF',
      borderWidth: 1,
      borderColor:
        '#E3EBED',
      paddingHorizontal: 16,
      paddingVertical: 13,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
    },

    selectionInfoCopy: {
      flex: 1,
    },

    selectionTitleRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 7,
    },

    selectionInfoTitle: {
      color: '#263238',
      fontSize: 15,
      fontWeight: '800',
    },

    selectionInfoText: {
      marginTop: 5,
      color: '#78909C',
      fontSize: 12,
      lineHeight: 18,
    },

    resetSelectionButton: {
      minWidth: 82,
      minHeight: 38,
      borderRadius: 19,
      paddingHorizontal: 12,
      alignItems: 'center',
      justifyContent:
        'center',
      backgroundColor:
        '#EAF8F7',
    },

    resetSelectionButtonDisabled: {
      backgroundColor:
        '#F1F4F5',
    },

    resetSelectionText: {
      color: '#168F86',
      fontSize: 12,
      fontWeight: '800',
    },

    resetSelectionTextDisabled: {
      color: '#B0BEC5',
    },

    sectionTitle: {
      marginTop: 18,
      marginBottom: 12,
      color: '#263238',
      fontSize: 18,
      fontWeight: '800',
    },

    toolGrid: {
      flexDirection: 'row',
      gap: 12,
    },

    toolButton: {
      flex: 1,
      minHeight: 104,
      borderRadius: 18,
      backgroundColor:
        '#FFFFFF',
      borderWidth: 1,
      borderColor:
        '#E3EBED',
      alignItems: 'center',
      justifyContent:
        'center',
      paddingHorizontal: 8,
    },

    toolIconWrap: {
      width: 48,
      height: 48,
      borderRadius: 16,
      alignItems: 'center',
      justifyContent:
        'center',
      backgroundColor:
        '#EAF8F7',
    },

    toolIconWrapDisabled: {
      backgroundColor:
        '#F1F4F5',
    },

    toolLabel: {
      marginTop: 9,
      color: '#455A64',
      fontSize: 13,
      fontWeight: '700',
      textAlign: 'center',
    },

    toolLabelDisabled: {
      color: '#B0BEC5',
    },

    noticeCard: {
      marginTop: 18,
      borderRadius: 16,
      paddingHorizontal: 16,
      paddingVertical: 14,
      backgroundColor:
        '#F2F8FF',
      flexDirection: 'row',
      gap: 10,
    },

    noticeText: {
      flex: 1,
      color: '#607D8B',
      fontSize: 13,
      lineHeight: 20,
    },

    saveButton: {
      marginTop: 24,
      minHeight: 60,
      borderRadius: 19,
      backgroundColor:
        '#18B7AA',
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent:
        'center',
      gap: 10,
    },

    saveButtonDisabled: {
      opacity: 0.65,
    },

    saveButtonText: {
      color: '#FFFFFF',
      fontSize: 18,
      fontWeight: '800',
    },
  });
