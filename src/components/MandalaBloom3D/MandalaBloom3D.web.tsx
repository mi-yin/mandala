import { Asset } from 'expo-asset';

import {
  Canvas,
  useFrame,
  useLoader,
} from '@react-three/fiber';

import {
  useEffect,
  useMemo,
  useRef,
} from 'react';

import {
  ImageSourcePropType,
  StyleSheet,
  View,
} from 'react-native';

import * as THREE from 'three';


type MandalaBloom3DProps = {
  artworkSource: ImageSourcePropType;
  artworkTintColor?: string;
  size?: number;
  accentColor?: string;
  autoPlay?: boolean;
};


type PetalLayerConfig = {
  count: number;

  baseRadius: number;

  length: number;

  phase: number;

  start: number;

  end: number;

  foldAngle: number;

  closedScaleX: number;

  closedScaleY: number;

  closedRadiusScale: number;

  closedZ: number;

  openZ: number;

  /*
   * 这一层花瓣从原曼陀罗
   * 哪个径向区域取纹理。
   *
   * 0 = 图案中心
   * 1 = 图案最外缘
   */
  sourceInnerRadius: number;

  sourceOuterRadius: number;

  /*
   * 完全盛开后仍然保留的
   * 向花心弯曲角度。
   */
  openCurlAngle: number;

  /*
   * 花瓣左右边缘的杯状弧度。
   */
  openCupDepth: number;
};


const FLOWER_RADIUS = 2.24;

/*
 * 实际可见曼陀罗通常不会铺满整张正方形贴图，
 * 四周会有一圈透明留白。
 *
 * 所以纹理映射不要使用 0.50 的满半径，
 * 否则外层会采到很多空白。
 */
const MANDALA_EFFECTIVE_TEXTURE_RADIUS = 0.42;


/*
 * ==========================
 * 两层曼陀罗花瓣
 * ==========================
 *
 * 外层 8 瓣
 * -> 原曼陀罗外圈纹路
 *
 * 内层 7 瓣
 * -> 原曼陀罗中心 + 中圈纹路
 *
 * 不再使用第三层，
 * 也不再单独使用中心圆盘。
 */

/*
 * ==========================
 * 花型重构版 v4.3 · 外层立体包裹精修
 * ==========================
 *
 * 两层花瓣：
 *
 * 外层 8 片
 * 内层 7 片
 *
 * 中央还有一个很小的托片，
 * 但它不算第三层，
 * 只使用内层中心纹样遮住空隙。
 */

/*
 * v4.7 anti-windmill geometry:
 * 外瓣改为固定参考宽度 + 仅末端圆弧顶。
 */
const OUTER_LAYER: PetalLayerConfig = {
  /*
   * 从 12 片降低为 8 片。
   *
   * 单片更宽，
   * 曼陀罗外圈纹路也更完整。
   */
  count: 8,

  /*
   * 外层根部深入花心附近，
   * 和内层产生明显压叠。
   */
  baseRadius: 0.46,

  /*
   * 保持最终花朵直径。
   */
  length: 1.78,

  phase: 0,

  /*
   * 外层先开。
   */
  start: 0.20,

  end: 2.70,

  /*
   * 花苞阶段包裹。
   */
  foldAngle: 1.46,

  closedScaleX: 0.24,

  closedScaleY: 0.80,

  closedRadiusScale: 0.08,

  closedZ: 0.12,

  /*
   * 最终外层稍低。
   */
  openZ: -0.006,

  /*
   * 曼陀罗外部主纹样。
   */
  sourceInnerRadius: 0.38,

  sourceOuterRadius: 0.90,

  /*
   * v4.3：外层主体仍然舒展，
   * 但整片形成更明显的浅杯状体积。
   *
   * 重点不是把整瓣折回来，
   * 而是让左右边缘 + 顶部边缘同时、对称地
   * 朝花心轻轻收拢。
   */
  openCurlAngle: 0.37,

  openCupDepth: 0.150,
};


const INNER_LAYER: PetalLayerConfig = {
  /*
   * v4.2 花心自然化：
   *
   * 由 6 片改成 7 片。
   * 奇数瓣不会再天然形成三组
   * 对穿的直径方向，能明显减弱 X 型交叉感。
   */
  count: 7,

  /*
   * 不再从绝对中心点长出。
   *
   * 改成围绕花心的小圆环起瓣，
   * 让 7 片花瓣真正“围住”中心。
   */
  baseRadius: 0.15,

  /*
   * 比原来的 1.56 略短，
   * 减少内瓣彼此穿过花心后继续伸出的感觉。
   */
  length: 1.40,

  /*
   * 7 瓣的半步错相。
   *
   * 2π / 7 的一半就是 π / 7，
   * 可以避开与外层花瓣正对。
   */
  phase:
    Math.PI / 7,

  /*
   * 开花时间轴保持原来的节奏。
   */
  start: 0.58,

  end: 3.45,

  /*
   * 仍然保持内层花苞最紧，
   * 但稍微收一点，避免中心绞成一团。
   */
  foldAngle: 1.55,

  closedScaleX: 0.19,

  closedScaleY: 0.76,

  closedRadiusScale: 0.20,

  closedZ: 0.26,

  /*
   * 盛开后略高于外层，
   * 形成“一片压一片”的花心层次。
   */
  openZ: 0.018,

  /*
   * 继续使用曼陀罗中心 + 中圈纹路。
   * 映射方案不重做。
   */
  sourceInnerRadius: 0.00,

  sourceOuterRadius: 0.56,

  /*
   * 保留包心感，但比上一版稍微柔和，
   * 防止内层过度弯曲后再次互相穿插。
   */
  openCurlAngle: 0.44,

  openCupDepth: 0.092,
};


/*
 * ==========================
 * v6.2 中央第二层 + 花瓣式连续绽放
 * ==========================
 *
 * 原则：
 * - 只出现在花心附近，不参与最外圈轮廓；
 * - 只占整体花头中间约一半范围；
 * - 用更宽、更短的小内瓣增强‘花感’；
 * - 展开节奏略晚于连续底层，避免一开始就显得拥挤。
 */
const V61_CENTER_INNER_LAYER: PetalLayerConfig = {
  count: 7,
  baseRadius: 0.10,
  length: 1.00,
  phase: Math.PI / 7,
  start: 1.18,
  end: 3.42,
  foldAngle: 1.48,
  closedScaleX: 0.22,
  closedScaleY: 0.77,
  closedRadiusScale: 0.22,
  closedZ: 0.22,
  openZ: 0.115,
  sourceInnerRadius: 0.00,
  sourceOuterRadius: 0.47,
  openCurlAngle: 0.34,
  openCupDepth: 0.095,
};




function sourceToUri(
  source:
    ImageSourcePropType,
) {
  if (
    typeof source ===
    'number'
  ) {
    return Asset
      .fromModule(
        source,
      )
      .uri;
  }


  if (
    Array.isArray(
      source,
    )
  ) {
    return (
      source[0]
        ?.uri ??
      ''
    );
  }


  return (
    source?.uri ??
    ''
  );
}


function clamp01(
  value: number,
) {
  return Math.min(
    1,

    Math.max(
      0,

      value,
    ),
  );
}


function easeInOutCubic(
  value: number,
) {
  if (
    value <
    0.5
  ) {
    return (
      4 *
      value *
      value *
      value
    );
  }


  return (
    1 -
    Math.pow(
      -2 *
        value +
        2,

      3,
    ) /
      2
  );
}


function easeOutCubic(
  value: number,
) {
  return (
    1 -
    Math.pow(
      1 -
        value,

      3,
    )
  );
}


/*
 * 比普通 cubic 更柔和的五次缓动。
 *
 * 主要用于：
 * 盛开状态 → 转正状态
 *
 * 避免动作中间出现明显的
 * “停一下再继续”。
 */
function smootherStep(
  value: number,
) {
  const t =
    clamp01(
      value,
    );

  return (
    t *
    t *
    t *
    (
      t *
      (
        t * 6 -
        15
      ) +
      10
    )
  );
}


function layerProgress(
  elapsed: number,

  start: number,

  end: number,

  stagger = 0,
) {
  return easeInOutCubic(
    clamp01(
      (
        elapsed -
        start -
        stagger
      ) /
        (
          end -
          start
        ),
    ),
  );
}


/*
 * ==========================
 * 单片 3D 花瓣
 * ==========================
 *
 * 每片花瓣是真正独立的
 * BufferGeometry。
 *
 * UV 不是把整张曼陀罗
 * 重复贴到每片花瓣。
 *
 * 而是根据完全盛开后的
 * 世界坐标来计算 UV。
 *
 * 因此：
 *
 * 花苞时：
 * 图案随着花瓣折起来。
 *
 * 盛开时：
 * 不同花瓣使用同一个作品投影；轮廓和遮挡仍会裁去部分边缘，
 * 并非把原图逐像素完整还原。
 */


/*
 * v4.6 true rounded-cap outer petal geometry:
 * broad shoulder + true oval cap + subtle petal-to-petal length variance,
 * while preserving the existing bloom timeline and mandala UV system.
 */
/*
 * ==========================
 * v5.3 natural petal refinement
 * ==========================
 *
 * 基于 v5.2：
 *
 * - 半开花心减少螺旋堆叠
 * - 外瓣顶部更宽、更圆
 * - 外瓣整体浅杯状体积增强
 * - 叶片加入轻微 3D 弯曲
 *
 * 保留：
 *
 * - v5.2 S 形主枝
 * - 当前颜色和明亮度
 * - 曼陀罗分区纹理映射
 * - 开花时间轴
 * - 花头转正时间轴
 */


/** v5.4 radial petals + continuous artwork
 * Local +Y grows radially. One artwork plane supplies every layer.
 * Separate petalUv coordinates describe the root, tip and side edges.
 */
function petalRestTransform(config: PetalLayerConfig, index: number) {
  const inner = config === INNER_LAYER;
  const sign = index % 2 === 0 ? 1 : -1;
  const variation = Math.sin((index + 1) * 1.93 + config.count * 0.71);
  const angle = Math.PI * 2 * index / config.count + config.phase;
  const radius = config.baseRadius + variation * 0.0015;
  const position = new THREE.Vector3(
    Math.cos(angle) * radius, Math.sin(angle) * radius,
    config.openZ + (inner ? 0.014 : -0.004) +
      sign * (inner ? 0.008 : 0.006) + variation * 0.002,
  );
  const rotation = new THREE.Euler(
    sign * 0.0012 + variation * 0.0008,
    variation * 0.0008 + (inner ? 0.006 : 0),
    angle - Math.PI / 2 + (inner ? 0.018 : 0),
    'ZYX',
  );
  return new THREE.Matrix4().compose(position,
    new THREE.Quaternion().setFromEuler(rotation), new THREE.Vector3(1, 1, 1));
}

function calibratePetalUV(geometry: THREE.BufferGeometry, config: PetalLayerConfig, index: number) {
  deformPetalGeometry(geometry, 1, config, index);
  const position = geometry.getAttribute('position');
  const uv = geometry.getAttribute('uv') as THREE.BufferAttribute;
  const transform = petalRestTransform(config, index);
  const vertex = new THREE.Vector3();
  const scale = MANDALA_EFFECTIVE_TEXTURE_RADIUS / FLOWER_RADIUS;
  for (let i = 0; i < position.count; i++) {
    vertex.fromBufferAttribute(position, i).applyMatrix4(transform);
    uv.setXY(i, clamp01(0.5 + vertex.x * scale), clamp01(0.5 + vertex.y * scale));
  }
  uv.needsUpdate = true;
}

function createPetalGeometry(
  config:
    PetalLayerConfig,

  petalIndex:
    number,

  artworkOutlineProfile?:
    Float32Array |
    null,
) {
  const radialSegments =
    32;


  const widthSegments =
    21;


  const angle =
    (
      Math.PI *
      2 *
      petalIndex /
      config.count
    ) +
    config.phase;


  const isInnerPetal =
    config === INNER_LAYER ||
    config === V61_CENTER_INNER_LAYER;


  /*
   * v4.6：外层只保留极轻微的长度差。
   * 目的是打破 8 个花瓣尖端完全落在同一圆周
   * 造成的机械八角星感，而不是制造随机凌乱。
   */
  const outerLengthVariance =
    isInnerPetal
      ? 1
      : 1 +
        0.006 *
        Math.sin(
          petalIndex *
          2.173 +
          0.40,
        );


  const positions:
    number[] =
    [];


  const uvs:
    number[] =
    [];


  /*
   * 花瓣顶点位置参数。
   *
   * s:
   * 根部 0 -> 尖端 1
   *
   * t:
   * 左侧 -1 -> 右侧 1
   *
   * 后面的动画会依靠它们实现
   * 根部 -> 中段 -> 尖端
   * 的连续舒展。
   */
  const vertexS:
    number[] =
    [];


  const vertexT:
    number[] =
    [];


  const indices:
    number[] =
    [];


  for (
    let row = 0;

    row <=
    radialSegments;

    row += 1
  ) {
    const s =
      row /
      radialSegments;


    const petalLength =
      config.length *
      outerLengthVariance;


    const localY =
      petalLength *
      s;


    const globalRadius =
      config.baseRadius +
      localY;


    /*
     * ======================
     * v2 自然花瓣轮廓
     * ======================
     *
     * 根部：
     * 足够宽，避免中心漏空。
     *
     * 中部：
     * 最饱满。
     *
     * 尖端：
     * 圆润收口，但不过分尖。
     */

    const sinShape =
      Math.sin(
        Math.PI *
        s,
      );


    const baseSilhouette =
      0.72 +

      0.38 *
        Math.pow(
          Math.max(
            0,
            sinShape,
          ),

          0.72,
        ) +

      0.10 *
        s -

      0.08 *
        Math.pow(
          s,

          3,
        );


    /*
     * 内层根部更宽，
     * 保证围住花心。
     */
    const rootBoost =
      isInnerPetal
        ? THREE.MathUtils.lerp(
            1.06,

            1.00,

            Math.pow(
              s,

              0.66,
            ),
          )

        : THREE.MathUtils.lerp(
            1.12,

            1.00,

            Math.pow(
              s,

              0.66,
            ),
          );


    /*
     * ======================
     * v4.7：柔和宽瓣 / 去风车轮廓
     * ======================
     *
     * v4.6 的问题不是“圆头不够”，而是外瓣仍使用
     * 随半径不断扩张的扇形宽度。8 片花瓣组合后，
     * 肩部会变成明显的放射尖角，看起来像风车。
     *
     * v4.7 对外层改用近似恒定的参考宽度：
     * 根部较窄 -> 中段饱满 -> 顶部保持宽圆。
     * 不再随着 globalRadius 持续向两侧张开。
     */
    const innerRootBoost =
      THREE.MathUtils.lerp(
        1.06,
        1.00,
        Math.pow(
          s,
          0.66,
        ),
      );


    const innerSilhouette =
      baseSilhouette * innerRootBoost *
      Math.sqrt(Math.max(0.0004, 1 - Math.pow(clamp01((s - 0.70) / 0.30), 2)));


    const outerBodyOpen =
      smootherStep(
        clamp01(
          s / 0.42,
        ),
      );


    const outerShoulderSoft =
      smootherStep(
        clamp01(
          (
            s - 0.70
          ) / 0.30,
        ),
      );


    /*
     * 外瓣宽度曲线：
     * 0.72 -> 1.08 -> 0.88
     *
     * 最顶部依旧很宽，不会收成尖叶；
     * 但肩部也不会像 v4.6 那样横向炸开。
     */
    /*
     * ==========================
     * v5.3 更宽、更柔和的外瓣顶部
     * ==========================
     *
     * 顶部不再过早收窄，
     * 配合下面的椭圆圆头形成
     * 更接近芍药 / 牡丹的宽圆瓣。
     */
    const outerSilhouette =
      THREE.MathUtils.lerp(0.42, 1.0, smootherStep(clamp01(s / 0.50))) *
      Math.sqrt(Math.max(0.0004, 1 - Math.pow(clamp01((s - 0.64) / 0.36), 2)));


    const silhouette =
      isInnerPetal
        ? innerSilhouette
        : outerSilhouette;


    /*
     * 内层仍允许随半径自然展开。
     *
     * 外层改成“固定参考半径”计算宽度，
     * 这是去掉风车 / 扇叶感的关键。
     */
    const innerSectorHalfWidth =
      globalRadius *
      Math.tan(
        Math.PI /
          config.count *
          1.15,
      );


    const outerReferenceRadius =
      config.baseRadius +
      petalLength *
      0.64;


    const outerSectorHalfWidth =
      outerReferenceRadius *
      Math.tan(
        Math.PI /
          config.count *
          1.15,
      );


    const sectorHalfWidth =
      isInnerPetal
        ? innerSectorHalfWidth
        : outerSectorHalfWidth;


    for (
      let col = 0;

      col <
      widthSegments;

      col += 1
    ) {
      const t =
        (
          col /
          (
            widthSegments -
            1
          )
        ) *
          2 -
        1;


      /*
       * ======================
       * v4.7：柔和圆弧顶
       * ======================
       *
       * 只在最末端 14% 做圆弧回缩。
       * v4.6 从 76% 就开始大幅回缩，容易让肩部形成
       * 旋转刀片一样的尖角。这里把圆头限制在真正的
       * 花瓣顶部，主体保持宽而柔和。
       */
      const absT =
        Math.abs(
          t,
        );


      const outerCapZone =
        isInnerPetal
          ? 0
          : smootherStep(
              clamp01(
                (
                  s - 0.82
                ) / 0.18,
              ),
            );


      const capEllipse =
        isInnerPetal
          ? 0
          : Math.pow(
              absT,
              1.75,
            );


      const outerCapInset = 0;


      const petalLocalY =
        localY -
        outerCapInset;


      /*
       * 圆头边缘只做很轻的横向收束。
       */
      const outerSideSoftening = 1;


      let localX =
        t *
        sectorHalfWidth *
        silhouette *
        outerSideSoftening;


      let shapedPetalLocalY =
        petalLocalY;


      /*
       * ==========================
       * v5.5：几何级曼陀罗外轮廓
       * ==========================
       *
       * v5.4 只裁了纹理 alpha，花瓣 Mesh 本身仍然是
       * 8 片宽圆瓣，所以侧视 / 半侧视时仍像一张圆盘。
       *
       * v5.5 不再只“隐藏像素”，而是直接修改外瓣顶点：
       * - 从用户作品提取 360° 外轮廓半径；
       * - 按当前顶点在整朵花中的真实角度查轮廓；
       * - 只从外瓣 58% 以后逐渐生效，根部结构完全保留；
       * - 凹进去的地方 Mesh 本身也凹进去，凸出的瓣尖真正伸出去。
       *
       * 因此最终轮廓不再由“8 片宽瓣的圆周”决定，
       * 而由当前曼陀罗作品本身决定。
       */
      if (
        !isInnerPetal &&
        artworkOutlineProfile &&
        artworkOutlineProfile.length > 16
      ) {
        const radialDistance =
          config.baseRadius +
          petalLocalY;

        const worldX =
          Math.cos(angle) * radialDistance +
          Math.sin(angle) * localX;

        const worldY =
          Math.sin(angle) * radialDistance -
          Math.cos(angle) * localX;

        let globalAngle =
          Math.atan2(
            worldY,
            worldX,
          );

        if (globalAngle < 0) {
          globalAngle += Math.PI * 2;
        }

        const profilePosition =
          globalAngle /
          (Math.PI * 2) *
          artworkOutlineProfile.length;

        const profileIndex0 =
          Math.floor(profilePosition) %
          artworkOutlineProfile.length;

        const profileIndex1 =
          (profileIndex0 + 1) %
          artworkOutlineProfile.length;

        const profileMix =
          profilePosition -
          Math.floor(profilePosition);

        const radiusFactor =
          THREE.MathUtils.lerp(
            artworkOutlineProfile[profileIndex0],
            artworkOutlineProfile[profileIndex1],
            profileMix,
          );

        /*
         * 只塑造外 42% 的轮廓。
         * 这样花苞根部和花心连接不会被图片边缘拉坏。
         */
        const outlineWeight =
          smootherStep(
            clamp01(
              (s - 0.58) /
              0.42,
            ),
          );

        const targetRadialDistance =
          radialDistance *
          radiusFactor;

        const targetLocalY =
          targetRadialDistance -
          config.baseRadius;

        shapedPetalLocalY =
          THREE.MathUtils.lerp(
            petalLocalY,
            targetLocalY,
            outlineWeight,
          );

        /*
         * 同时轻微缩放切向宽度，
         * 避免凹口被相邻宽瓣横向“补回去”。
         */
        localX =
          THREE.MathUtils.lerp(
            localX,
            localX * radiusFactor,
            outlineWeight * 0.82,
          );
      }


      /*
       * 中间脉络略微隆起，
       * 让花瓣不是完全平面。
       */
      const midrib =
        (
          1 -
          Math.pow(
            Math.abs(
              t,
            ),

            1.55,
          )
        ) *
        Math.sin(
          Math.PI *
          s,
        ) *
        0.105;


      /*
       * 花瓣尖端有一点
       * 自然下垂。
       */
      const tipDroop =
        -0.06 *
        Math.pow(
          s,

          2.35,
        );


      /*
       * 两侧略低于中脉，
       * 增加一点横向弧度。
       */
      const sideCurve =
        -0.025 *
        Math.pow(
          Math.abs(
            t,
          ),

          1.6,
        ) *
        Math.sin(
          Math.PI *
          s,
        );


      const localZ =
        midrib +
        tipDroop +
        sideCurve;


      positions.push(
        localX,

        shapedPetalLocalY,

        localZ,
      );


      vertexS.push(
        s,
      );


      vertexT.push(
        t,
      );


      // Filled from the actual open pose below.
      uvs.push(0.5, 0.5);

    }
  }


  /*
   * 将规则网格拼成三角形。
   */

  for (
    let row = 0;

    row <
    radialSegments;

    row += 1
  ) {
    for (
      let col = 0;

      col <
      widthSegments -
        1;

      col += 1
    ) {
      const a =
        row *
          widthSegments +
        col;


      const b =
        a + 1;


      const c =
        a +
        widthSegments;


      const d =
        c + 1;


      indices.push(
        a,

        c,

        b,


        b,

        c,

        d,
      );
    }
  }


  const geometry =
    new THREE
      .BufferGeometry();


  geometry.setAttribute(
    'position',

    new THREE
      .Float32BufferAttribute(
        positions,

        3,
      ),
  );


  geometry.setAttribute(
    'uv',

    new THREE
      .Float32BufferAttribute(
        uvs,

        2,
      ),
  );


  geometry.setIndex(
    indices,
  );


  /*
   * 保存完全盛开状态的顶点。
   *
   * 后面的花苞 / 半开 / 盛开
   * 都从这里重新计算。
   */
  geometry.userData.basePositions =
    Float32Array.from(
      positions,
    );


  geometry.userData.vertexS =
    Float32Array.from(
      vertexS,
    );


  geometry.userData.vertexT =
    Float32Array.from(
      vertexT,
    );


  geometry.setAttribute('petalUv', new THREE.Float32BufferAttribute(
    vertexS.flatMap((s, i) => [(vertexT[i] + 1) / 2, s]), 2,
  ));
  calibratePetalUV(geometry, config, petalIndex);
  return geometry;
}




/*
 * ==========================
 * 中央花心托片
 * ==========================
 *
 * 这不是第三层花瓣。
 *
 * 它只负责遮住
 * 两层花瓣根部中央的小空隙。
 *
 * 同时使用原曼陀罗
 * 最中心的一小圈纹样。
 */
function createCenterRosetteGeometry() {
  const radialSegments =
    6;


  const angularSegments =
    56;


  /*
   * v5.2 center closure + organic stem
   *
   * 花心只扩大少量，
   * 用来遮住半开过程里的中心缝隙，
   * 仍然不是第三层花瓣。
   */
  const radius =
    0.232;


  const positions:
    number[] =
    [];


  const uvs:
    number[] =
    [];


  const indices:
    number[] =
    [];


  for (
    let ring = 0;

    ring <=
    radialSegments;

    ring += 1
  ) {
    const radialT =
      ring /
      radialSegments;


    for (
      let segment = 0;

      segment <=
      angularSegments;

      segment += 1
    ) {
      const angle =
        (
          segment /
          angularSegments
        ) *
        Math.PI *
        2;


      /*
       * 外缘有非常轻微的 7 瓣波形，
       * 避免看起来像硬圆盘。
       */
      const scallop =
        1 +

        0.038 *
          Math.pow(
            radialT,

            2,
          ) *
          Math.cos(
            angle *
              7 +

            Math.PI /
              7,
          );


      const r =
        radius *
        radialT *
        scallop;


      const x =
        Math.cos(
          angle,
        ) *
        r;


      const y =
        Math.sin(
          angle,
        ) *
        r;


      /*
       * 中央稍微隆起。
       */
      const z =
        0.060 *
          (
            1 -
            Math.pow(
              radialT,

              1.70,
            )
          ) +

        0.008 *
          Math.sin(
            Math.PI *
            radialT,
          );


      positions.push(
        x,
        y,
        z,
      );


      /*
       * 只取曼陀罗中心纹路。
       */
      const scale = MANDALA_EFFECTIVE_TEXTURE_RADIUS / FLOWER_RADIUS;
      const rotatedX = Math.cos(0.010) * x - Math.sin(0.010) * y;
      const rotatedY = Math.sin(0.010) * x + Math.cos(0.010) * y;
      uvs.push(0.5 + rotatedX * scale, 0.5 + rotatedY * scale);
    }
  }


  const rowSize =
    angularSegments +
    1;


  for (
    let ring = 0;

    ring <
    radialSegments;

    ring += 1
  ) {
    for (
      let segment = 0;

      segment <
      angularSegments;

      segment += 1
    ) {
      const a =
        ring *
          rowSize +
        segment;


      const b =
        a + 1;


      const c =
        a +
        rowSize;


      const d =
        c + 1;


      indices.push(
        a,
        c,
        b,

        b,
        c,
        d,
      );
    }
  }


  const geometry =
    new THREE.BufferGeometry();


  geometry.setAttribute(
    'position',

    new THREE.Float32BufferAttribute(
      positions,

      3,
    ),
  );


  geometry.setAttribute(
    'uv',

    new THREE.Float32BufferAttribute(
      uvs,

      2,
    ),
  );


  geometry.setIndex(
    indices,
  );


  geometry.setAttribute('petalUv', new THREE.Float32BufferAttribute(
    Array.from({ length: positions.length / 3 }, () => [0.5, 0.5]).flat(), 2,
  ));
  geometry.computeVertexNormals();
  return geometry;
}


function createLayerGeometries(
  config:
    PetalLayerConfig,

  artworkOutlineProfile?:
    Float32Array |
    null,
) {
  return Array.from(
    {
      length:
        config.count,
    },

    (
      _,

      index,
    ) =>
      createPetalGeometry(
        config,

        index,

        artworkOutlineProfile,
      ),
  );
}


/*
 * ==========================
 * 叶子
 * ==========================
 */

function createLeafGeometry() {
  // v6.13: 内部细分曲面，使中脉和两侧都能真正弯曲。
  const positions: number[] = [], colors: number[] = [], indices: number[] = [];
  const rows = 32, columns = 12;
  for (let row = 0; row <= rows; row += 1) {
    const t = row / rows;
    const arch = Math.sin(Math.PI * t);
    const width = Math.max(0.0005, 0.31 * Math.pow(arch, 0.85) * (1 - 0.18 * t));
    for (let col = 0; col <= columns; col += 1) {
      const u = col / columns * 2 - 1;
      const x = width * u + 0.065 * t * t;
      const y = 1.534 * t; // v6.16: 长度增加 18%，宽度和展开时机保持不变。
      const z = 0.15 * arch - 0.07 * t * t * t
        - 0.085 * arch * Math.pow(Math.abs(u), 1.4)
        + 0.055 * u * arch * t;
      positions.push(x, y, z);
      // 淡主脉与边缘明暗，保留原绿色材质。
      const shade = 0.89 + 0.065 * (1 - u * u)
        + 0.045 * Math.exp(-u * u * 180) * arch;
      colors.push(shade, shade, shade);
      if (row < rows && col < columns) {
        const a = row * (columns + 1) + col, b = a + columns + 1;
        indices.push(a, a + 1, b, a + 1, b + 1, b);
      }
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  geometry.computeBoundingSphere();
  return geometry;
}


/*
 * ==========================
 * 弯曲花枝
 * ==========================
 */

function createTubeGeometry(
  points: THREE.Vector3[],
  radius: number,
  tapered = false,
) {
  const curve = new THREE.CatmullRomCurve3(points);
  const geometry = new THREE.TubeGeometry(curve, 64, radius, 12, false);
  if (tapered) {
    const position = geometry.getAttribute('position') as THREE.BufferAttribute;
    // v6.19: 顶部细、下部稍粗，末端保持完整管径。
    for (let ring = 0; ring <= 64; ring += 1) {
      const t = ring / 64;
      const center = curve.getPointAt(t);
      const scale = 0.68 + 0.35 * smootherStep(t);
      for (let side = 0; side <= 12; side += 1) {
        const i = ring * 13 + side;
        position.setXYZ(i,
          center.x + (position.getX(i) - center.x) * scale,
          center.y + (position.getY(i) - center.y) * scale,
          center.z + (position.getZ(i) - center.z) * scale);
      }
    }
    position.needsUpdate = true;
    geometry.computeVertexNormals();
    geometry.computeBoundingSphere();
  }
  return geometry;
}


/*
 * ==========================
 * 花瓣材质
 * ==========================
 */


function getPetalBaseColor(
  tintColor?: string,
) {
  const color =
    new THREE.Color(
      tintColor ??
      '#F4FAF8',
    );


  const white =
    new THREE.Color(
      '#FFFFFF',
    );


  color.lerp(
    white,
    tintColor
      ? 0.74
      : 0.42,
  );


  return color;
}


/*
 * ==========================
 * 合成曼陀罗纹理
 * ==========================
 *
 * 原图如果是：
 *
 * 黑色线稿
 * +
 * 透明背景
 *
 * 就先在 Canvas 上铺一层
 * 浅色花瓣底色，
 * 再把曼陀罗绘制上去。
 *
 * 最后得到一张完整、不透明的纹理。
 *
 * 因此：
 *
 * - 不会整朵发黑
 * - 不需要额外白色底层 Mesh
 * - 不会有白边辉光
 * - 不会出现三层 Mesh 深度冲突
 */
/*
 * ==========================
 * v5.4 曼陀罗真实外轮廓遮罩
 * ==========================
 *
 * 之前 createCompositedTexture 会先把整张正方形 Canvas
 * 填满浅色底，再覆盖用户作品。这样虽然解决了透明区域发黑，
 * 但也把“作品原本透明的外部区域”变成了实体花瓣底色。
 * 多片外瓣完全展开后，这些底色会连成一个近似圆盘。
 *
 * 这里先从原作品的小尺寸副本中提取最外缘：
 * - 透明 PNG：直接使用 alpha 找到每个角度最外侧的有效像素；
 * - 不透明白底图：自动估计边缘背景色，再用颜色差找轮廓；
 * - 只取“外轮廓”，内部透明洞不会被挖掉，因此花瓣仍然是完整实体；
 * - 最后把同一轮廓写回合成纹理的 alpha。
 *
 * 结果：完全盛开后，整朵花的最外缘跟随用户所选曼陀罗本身，
 * 而不再由 8 片几何花瓣拼成一个规则圆盘。
 */
function extractArtworkGeometryOutlineProfile(
  sourceImage: any,
) {
  if (
    typeof document === 'undefined' ||
    !sourceImage
  ) {
    return null;
  }

  const probeSize = 420;
  const probe = document.createElement('canvas');
  probe.width = probeSize;
  probe.height = probeSize;

  const context = probe.getContext('2d', {
    willReadFrequently: true,
  });

  if (!context) {
    return null;
  }

  context.clearRect(0, 0, probeSize, probeSize);
  context.drawImage(sourceImage, 0, 0, probeSize, probeSize);

  let imageData: ImageData;

  try {
    imageData = context.getImageData(0, 0, probeSize, probeSize);
  } catch {
    return null;
  }

  const data = imageData.data;
  const pixelAt = (x: number, y: number) => {
    const offset = (y * probeSize + x) * 4;
    return [
      data[offset],
      data[offset + 1],
      data[offset + 2],
      data[offset + 3],
    ] as const;
  };

  /*
   * 判断透明背景；如果是纸张 / 白底作品，
   * 则用边缘平均色估计背景。
   */
  let borderSamples = 0;
  let transparentBorderSamples = 0;
  let borderR = 0;
  let borderG = 0;
  let borderB = 0;
  let opaqueBorderSamples = 0;
  const borderStep = 7;

  const sampleBorder = (x: number, y: number) => {
    const [r, g, b, a] = pixelAt(x, y);
    borderSamples += 1;

    if (a < 40) {
      transparentBorderSamples += 1;
    } else {
      borderR += r;
      borderG += g;
      borderB += b;
      opaqueBorderSamples += 1;
    }
  };

  for (let i = 0; i < probeSize; i += borderStep) {
    sampleBorder(i, 0);
    sampleBorder(i, probeSize - 1);
    sampleBorder(0, i);
    sampleBorder(probeSize - 1, i);
  }

  const hasTransparentBackground =
    transparentBorderSamples /
    Math.max(1, borderSamples) >
    0.34;

  const bgR = borderR / Math.max(1, opaqueBorderSamples);
  const bgG = borderG / Math.max(1, opaqueBorderSamples);
  const bgB = borderB / Math.max(1, opaqueBorderSamples);

  const bins = 360;
  const rawRadii = new Float32Array(bins);
  const cx = (probeSize - 1) * 0.5;
  const cy = (probeSize - 1) * 0.5;
  const half = probeSize * 0.5;

  for (let y = 0; y < probeSize; y += 1) {
    for (let x = 0; x < probeSize; x += 1) {
      const [r, g, b, a] = pixelAt(x, y);
      let foreground = false;

      if (hasTransparentBackground) {
        foreground = a > 24;
      } else if (a > 24) {
        const dr = r - bgR;
        const dg = g - bgG;
        const db = b - bgB;
        const colorDistance = Math.sqrt(dr * dr + dg * dg + db * db);
        const luminance = 0.2126 * r + 0.7152 * g + 0.0722 * b;
        const bgLuminance = 0.2126 * bgR + 0.7152 * bgG + 0.0722 * bgB;

        foreground =
          colorDistance > 22 ||
          luminance < bgLuminance - 16;
      }

      if (!foreground) {
        continue;
      }

      const nx = (x - cx) / half;
      const ny = (y - cy) / half;
      const radius = Math.sqrt(nx * nx + ny * ny);

      if (radius < 0.12 || radius > 1.34) {
        continue;
      }

      let angle = Math.atan2(ny, nx);
      if (angle < 0) {
        angle += Math.PI * 2;
      }

      const bin = Math.min(
        bins - 1,
        Math.floor(angle / (Math.PI * 2) * bins),
      );

      if (radius > rawRadii[bin]) {
        rawRadii[bin] = radius;
      }
    }
  }

  const values = Array.from(rawRadii);
  const validIndices = values
    .map((value, index) => value > 0.15 ? index : -1)
    .filter((index) => index >= 0);

  if (validIndices.length < bins * 0.50) {
    return null;
  }

  /* 补齐少数没有命中的角度。 */
  for (let i = 0; i < bins; i += 1) {
    if (values[i] > 0.15) {
      continue;
    }

    let leftValue = 0;
    let rightValue = 0;

    for (let d = 1; d < bins / 3; d += 1) {
      const li = (i - d + bins) % bins;
      if (values[li] > 0.15) {
        leftValue = values[li];
        break;
      }
    }

    for (let d = 1; d < bins / 3; d += 1) {
      const ri = (i + d) % bins;
      if (values[ri] > 0.15) {
        rightValue = values[ri];
        break;
      }
    }

    values[i] =
      leftValue && rightValue
        ? (leftValue + rightValue) * 0.5
        : leftValue || rightValue || 0.86;
  }

  /*
   * 只做小窗口平滑，去掉像素锯齿，
   * 但保留曼陀罗本身的凹凸瓣尖。
   */
  const smoothed = new Float32Array(bins);
  const smoothRadius = 3;

  for (let i = 0; i < bins; i += 1) {
    let sum = 0;
    let weightSum = 0;

    for (let d = -smoothRadius; d <= smoothRadius; d += 1) {
      const index = (i + d + bins) % bins;
      const weight = smoothRadius + 1 - Math.abs(d);
      sum += values[index] * weight;
      weightSum += weight;
    }

    smoothed[i] = sum / weightSum;
  }

  const sorted = Array.from(smoothed).sort((a, b) => a - b);
  const outerReference =
    sorted[Math.floor(sorted.length * 0.985)] ||
    Math.max(...sorted);

  if (!Number.isFinite(outerReference) || outerReference <= 0.2) {
    return null;
  }

  const normalized = new Float32Array(bins);

  for (let i = 0; i < bins; i += 1) {
    const rawFactor = smoothed[i] / outerReference;

    /*
     * v5.5 特意把凹凸差异放大一点。
     * 原始 PNG 的外沿变化往往只有几个像素，
     * 直接照搬在手机尺寸上几乎看不出来。
     * 这里放大到肉眼能看见，但仍限制在安全范围内。
     */
    normalized[i] = THREE.MathUtils.clamp(
      1 - (1 - rawFactor) * 1.45,
      0.74,
      1.015,
    );
  }

  return normalized;
}


function applyArtworkSilhouetteMask(
  sourceImage: any,
  targetContext: CanvasRenderingContext2D,
  targetWidth: number,
  targetHeight: number,
) {
  if (typeof document === 'undefined') {
    return;
  }

  const probeSize = 384;
  const probe = document.createElement('canvas');
  probe.width = probeSize;
  probe.height = probeSize;

  const probeContext = probe.getContext('2d', {
    willReadFrequently: true,
  });

  if (!probeContext) {
    return;
  }

  probeContext.clearRect(0, 0, probeSize, probeSize);
  probeContext.drawImage(sourceImage, 0, 0, probeSize, probeSize);

  let pixels: Uint8ClampedArray;

  try {
    pixels = probeContext.getImageData(
      0,
      0,
      probeSize,
      probeSize,
    ).data;
  } catch {
    /*
     * 极少数跨域图片会让 Canvas 进入 tainted 状态。
     * 此时宁可保留旧行为，也不要让作品加载失败。
     */
    return;
  }

  const pixelAt = (x: number, y: number) => {
    const i = (y * probeSize + x) * 4;
    return [
      pixels[i],
      pixels[i + 1],
      pixels[i + 2],
      pixels[i + 3],
    ] as const;
  };

  /*
   * 先判断是否存在真正的透明背景。
   * 只检查最外圈，避免作品中心本身有透明区域造成误判。
   */
  let borderSamples = 0;
  let transparentBorderSamples = 0;
  let borderR = 0;
  let borderG = 0;
  let borderB = 0;
  let opaqueBorderSamples = 0;
  const borderStep = 6;

  const sampleBorder = (x: number, y: number) => {
    const [r, g, b, a] = pixelAt(x, y);
    borderSamples += 1;

    if (a < 40) {
      transparentBorderSamples += 1;
    } else {
      borderR += r;
      borderG += g;
      borderB += b;
      opaqueBorderSamples += 1;
    }
  };

  for (let i = 0; i < probeSize; i += borderStep) {
    sampleBorder(i, 0);
    sampleBorder(i, probeSize - 1);
    sampleBorder(0, i);
    sampleBorder(probeSize - 1, i);
  }

  const hasTransparentBackground =
    transparentBorderSamples / Math.max(1, borderSamples) > 0.36;

  const bgR = borderR / Math.max(1, opaqueBorderSamples);
  const bgG = borderG / Math.max(1, opaqueBorderSamples);
  const bgB = borderB / Math.max(1, opaqueBorderSamples);

  const angleBins = 360;
  const radii = new Float32Array(angleBins);
  const hits = new Uint16Array(angleBins);
  const cx = (probeSize - 1) * 0.5;
  const cy = (probeSize - 1) * 0.5;
  const half = probeSize * 0.5;

  for (let y = 0; y < probeSize; y += 1) {
    for (let x = 0; x < probeSize; x += 1) {
      const [r, g, b, a] = pixelAt(x, y);

      let foreground = false;

      if (hasTransparentBackground) {
        foreground = a > 24;
      } else if (a > 24) {
        /*
         * 白底 / 浅色纸底兼容：
         * 用与边缘背景的颜色距离抓住线稿和用户涂色。
         */
        const dr = r - bgR;
        const dg = g - bgG;
        const db = b - bgB;
        const colorDistance = Math.sqrt(dr * dr + dg * dg + db * db);
        const luminance = 0.2126 * r + 0.7152 * g + 0.0722 * b;
        const bgLuminance = 0.2126 * bgR + 0.7152 * bgG + 0.0722 * bgB;

        foreground =
          colorDistance > 24 ||
          luminance < bgLuminance - 18;
      }

      if (!foreground) {
        continue;
      }

      const nx = (x - cx) / half;
      const ny = (y - cy) / half;
      const radius = Math.sqrt(nx * nx + ny * ny);

      /*
       * 角落里的偶发噪点不参与轮廓。
       */
      if (radius < 0.10 || radius > 1.30) {
        continue;
      }

      let angle = Math.atan2(ny, nx);
      if (angle < 0) {
        angle += Math.PI * 2;
      }

      const bin = Math.min(
        angleBins - 1,
        Math.floor(angle / (Math.PI * 2) * angleBins),
      );

      if (radius > radii[bin]) {
        radii[bin] = radius;
      }
      hits[bin] += 1;
    }
  }

  const validCount = Array.from(radii).filter((value) => value > 0.15).length;

  /*
   * 轮廓信息过少时直接回退，防止异常图片被裁坏。
   */
  if (validCount < angleBins * 0.45) {
    return;
  }

  /*
   * 补齐少数没有命中的角度。
   */
  const filled = Array.from(radii);
  for (let i = 0; i < angleBins; i += 1) {
    if (filled[i] > 0.15) {
      continue;
    }

    let left = i;
    let right = i;

    for (let d = 1; d < angleBins / 4; d += 1) {
      const li = (i - d + angleBins) % angleBins;
      const ri = (i + d) % angleBins;

      if (filled[li] > 0.15) {
        left = li;
        break;
      }
    }

    for (let d = 1; d < angleBins / 4; d += 1) {
      const ri = (i + d) % angleBins;
      if (filled[ri] > 0.15) {
        right = ri;
        break;
      }
    }

    const leftValue = filled[left] || 0.82;
    const rightValue = filled[right] || leftValue;
    filled[i] = (leftValue + rightValue) * 0.5;
  }

  /*
   * 轻微圆周平滑：去掉像素锯齿，但保留曼陀罗的瓣尖 / 波浪边。
   */
  const smoothed = new Float32Array(angleBins);
  const smoothRadius = 3;

  for (let i = 0; i < angleBins; i += 1) {
    let sum = 0;
    let weightSum = 0;

    for (let d = -smoothRadius; d <= smoothRadius; d += 1) {
      const index = (i + d + angleBins) % angleBins;
      const weight = smoothRadius + 1 - Math.abs(d);
      sum += filled[index] * weight;
      weightSum += weight;
    }

    smoothed[i] = THREE.MathUtils.clamp(
      sum / weightSum + 0.012,
      0.34,
      1.16,
    );
  }

  const mask = document.createElement('canvas');
  mask.width = targetWidth;
  mask.height = targetHeight;
  const maskContext = mask.getContext('2d');

  if (!maskContext) {
    return;
  }

  const targetCx = targetWidth * 0.5;
  const targetCy = targetHeight * 0.5;
  const targetHalfX = targetWidth * 0.5;
  const targetHalfY = targetHeight * 0.5;

  maskContext.clearRect(0, 0, targetWidth, targetHeight);
  maskContext.beginPath();

  for (let i = 0; i < angleBins; i += 1) {
    const angle = i / angleBins * Math.PI * 2;
    const radius = smoothed[i];
    const x = targetCx + Math.cos(angle) * radius * targetHalfX;
    const y = targetCy + Math.sin(angle) * radius * targetHalfY;

    if (i === 0) {
      maskContext.moveTo(x, y);
    } else {
      maskContext.lineTo(x, y);
    }
  }

  maskContext.closePath();
  maskContext.fillStyle = '#FFFFFF';
  maskContext.fill();

  /*
   * 用 destination-in 只裁最外轮廓。
   * 内部仍保留浅色底 + 用户图案，不会变成镂空线稿。
   */
  targetContext.save();
  targetContext.globalCompositeOperation = 'destination-in';
  targetContext.drawImage(mask, 0, 0);
  targetContext.restore();
}

function createCompositedTexture(
  sourceTexture:
    THREE.Texture,

  tintColor?:
    string,
) {
  if (
    typeof document ===
      'undefined' ||
    !sourceTexture.image
  ) {
    const cloned =
      sourceTexture.clone();


    cloned.needsUpdate =
      true;


    return cloned;
  }


  const image:
    any =
    sourceTexture.image;


  const sourceWidth =
    image.naturalWidth ??
    image.videoWidth ??
    image.width ??
    1024;


  const sourceHeight =
    image.naturalHeight ??
    image.videoHeight ??
    image.height ??
    1024;


  const maxTextureSide =
    1536;


  const textureScale =
    Math.min(
      1,

      maxTextureSide /
        Math.max(
          sourceWidth,

          sourceHeight,
        ),
    );


  const width =
    Math.max(
      1,

      Math.round(
        sourceWidth *
        textureScale,
      ),
    );


  const height =
    Math.max(
      1,

      Math.round(
        sourceHeight *
        textureScale,
      ),
    );


  const canvas =
    document.createElement(
      'canvas',
    );


  canvas.width =
    width;


  canvas.height =
    height;


  const context =
    canvas.getContext(
      '2d',
    );


  if (!context) {
    const cloned =
      sourceTexture.clone();


    cloned.needsUpdate =
      true;


    return cloned;
  }


  const baseColor =
    getPetalBaseColor(
      tintColor,
    );


  context.fillStyle =
    `#${baseColor.getHexString()}`;


  context.fillRect(
    0,
    0,
    width,
    height,
  );


  context.drawImage(
    image,
    0,
    0,
    width,
    height,
  );


  /*
   * ==========================
   * v5.6：保留原图边缘线稿
   * ==========================
   *
   * v5.4 / v5.5 会再次根据自动识别出的外轮廓去裁 texture alpha。
   * 但几何轮廓已经在 createPetalGeometry() 中完成重塑，
   * 再裁一次纹理会产生“二次切边”：原图最外圈线稿、圆点和细小装饰
   * 会在自动遮罩边界处被截断，因此最终线条和原始曼陀罗不一致。
   *
   * v5.6 保留 v5.5 的几何外形，不再对合成纹理做 alpha 切割。
   * 外形由 Mesh 决定，原始曼陀罗线稿完整地贴在 Mesh 上。
   * 这样不会增加新的花瓣层，也不会叠加第二套线稿。
   */


  const result =
    new THREE.CanvasTexture(
      canvas,
    );


  result.colorSpace =
    THREE.SRGBColorSpace;


  result.wrapS =
    THREE.ClampToEdgeWrapping;


  result.wrapT =
    THREE.ClampToEdgeWrapping;


  result.minFilter =
    THREE.LinearMipmapLinearFilter;


  result.magFilter =
    THREE.LinearFilter;


  result.generateMipmaps =
    true;


  result.anisotropy =
    6;


  result.needsUpdate =
    true;


  return result;
}



/*
 * ==========================
 * v6.0 单层连续曼陀罗花
 * ==========================
 *
 * 目标：
 * - 花头只保留一张连续曲面，不再切成外瓣 / 内瓣；
 * - 最终外轮廓直接来自用户原始曼陀罗；
 * - UV 从头到尾不切片，原图线条连续；
 * - 绽放只改变顶点 XYZ，完全展开后 XY 回到原图轮廓；
 * - 最终仅保留很浅的 Z 起伏，避免变成完全平的贴纸。
 */
type ContinuousArtworkProfile = {
  radii: Float32Array;
  outerReference: number;
};

function extractArtworkContinuousProfile(
  sourceImage: any,
): ContinuousArtworkProfile | null {
  if (
    typeof document === 'undefined' ||
    !sourceImage
  ) {
    return null;
  }

  const probeSize = 720;
  const probe = document.createElement('canvas');
  probe.width = probeSize;
  probe.height = probeSize;

  const context = probe.getContext('2d', {
    willReadFrequently: true,
  });

  if (!context) {
    return null;
  }

  context.clearRect(0, 0, probeSize, probeSize);
  context.drawImage(sourceImage, 0, 0, probeSize, probeSize);

  let imageData: ImageData;

  try {
    imageData = context.getImageData(0, 0, probeSize, probeSize);
  } catch {
    return null;
  }

  const data = imageData.data;
  const pixelAt = (x: number, y: number) => {
    const offset = (y * probeSize + x) * 4;
    return [
      data[offset],
      data[offset + 1],
      data[offset + 2],
      data[offset + 3],
    ] as const;
  };

  /*
   * 透明 PNG 直接使用 alpha；
   * 如果是白底 / 浅色底，则从图片四边估计背景色。
   */
  let borderSamples = 0;
  let transparentBorderSamples = 0;
  let borderR = 0;
  let borderG = 0;
  let borderB = 0;
  let opaqueBorderSamples = 0;
  const borderStep = 8;

  const sampleBorder = (x: number, y: number) => {
    const [r, g, b, a] = pixelAt(x, y);
    borderSamples += 1;

    if (a < 36) {
      transparentBorderSamples += 1;
      return;
    }

    borderR += r;
    borderG += g;
    borderB += b;
    opaqueBorderSamples += 1;
  };

  for (let i = 0; i < probeSize; i += borderStep) {
    sampleBorder(i, 0);
    sampleBorder(i, probeSize - 1);
    sampleBorder(0, i);
    sampleBorder(probeSize - 1, i);
  }

  const hasTransparentBackground =
    transparentBorderSamples /
      Math.max(1, borderSamples) >
    0.30;

  const bgR = borderR / Math.max(1, opaqueBorderSamples);
  const bgG = borderG / Math.max(1, opaqueBorderSamples);
  const bgB = borderB / Math.max(1, opaqueBorderSamples);
  const bgLuminance =
    0.2126 * bgR +
    0.7152 * bgG +
    0.0722 * bgB;

  /*
   * 720 个方向约每 0.5° 取一个半径。
   * 这里不再像 v5.5 那样人为放大凹凸，只忠实记录原图边缘。
   */
  const bins = 720;
  const rawRadii = new Float32Array(bins);
  const cx = (probeSize - 1) * 0.5;
  const cy = (probeSize - 1) * 0.5;
  const half = probeSize * 0.5;

  for (let y = 0; y < probeSize; y += 1) {
    for (let x = 0; x < probeSize; x += 1) {
      const [r, g, b, a] = pixelAt(x, y);
      let foreground = false;

      if (hasTransparentBackground) {
        foreground = a > 16;
      } else if (a > 16) {
        const dr = r - bgR;
        const dg = g - bgG;
        const db = b - bgB;
        const colorDistance = Math.sqrt(
          dr * dr + dg * dg + db * db,
        );
        const luminance =
          0.2126 * r +
          0.7152 * g +
          0.0722 * b;

        foreground =
          colorDistance > 16 ||
          luminance < bgLuminance - 10;
      }

      if (!foreground) {
        continue;
      }

      /*
       * +Y 指向图片上方。
       * radius=1 代表从图片中心到正方形边缘的距离。
       */
      const nx = (x - cx) / half;
      const ny = (cy - y) / half;
      const radius = Math.sqrt(nx * nx + ny * ny);

      if (radius < 0.06 || radius > 1.36) {
        continue;
      }

      let angle = Math.atan2(ny, nx);
      if (angle < 0) {
        angle += Math.PI * 2;
      }

      const bin = Math.min(
        bins - 1,
        Math.floor(angle / (Math.PI * 2) * bins),
      );

      if (radius > rawRadii[bin]) {
        rawRadii[bin] = radius;
      }
    }
  }

  const values = Array.from(rawRadii);
  const validCount = values.filter((value) => value > 0.10).length;

  if (validCount < bins * 0.46) {
    return null;
  }

  /* 只补齐少量没直接命中的方向。 */
  for (let i = 0; i < bins; i += 1) {
    if (values[i] > 0.10) {
      continue;
    }

    let leftValue = 0;
    let rightValue = 0;

    for (let d = 1; d < bins / 3; d += 1) {
      const index = (i - d + bins) % bins;
      if (values[index] > 0.10) {
        leftValue = values[index];
        break;
      }
    }

    for (let d = 1; d < bins / 3; d += 1) {
      const index = (i + d) % bins;
      if (values[index] > 0.10) {
        rightValue = values[index];
        break;
      }
    }

    values[i] =
      leftValue && rightValue
        ? (leftValue + rightValue) * 0.5
        : leftValue || rightValue || 0.88;
  }

  /*
   * 仅三点轻平滑：消除像素锯齿，但不改变曼陀罗原本的瓣尖 / 凹口。
   * 额外只留约 0.25% 的安全余量，避免黑色外轮廓刚好被三角形边缘裁半。
   */
  const radii = new Float32Array(bins);
  const safetyPadding = 0.0025;

  for (let i = 0; i < bins; i += 1) {
    const prev = values[(i - 1 + bins) % bins];
    const curr = values[i];
    const next = values[(i + 1) % bins];

    radii[i] = THREE.MathUtils.clamp(
      (prev + curr * 2 + next) / 4 + safetyPadding,
      0.18,
      1.02,
    );
  }

  const sorted = Array.from(radii).sort((a, b) => a - b);
  const outerReference =
    sorted[Math.floor(sorted.length * 0.995)] ||
    Math.max(...sorted);

  if (!Number.isFinite(outerReference) || outerReference <= 0.2) {
    return null;
  }

  return {
    radii,
    outerReference,
  };
}

function sampleContinuousProfileRadius(
  profile: ContinuousArtworkProfile | null,
  angle: number,
) {
  if (!profile || profile.radii.length < 8) {
    return 0.90;
  }

  const normalizedAngle =
    ((angle % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
  const position =
    normalizedAngle / (Math.PI * 2) * profile.radii.length;
  const index0 = Math.floor(position) % profile.radii.length;
  const index1 = (index0 + 1) % profile.radii.length;
  const mix = position - Math.floor(position);

  return THREE.MathUtils.lerp(
    profile.radii[index0],
    profile.radii[index1],
    mix,
  );
}

function createContinuousMandalaGeometry(
  profile: ContinuousArtworkProfile | null,
) {
  /*
   * 单张连续网格：
   * - 288 个圆周段保住外缘细节；
   * - 34 个径向段用于花苞 -> 盛开的柔性弯曲。
   */
  const angleSegments = 288;
  const radialSegments = 34;

  const positions: number[] = [0, 0, 0];
  const uvs: number[] = [0.5, 0.5];
  const petalUvs: number[] = [0.5, 0];
  const vertexRadius: number[] = [0];
  const vertexAngle: number[] = [0];
  const indices: number[] = [];

  const outerReference =
    profile?.outerReference ??
    0.90;

  for (let ring = 1; ring <= radialSegments; ring += 1) {
    const q = ring / radialSegments;

    for (let segment = 0; segment < angleSegments; segment += 1) {
      const angle =
        segment / angleSegments * Math.PI * 2;
      const sourceBoundaryRadius =
        sampleContinuousProfileRadius(profile, angle);

      /*
       * 最终 XY 与原图半径一一对应。
       * 不再有“哪一层取哪一圈纹理”的重映射。
       */
      const worldBoundaryRadius =
        FLOWER_RADIUS *
        sourceBoundaryRadius /
        outerReference;
      const worldRadius =
        worldBoundaryRadius * q;
      const sourceRadius =
        sourceBoundaryRadius * q;

      const cos = Math.cos(angle);
      const sin = Math.sin(angle);

      positions.push(
        cos * worldRadius,
        sin * worldRadius,
        0,
      );

      /*
       * UV 直接回到原图坐标。
       * Three.js 的 TextureLoader 会按 UV 方向处理 image flip，
       * 因而这里与当前项目既有 UV 方向保持一致。
       */
      uvs.push(
        clamp01(0.5 + cos * sourceRadius * 0.5),
        clamp01(0.5 + sin * sourceRadius * 0.5),
      );

      /*
       * 单层版本不再伪造左右花瓣边缘。
       * shader 只保留径向的根部/顶部明暗，避免整张曼陀罗出现方向性亮带。
       */
      petalUvs.push(
        0.5,
        q,
      );

      vertexRadius.push(q);
      vertexAngle.push(angle);
    }
  }

  /* 中心连接第一圈。 */
  for (let segment = 0; segment < angleSegments; segment += 1) {
    const next = (segment + 1) % angleSegments;
    indices.push(
      0,
      1 + segment,
      1 + next,
    );
  }

  /* 圆环之间组成连续三角网格，没有花瓣切缝。 */
  for (let ring = 1; ring < radialSegments; ring += 1) {
    const currentStart = 1 + (ring - 1) * angleSegments;
    const nextStart = 1 + ring * angleSegments;

    for (let segment = 0; segment < angleSegments; segment += 1) {
      const next = (segment + 1) % angleSegments;
      const a = currentStart + segment;
      const b = currentStart + next;
      const c = nextStart + segment;
      const d = nextStart + next;

      indices.push(
        a, c, b,
        b, c, d,
      );
    }
  }

  const geometry = new THREE.BufferGeometry();

  geometry.setAttribute(
    'position',
    new THREE.Float32BufferAttribute(positions, 3),
  );

  geometry.setAttribute(
    'uv',
    new THREE.Float32BufferAttribute(uvs, 2),
  );

  geometry.setAttribute(
    'petalUv',
    new THREE.Float32BufferAttribute(petalUvs, 2),
  );

  geometry.setIndex(indices);

  geometry.userData.basePositions =
    Float32Array.from(positions);
  geometry.userData.vertexRadius =
    Float32Array.from(vertexRadius);
  geometry.userData.vertexAngle =
    Float32Array.from(vertexAngle);
  geometry.userData.lastContinuousOpen = -1;

  geometry.computeVertexNormals();
  geometry.computeBoundingSphere();

  return geometry;
}

function deformContinuousMandalaGeometry(
  geometry: THREE.BufferGeometry,
  open: number,
  variant: 'outer' | 'inner' = 'outer',
) {
  const progress = clamp01(open);
  const cacheKey = `v625-${variant}-${progress.toFixed(5)}`;
  if (geometry.userData.lastContinuousCacheKey === cacheKey) return;
  const attribute = geometry.getAttribute('position') as THREE.BufferAttribute;
  const positions = attribute.array as Float32Array;
  const base = geometry.userData.basePositions as Float32Array;
  const radii = geometry.userData.vertexRadius as Float32Array;
  const angles = geometry.userData.vertexAngle as Float32Array;
  if (!base || !radii || !angles) return;

  // v6.12: 保留完整连续轮廓和 UV；用有厚度感的杯形终态代替放平。
  const inner = variant === 'inner';
  const count = inner ? 7 : 8;
  const fold = inner ? 1.57 : 1.47;
  for (let i = 0; i < attribute.count; i += 1) {
    const q = radii[i];
    const angle = angles[i];
    const radius = Math.hypot(base[i * 3], base[i * 3 + 1]);
    // v6.22: 连续、不完全对称的瓣区，不切开 UV 或裁掉外缘。
    const petalPhase = angle * count + 0.10 * Math.sin(angle * 3);
    const core = 0.5 + 0.5 * Math.cos(petalPhase);
    // 仅在这里缓动一次；根部先舒展，外缘略晚，不突然翻平。
    const delay = (inner ? 0.08 : 0.13) * Math.pow(q, 1.4)
      + 0.045 * q * q * (0.5 + 0.5 * Math.sin(angle * 3 + 0.4))
      + 0.022 * q * q * (1 - core)
      // 内层各瓣区轻微错峰，根部相连，所有区域仍在同一结束时刻舒展完。
      + (inner ? 0.055 * q * q * (0.5 + 0.5 * Math.sin(angle * 3 + 0.8)) : 0);
    const local = smootherStep(clamp01((progress - delay) / (1 - delay)));
    const closed = 1 - local;
    const center = inner ? 0.035 : 0;
    // 外层边缘抬高约 0.7，内层稍深；瓣心与侧缘连续起伏。
    const restZ = (inner ? 0.20 : 0.14) * q * q
      + (inner ? 0.48 : 0.56) * Math.pow(q, 3.2)
      + (inner ? 0.15 : 0.085) * Math.pow(q, 2.5) * core
      // 两侧略内翘、瓣区高低错落；基底仍为已认可的杯形。
      + (inner ? 0.19 : 0.14) * Math.pow(q, 2.2) * (1 - core)
      + (inner ? 0.055 : 0.045) * Math.pow(q, 2.5)
        * Math.sin(angle * 3 + (inner ? 0.6 : 0));
    // v6.25: 整张内层曲面局部起伏，UV、索引和真实外边界全部保留。
    // 侧缘在半开时稍晚松开；局部卷曲在花苞和盛开两端均为零。
    const innerCurl = inner
      ? 0.09 * Math.sin(Math.PI * local) * Math.pow(q, 2.4) * (1 - core)
      : 0;
    const restBend = radius > 0.00001 ? Math.atan2(restZ, radius) : 0;
    const bend = THREE.MathUtils.lerp(
      fold * (0.08 + 0.92 * Math.pow(q, 1.18)), restBend, local,
    ) + innerCurl;
    // 终态 XY 精确回到原轮廓：增加弧度不会裁掉外缘纹样。
    const length = THREE.MathUtils.lerp(radius, Math.hypot(radius, restZ), local);
    const shoulder = 1 + closed * (inner ? 0.022 : 0.032)
      * Math.pow(Math.max(0, Math.sin(Math.PI * q)), 1.3) * (0.72 + 0.28 * core);
    const narrow = 1 - closed * (inner ? 0.075 : 0.050)
      * (1 - core) * Math.pow(q, 1.3);
    const warp = closed * 0.010 * Math.sin(angle * count) * Math.pow(q, 1.35);
    const r = length * Math.cos(bend) * shoulder * narrow;
    positions[i * 3] = Math.cos(angle + warp) * r;
    positions[i * 3 + 1] = Math.sin(angle + warp) * r;
    // 中段的轻微饱满度随舒展自然退去，避免两张花面同步翻平。
    const unfurlLift = (inner ? 0.065 : 0.085) * Math.sin(Math.PI * local)
      * Math.pow(Math.sin(Math.PI * q), 2) * core;
    positions[i * 3 + 2] = center + length * Math.sin(bend) + unfurlLift
      + closed * (inner ? 0.045 : 0.060)
        * Math.pow(Math.max(0, Math.sin(Math.PI * q)), 1.05) * (0.76 + 0.24 * core);
  }
  attribute.needsUpdate = true;
  geometry.computeVertexNormals();
  geometry.computeBoundingSphere();
  geometry.userData.lastContinuousCacheKey = cacheKey;
}

type PetalMaterialRole =
  | 'outer'
  | 'inner'
  | 'center';


/*
 * ==========================
 * v5.0c 纹理底色提亮 + 柔光薄花瓣材质
 * ==========================
 *
 * 颜色仍然完全来自用户作品纹理。
 * 这里不写死花瓣颜色，只调整：
 *
 * - 粗糙度
 * - 高光
 * - 薄透感
 * - 层间受光
 *
 * v5.0b 将透射强度收敛，避免浅色作品被材质压灰；
 * 用户已经涂色的 RGB 仍然直接来自 artwork texture；
 * 只把透明区域的默认花瓣底色稍微提亮。
 */

/*
 * ==========================
 * v5.0d GPU 中性底色提亮
 * ==========================
 *
 * 黑色线稿：
 * 不提亮。
 *
 * 红 / 蓝 / 紫 / 绿等用户涂色：
 * 不做固定颜色替换。
 *
 * 灰色 / 灰白纸底：
 * 明显抬向白色。
 *
 * 这一处理发生在 GPU，
 * 不会再阻塞页面几秒钟。
 */
/*
 * ==========================
 * v5.0f bright artwork petals
 * ==========================
 *
 * 原则：
 *
 * 1. 用户真正涂的颜色继续保留
 * 2. 中性灰 / 灰白纸底明显变亮
 * 3. 黑色线稿仍然清楚
 * 4. 不重新引入 CPU 全图像素循环
 */
/*
 * ==========================
 * v5.1 soft petal depth
 * ==========================
 *
 * 目标：
 * 1. 保留 v5.0f 已经得到的明亮底色
 * 2. 保留用户真实涂色
 * 3. 不重新压黑
 * 4. 增加柔和层次：
 *    - 根部浅阴影
 *    - 中部轻微鼓起亮面
 *    - 边缘/顶部薄透感
 *    - 线稿从纯黑变更柔和一点
 */
function applyPetalNeutralLift(
  shader:
    any,
) {
  shader.vertexShader = shader.vertexShader
    .replace('#include <common>', '#include <common>\nattribute vec2 petalUv;\nvarying vec2 vPetalLocalUv;')
    .replace('#include <begin_vertex>', '#include <begin_vertex>\nvPetalLocalUv = petalUv;');
  shader.fragmentShader = shader.fragmentShader.replace(
    '#include <common>', '#include <common>\nvarying vec2 vPetalLocalUv;',
  );
  const marker = '#include <map_fragment>';


  if (
    !shader.fragmentShader
      .includes(
        marker,
      )
  ) {
    return;
  }


  shader.fragmentShader =
    shader.fragmentShader
      .replace(
        marker,

        `${marker}

        float mandalaMaxChannel =
          max(
            max(
              diffuseColor.r,
              diffuseColor.g
            ),
            diffuseColor.b
          );

        float mandalaMinChannel =
          min(
            min(
              diffuseColor.r,
              diffuseColor.g
            ),
            diffuseColor.b
          );

        float mandalaChroma =
          mandalaMaxChannel -
          mandalaMinChannel;

        float mandalaLuminance =
          dot(
            diffuseColor.rgb,
            vec3(
              0.2126,
              0.7152,
              0.0722
            )
          );

        /*
         * 1) 识别中性灰 / 灰白底
         */
        float mandalaNeutralMask =
          1.0 -
          smoothstep(
            0.070,
            0.205,
            mandalaChroma
          );

        /*
         * 2) 只对非纯黑线稿的中灰以上区域强提亮
         */
        float mandalaPaperMask =
          smoothstep(
            0.055,
            0.30,
            mandalaLuminance
          );

        float mandalaLiftMask =
          mandalaNeutralMask *
          mandalaPaperMask;

        float mandalaTargetLuma =
          mix(
            0.86,
            1.0,
            smoothstep(
              0.16,
              0.72,
              mandalaLuminance
            )
          );

        vec3 mandalaNeutralTarget =
          vec3(
            mandalaTargetLuma
          );

        diffuseColor.rgb =
          mix(
            diffuseColor.rgb,
            mandalaNeutralTarget,
            mandalaLiftMask *
            0.95
          );

        /*
         * 3) 彩色区域做非常轻的提亮，
         *    不改色相，只防止显脏。
         */
        float mandalaColorMask =
          smoothstep(
            0.08,
            0.22,
            mandalaChroma
          );

        float mandalaColorLift =
          mandalaColorMask *
          smoothstep(
            0.08,
            0.55,
            mandalaLuminance
          ) *
          0.08;

        diffuseColor.rgb =
          mix(
            diffuseColor.rgb,
            vec3(1.0),
            mandalaColorLift
          );

        /*
         * 4) 把最黑的中性线稿稍微软成深灰，
         *    避免整体画面过“死黑”。
         *
         *    注意：
         *    这里只对中性灰黑线起作用，
         *    不会去洗白真实彩色区域。
         */
        float mandalaLineMask =
          mandalaNeutralMask *
          (
            1.0 -
            smoothstep(
              0.00,
              0.15,
              mandalaLuminance
            )
          );

        diffuseColor.rgb =
          mix(
            diffuseColor.rgb,
            vec3(0.20),
            mandalaLineMask *
            0.32
          );

        /*
         * 5) 花瓣局部层次（基于贴图 UV）
         *
         *    目标：
         *    - 根部略暗一点 → 有层间压叠感
         *    - 中部略亮一点 → 有鼓起感
         *    - 边缘/顶部微亮 → 像薄花瓣透光
         */
        vec2 mandalaUv = vPetalLocalUv;

        float petalX =
          abs(
            mandalaUv.x - 0.5
          ) * 2.0;

        float petalY =
          clamp(
            mandalaUv.y,
            0.0,
            1.0
          );

        /*
         * 根部浅阴影
         * 只做很浅，不能再把底压黑。
         */
        float petalRootShade =
          (
            1.0 -
            smoothstep(
              0.06,
              0.34,
              petalY
            )
          ) *
          (
            0.65 +
            0.35 *
            (
              1.0 -
              smoothstep(
                0.0,
                0.85,
                petalX
              )
            )
          );

        diffuseColor.rgb *=
          (
            1.0 -
            petalRootShade *
            0.085
          );

        /*
         * 中部鼓起亮面
         */
        float petalMidGlow =
          (
            1.0 -
            smoothstep(
              0.14,
              0.92,
              petalX
            )
          ) *
          smoothstep(
            0.12,
            0.34,
            petalY
          ) *
          (
            1.0 -
            smoothstep(
              0.82,
              1.0,
              petalY
            )
          );

        diffuseColor.rgb =
          mix(
            diffuseColor.rgb,
            vec3(1.0),
            petalMidGlow *
            0.055
          );

        /*
         * 左右边缘薄透感
         */
        float petalSideTranslucency =
          smoothstep(
            0.58,
            0.98,
            petalX
          ) *
          smoothstep(
            0.16,
            0.92,
            petalY
          );

        diffuseColor.rgb =
          mix(
            diffuseColor.rgb,
            vec3(1.0),
            petalSideTranslucency *
            0.060
          );

        /*
         * 顶部边缘微亮
         */
        float petalTipGlow =
          smoothstep(
            0.72,
            0.98,
            petalY
          ) *
          (
            0.45 +
            0.55 *
            smoothstep(
              0.35,
              0.95,
              petalX
            )
          );

        diffuseColor.rgb =
          mix(
            diffuseColor.rgb,
            vec3(1.0),
            petalTipGlow *
            0.050
          );
        `,
      );
}


function PetalMesh({
  geometry,

  texture,

  role = 'outer',
}: {
  geometry:
    THREE.BufferGeometry;

  texture:
    THREE.Texture;

  role?:
    PetalMaterialRole;
}) {
  const isOuter =
    role === 'outer';

  const isInner =
    role === 'inner';

  /*
   * v6.11：进一步压缩两层材质差异，让颜色更统一。
   * 第二层的层次只来自几何高度/弯曲，不再靠材质亮度区分，
   * 避免同一张用户作品看起来像两种颜色。
   */
  const roughness =
    role === 'center'
      ? 0.52
      : 0.52;

  const clearcoat = 0.06;

  /*
   * v5.0e bright petal base:
   *
   * 先关闭物理透射，
   * 保证用户原作品颜色不会被压黑。
   */
  const transmission =
    0;

  const thickness =
    0;

  const specularIntensity =
    role === 'center'
      ? 0.40
      : 0.40;

  const sheen = 0.12;

  /*
   * 使用同一张真实作品纹理做极轻的中性自发光，
   * 只抬亮浅色像素和用户本身的颜色，
   * 黑色线稿仍然保持黑。
   *
   * 这样阴影仍然存在，
   * 但不会再把整片花瓣压成灰色。
   */
  const emissiveIntensity =
    role === 'center'
      ? 0.44
      : 0.44;

  return (
    <mesh
      geometry={
        geometry
      }

      castShadow
      receiveShadow
    >
      <meshPhysicalMaterial
        map={
          texture
        }

        onBeforeCompile={
          applyPetalNeutralLift
        }
        customProgramCacheKey={() => 'mandala-v60-single-continuous-shading'}

        /*
         * 白色只作为材质乘色，
         * 不改变用户作品本身的 RGB。
         */
        color="#FFFFFF"

        /*
         * v5.0f:
         * 保持作品纹理更接近原始明度，
         * 避免最终 Tone Mapping 再次压暗浅色。
         */
        toneMapped={
          false
        }

        emissive="#FFFFFF"

        emissiveMap={
          texture
        }

        emissiveIntensity={
          emissiveIntensity
        }

        roughness={
          roughness
        }

        metalness={
          0
        }

        clearcoat={
          clearcoat
        }

        clearcoatRoughness={
          0.58
        }

        transmission={
          transmission
        }

        thickness={
          thickness
        }

        ior={
          1.34
        }

        specularIntensity={
          specularIntensity
        }

        sheen={
          sheen
        }

        sheenRoughness={
          0.82
        }

        sheenColor="#FFFFFF"

        /*
         * v6.0：唯一连续花面不再进行 alpha 二次切边。
         * 最外轮廓已经由连续 Mesh 本身严格跟随原图；
         * 纹理保持完整，避免再次把外圈线稿切断。
         */
        alphaTest={
          0
        }

        transparent={
          false
        }

        side={
          THREE.DoubleSide
        }
      />
    </mesh>
  );
}


/*
 * ==========================
 * 整株曼陀罗花
 * ==========================
 */


/*
 * ==========================
 * 花瓣真实 3D 曲面形变
 * ==========================
 *
 * 包含：
 * - 根部先打开
 * - 中段随后舒展
 * - 尖端最后打开
 * - 盛开后仍向花心弯曲
 * - 左右边缘保持杯状曲率
 */
function deformPetalGeometry(
  geometry:
    THREE.BufferGeometry,

  open:
    number,

  config:
    PetalLayerConfig,

  petalIndex:
    number,
) {
  if (geometry.userData.lastDeformOpen === open) return;
  const attribute =
    geometry
      .attributes
      .position as
      THREE.BufferAttribute;


  const positions =
    attribute
      .array as
      Float32Array;


  const basePositions =
    geometry
      .userData
      .basePositions as
      Float32Array;


  const vertexS =
    geometry
      .userData
      .vertexS as
      Float32Array;


  const vertexT =
    geometry
      .userData
      .vertexT as
      Float32Array;


  if (
    !basePositions ||
    !vertexS ||
    !vertexT
  ) {
    return;
  }


  const openState =
    smootherStep(
      open,
    );


  const isOuterLayer =
    config ===
    OUTER_LAYER;


  const isInnerLayer =
    config === INNER_LAYER ||
    config === V61_CENTER_INNER_LAYER;


  const petalAlternation =
    Math.cos(
      petalIndex *
      Math.PI,
    );


  const petalSoftVariation =
    Math.sin(
      petalIndex *
      1.618 +
      0.7,
    );


  const normalizedCurl =
    clamp01(
      config.openCurlAngle /
      0.55,
    );


  for (
    let i = 0;

    i <
    attribute.count;

    i += 1
  ) {
    const x0 =
      basePositions[
        i * 3
      ];


    const y0 =
      basePositions[
        i * 3 + 1
      ];


    const z0 =
      basePositions[
        i * 3 + 2
      ];


    const s =
      vertexS[i];


    const t =
      vertexT[i];


    /*
     * 越靠近尖端，
     * 开始舒展得越晚。
     */
    const tipDelay =
      0.22 *
      Math.pow(
        s,
        1.35,
      );


    const localOpen =
      smootherStep(
        clamp01(
          (
            open -
            tipDelay
          ) /
          (
            1 -
            tipDelay
          ),
        ),
      );


    const closed =
      1 -
      localOpen;


    /*
     * 花苞阶段的强弯曲。
     */
    const closedBend =
      config.foldAngle *
      closed *
      (
        0.08 +
        0.92 *
        Math.pow(
          s,
          1.18,
        )
      );


    /*
     * 完全盛开以后
     * 仍然保留向花心弯曲。
     */
    const openBend =
      config.openCurlAngle *
      openState *
      (
        0.08 +
        0.92 *
        Math.pow(
          s,
          1.22,
        )
      );


    /*
     * 尖端额外向中心回勾。
     */
    const tipHook =
      config.openCurlAngle *
      (
        isOuterLayer
          ? 0.10
          : 0.18
      ) *
      openState *
      Math.pow(
        s,
        3.25,
      );


    const bendAngle =
      closedBend +
      openBend +
      tipHook;


    const cosBend =
      Math.cos(
        bendAngle,
      );


    const sinBend =
      Math.sin(
        bendAngle,
      );


    /*
     * 花苞阶段稍窄，
     * 盛开后恢复完整宽度。
     */
    const widthOpen =
      smootherStep(
        clamp01(
          (
            open -
            0.08 *
            Math.pow(
              s,
              1.2,
            )
          ) /
          0.92,
        ),
      );


    const widthScale =
      THREE.MathUtils.lerp(
        0.60 +
        0.10 *
        (
          1 -
          s
        ),

        1,

        widthOpen,
      );


    const x =
      x0 *
      widthScale;


    /*
     * 真正的纵向 3D 弧面。
     */
    let y =
      y0 *
      cosBend -
      z0 *
      sinBend;


    let z =
      y0 *
      sinBend +
      z0 *
      cosBend;


    /*
     * 盛开以后，
     * 尖端仍向花心回收。
     */
    const centerPullRatio =
      isOuterLayer
        ? 0.060
        : THREE.MathUtils.lerp(
            0.055,

            0.115,

            normalizedCurl,
          );


    const centerPull =
      config.length *
      centerPullRatio *
      openState *
      Math.pow(
        s,
        2.45,
      );


    y -=
      centerPull;


    /*
     * ==========================
     * v4.3：外层整体形成对称浅杯状体积
     * ==========================
     *
     * 参考牡丹 / 芍药外瓣：
     *
     * - 花瓣主体仍然舒展
     * - 左右两条侧边一起抬起
     * - 顶部边缘整体轻轻朝花心收
     * - 不制造单侧扭曲
     */
    const outerEdgeZone =
      isOuterLayer
        ? smootherStep(
            clamp01(
              (
                s -
                0.40
              ) /
              0.60,
            ),
          )

        : 0;


    const symmetricEdgeAmount =
      isOuterLayer
        ? Math.pow(
            Math.abs(
              t,
            ),
            1.55,
          )

        : 0;


    /*
     * 两侧边缘一起朝花心回收。
     *
     * 从中后段开始逐渐出现，
     * 不让某一侧单独被掀起来。
     */
    const symmetricEdgePull =
      isOuterLayer
        ? config.length *
          0.034 *
          openState *
          outerEdgeZone *
          (
            0.18 +
            0.82 *
            symmetricEdgeAmount
          )

        : 0;


    y -=
      symmetricEdgePull;


    /*
     * 顶部边缘中部也轻微向花心收，
     * 让整条花瓣边缘形成统一弧线。
     */
    const centerTipReturn =
      isOuterLayer
        ? config.length *
          0.017 *
          openState *
          outerEdgeZone *
          (
            1 -
            0.35 *
            symmetricEdgeAmount
          )

        : 0;


    y -=
      centerTipReturn;


    /*
     * 外层轮廓只保留非常轻的个体差异。
     * 不能破坏左右对称的边缘曲率。
     */
    const outlineVariation =
      isOuterLayer
        ? config.length *
          0.005 *
          openState *
          petalSoftVariation *
          Math.pow(
            s,
            1.9,
          )

        : 0;


    y +=
      outlineVariation;


    /*
     * 盛开状态的横向杯状曲率。
     *
     * 左右边缘同步抬起，
     * 中轴相对舒展。
     */
    const openCup =
      config.openCupDepth *
      openState *
      Math.pow(
        Math.abs(
          t,
        ),
        1.48,
      ) *
      Math.sin(
        Math.PI *
        s,
      );


    /*
     * 花苞阶段保持更强包裹。
     */
    const closedCup =
      0.16 *
      closed *
      Math.pow(
        Math.abs(
          t,
        ),
        1.65,
      ) *
      Math.sin(
        Math.PI *
        s,
      );


    z +=
      openCup +
      closedCup;


    /*
     * v4.3：外瓣肩部抬升。
     *
     * 花瓣中后段整体稍微隆起，
     * 左右完全对称。这样即使最后接近正面观察，
     * 也不会重新看成一张平面贴片。
     */
    const outerShoulderLift =
      isOuterLayer
        ? 0.024 *
          openState *
          Math.pow(
            Math.sin(
              Math.PI *
              clamp01(
                (
                  s -
                  0.16
                ) /
                0.84,
              ),
            ),
            1.20,
          ) *
          (
            0.48 +
            0.52 *
            symmetricEdgeAmount
          )

        : 0;


    z +=
      outerShoulderLift;


    /*
     * 外瓣本体形成一个非常柔和的“浅碗”。
     *
     * 中段不折，
     * 越接近左右边缘 / 末端越有高度。
     */
    const outerBowl =
      isOuterLayer
        ? 0.045 *
          openState *
          Math.pow(
            s,
            1.28,
          ) *
          (
            0.16 +
            0.84 *
            symmetricEdgeAmount
          )

        : 0;


    z +=
      outerBowl;


    /*
     * 两侧边缘对称微翘。
     *
     * 比 v4 更柔和，但作用区域更完整，
     * 所以最终正面仍能看出花瓣有厚度。
     */
    const symmetricEdgeLift =
      isOuterLayer
        ? 0.052 *
          openState *
          outerEdgeZone *
          symmetricEdgeAmount

        : 0;


    z +=
      symmetricEdgeLift;


    /*
     * 顶部边缘整体只有很轻的 lip curl。
     *
     * 这里左右完全对称，
     * 不再出现“一侧特别弯”的视觉错觉。
     */
    const softTipLip =
      isOuterLayer
        ? 0.016 *
          openState *
          outerEdgeZone *
          (
            0.62 +
            0.38 *
            symmetricEdgeAmount
          )

        : 0;


    z +=
      softTipLip;


    /*
     * 内层继续保持花心隆起。
     */
    const innerCrown =
      isInnerLayer
        ? 0.074 *
          openState *
          Math.pow(
            Math.sin(
              Math.PI *
              s,
            ),
            1.15,
          ) *
          (
            1 -
            0.16 *
            Math.abs(
              t,
            )
          )

        : 0;


    z +=
      innerCrown;


    /*
     * ==========================
     * v4.2 内层同向螺旋包裹
     * ==========================
     *
     * 同一片内瓣的一侧略高、另一侧略低。
     * 7 片花瓣围绕中心后会形成
     * “一片压一片”的轻微螺旋关系，
     * 而不是规则放射的星形。
     */
    /*
     * v5.3：
     * 仍保留一片压一片，
     * 但不再形成明显卷纸旋涡。
     */
    const innerSpiralFold =
      isInnerLayer
        ? 0.012 *
          openState *
          t *
          Math.pow(
            Math.sin(
              Math.PI *
              s,
            ),
            1.35,
          )
        : 0;


    z +=
      innerSpiralFold;


    /*
     * 边缘细小卷曲只作为柔软感补充。
     */
    const rimCurl =
      config.openCupDepth *
      (
        isOuterLayer
          ? 0.24
          : 0.30
      ) *
      openState *
      Math.pow(
        Math.abs(
          t,
        ),
        2.15,
      ) *
      Math.pow(
        s,
        1.45,
      );


    z +=
      rimCurl;


    /*
     * 外瓣之间仅保留极小的整体高低差。
     */
    const outerLayerRelief =
      isOuterLayer
        ? 0.003 *
          openState *
          petalAlternation *
          Math.pow(
            Math.sin(
              Math.PI *
              s,
            ),
            1.5,
          )

        : 0;


    z +=
      outerLayerRelief;


    /*
     * 不同花瓣之间
     * 很轻的自然差异。
     */
    const organicWave =
      Math.sin(
        petalIndex *
        1.71 +
        s *
        5.2,
      ) *
      0.0035 *
      Math.sin(
        Math.PI *
        s,
      ) *
      (
        0.45 +
        0.55 *
        closed
      );


    z +=
      organicWave;


    /*
     * 半开过程中尖端
     * 有一点释放感。
     */
    const tipRelease =
      Math.pow(
        s,
        3.05,
      ) *
      Math.sin(
        Math.PI *
        clamp01(
          localOpen,
        ),
      ) *
      0.035;


    z -=
      tipRelease;


    positions[
      i * 3
    ] =
      x;


    positions[
      i * 3 + 1
    ] =
      y;


    positions[
      i * 3 + 2
    ] =
      z;
  }


  attribute.needsUpdate =
    true;


  geometry.computeVertexNormals();
  geometry.computeBoundingSphere();
  geometry.userData.lastDeformOpen = open;
}



function MandalaPlant({
  artworkSource,

  artworkTintColor,

  autoPlay,
}: {
  artworkSource:
    ImageSourcePropType;

  artworkTintColor?:
    string;

  autoPlay:
    boolean;
}) {
  // v6.15: 花头、花托和枝叶共用同一个旋转中心。
  const plantRef = useRef<THREE.Group>(null);
  const flowerHeadRef =
    useRef<THREE.Group>(
      null,
    );


  const supportGroupRef =
    useRef<THREE.Group>(
      null,
    );


  const calyxRef =
    useRef<THREE.Group>(
      null,
    );


  const leftLeafRef =
    useRef<THREE.Group>(
      null,
    );


  const rightLeafRef =
    useRef<THREE.Group>(
      null,
    );


  /*
   * v6.25：外层、内层分别保留完整作品曲面。
   * 内层靠连续变形形成瓣区，撤掉会裁断纹样的固定椭圆裁片。
   */
  const continuousMandalaRef =
    useRef<THREE.Group>(
      null,
    );

  const innerContinuousMandalaRef =
    useRef<THREE.Group>(
      null,
    );


  const startTimeRef =
    useRef<
      number |
      null
    >(
      null,
    );


  const uri =
    useMemo(
      () =>
        sourceToUri(
          artworkSource,
        ),

      [
        artworkSource,
      ],
    );


  const texture =
    useLoader(
      THREE.TextureLoader,

      uri,
    );


  /*
   * v6.0：直接读取用户作品的真实外轮廓。
   * 与 v5.5 不同，这次它不是拿来“修某一层花瓣”，
   * 而是直接决定唯一连续花面的最外边界。
   */
  const continuousArtworkProfile =
    useMemo(
      () =>
        extractArtworkContinuousProfile(
          texture.image,
        ),

      [
        texture,
      ],
    );


  /*
   * 整朵花只使用一张合成后的用户作品纹理。
   */
  const compositeTexture =
    useMemo(
      () =>
        createCompositedTexture(
          texture,

          artworkTintColor,
        ),

      [
        artworkTintColor,

        texture,
      ],
    );


  /*
   * 外层和内层均使用完整连续三角网格。
   * UV 与原图一一对应，几何边缘不再裁进图案内部。
   */
  const continuousGeometry =
    useMemo(
      () =>
        createContinuousMandalaGeometry(
          continuousArtworkProfile,
        ),

      [
        continuousArtworkProfile,
      ],
    );

  const innerContinuousGeometry =
    useMemo(
      () =>
        createContinuousMandalaGeometry(
          continuousArtworkProfile,
        ),

      [
        continuousArtworkProfile,
      ],
    );


  /*
   * 花枝。
   */

  /*
   * ==========================
   * v5.2 自然 S 形花枝
   * ==========================
   *
   * 不再是一根近似笔直的管。
   *
   * 顶部藏到花头背后，
   * 中段形成非常轻的 S 弯，
   * 下部再自然回正。
   */
  // v6.21: 中等幅度的不对称 S 弯，保持连续曲率和向下收尾。
  const stemPointAtY = (y: number) => {
    const t = clamp01((-y - 0.30) / 5.70);
    const x = -0.01 + 0.115 * Math.sin(2 * Math.PI * t)
      - 0.065 * Math.pow(Math.sin(Math.PI * t), 2);
    const z = -0.52 + 0.06 * smootherStep(t);
    // v6.24 的下段延长保留，上段和叶柄接点不变。
    const lowerExtension = 0.23 * smootherStep(clamp01((-y - 3.70) / 2.30));
    return new THREE.Vector3(x, y - lowerExtension, z);
  };
  const stemGeometry = useMemo(() => createTubeGeometry(
    Array.from({ length: 33 }, (_, i) => stemPointAtY(-0.30 - 5.70 * i / 32)),
    0.072, true,
  ), []);


  /*
   * 左叶叶柄。
   */

  const leftBranchGeometry = useMemo(() => createTubeGeometry([
    stemPointAtY(-3.03),
    stemPointAtY(-3.03).lerp(new THREE.Vector3(-0.32, -2.78, -0.30), 0.38),
    new THREE.Vector3(-0.23, -2.86, -0.35),
    new THREE.Vector3(-0.32, -2.78, -0.30),
  ], .024), []);


  /*
   * 右叶叶柄。
   */

  const rightBranchGeometry = useMemo(() => createTubeGeometry([
    stemPointAtY(-3.70),
    stemPointAtY(-3.70).lerp(new THREE.Vector3(0.23, -3.40, -0.30), 0.38),
    new THREE.Vector3(0.12, -3.52, -0.35),
    new THREE.Vector3(0.23, -3.40, -0.30),
  ], .023), []);


  const leafGeometry =
    useMemo(
      () =>
        createLeafGeometry(),

      [],
    );


  useEffect(
    () => {
      texture.colorSpace =
        THREE.SRGBColorSpace;


      texture.wrapS =
        THREE.ClampToEdgeWrapping;


      texture.wrapT =
        THREE.ClampToEdgeWrapping;


      texture.anisotropy =
        6;


      texture.generateMipmaps =
        true;


      texture.minFilter =
        THREE.LinearMipmapLinearFilter;


      texture.magFilter =
        THREE.LinearFilter;


      texture.needsUpdate =
        true;


      startTimeRef.current =
        null;


      return () => {
        continuousGeometry
          .dispose();

        innerContinuousGeometry
          .dispose();


        compositeTexture
          .dispose();


        stemGeometry
          .dispose();


        leftBranchGeometry
          .dispose();


        rightBranchGeometry
          .dispose();


        leafGeometry
          .dispose();
      };
    },

    [
      compositeTexture,

      continuousGeometry,

      innerContinuousGeometry,

      leafGeometry,

      leftBranchGeometry,

      rightBranchGeometry,

      stemGeometry,

      texture,
    ],
  );


  useFrame(
    (
      state,
    ) => {
      const time =
        state.clock
          .getElapsedTime();


      if (
        startTimeRef.current ===
        null
      ) {
        startTimeRef.current =
          time;
      }


      const elapsed =
        time -
        startTimeRef.current;


      /* v6.13 时间轴：外层 0.45–4.35 秒，内层 0.78–4.80 秒；
       * 4.55–7.40 秒整株转正，与最后一小段舒展交叠，随后轻微呼吸。 */

      const overallBloom =
        autoPlay
          ? easeInOutCubic(
              clamp01(
                (
                  elapsed -
                  0.22
                ) /
                  (
                    4.60 -
                    0.22
                  ),
              ),
            )

          : 1;


      /*
       * 转正不再等花瓣完全停止之后
       * 才突然开始。
       *
       * 4.55 秒开始只有极轻微的
       * 回正趋势。
       *
       * 此时连续花面仍然在完成
       * 最后一小段舒展。
       *
       * 这样花瓣运动和整体姿态
       * 会自然衔接。
       */
      // v6.22: 取消静止间隔，转正与最终舒展轻微交叠，柔和收尾。
      const turnRaw = autoPlay ? clamp01((elapsed - 4.55) / 2.85) : 1;
      const turn = turnRaw * turnRaw * (3 - 2 * turnRaw);
      const turnY = autoPlay ? smootherStep(clamp01((elapsed - 4.50) / 2.70)) : 1;
      const turnZ = autoPlay ? smootherStep(clamp01((elapsed - 4.65) / 2.60)) : 1;

      /*
       * 叶子大约在花朵
       * 绽放中段舒展开。
       */

      const leafOpen =
        autoPlay
          ? easeOutCubic(
              clamp01(
                (
                  elapsed -
                  0.88
                ) /
                  2.30,
              ),
            )

          : 1;


      /*
       * ==========================
       * v6.0 单层连续绽放
       * ==========================
       *
       * 0.30 - 3.65 秒：
       * 同一张曼陀罗曲面由花苞逐渐舒展开。
       * UV 始终不变，所以用户原图线稿不会发生分层、重复或瓣缝截断。
       */
      /*
       * v6.6：直接恢复旧版 v5.6 的盛开节奏。
       * v6.12 外层：0.45 -> 4.35 秒，仅在曲面变形时缓动。
       */
      const continuousOpen = autoPlay ? clamp01((elapsed - 0.45) / 3.90) : 1;


      if (
        continuousMandalaRef.current
      ) {
        const mesh =
          continuousMandalaRef.current
            .children[0] as
            THREE.Mesh |
            undefined;

        if (
          mesh &&
          mesh.geometry
        ) {
          deformContinuousMandalaGeometry(
            mesh.geometry,
            continuousOpen,
            'outer',
          );
        }
      }

      /*
       * v6.13 内层：0.78 -> 4.80 秒，与外层柔和交叠，
       * 明确晚于外层开始，也晚于外层结束。
       */
      const innerContinuousOpen = autoPlay ? clamp01((elapsed - 0.78) / 4.02) : 1;

      if (
        innerContinuousMandalaRef.current
      ) {
        const mesh =
          innerContinuousMandalaRef.current
            .children[0] as
            THREE.Mesh |
            undefined;

        if (
          mesh &&
          mesh.geometry
        ) {
          deformContinuousMandalaGeometry(
            mesh.geometry,
            innerContinuousOpen,
            'inner',
          );
        }

        innerContinuousMandalaRef.current.position.z = THREE.MathUtils.lerp(
          0.25,
          0.19,
          smootherStep(innerContinuousOpen),
        );
        innerContinuousMandalaRef.current.rotation.z = THREE.MathUtils.lerp(
          0.14,
          0.055,
          smootherStep(innerContinuousOpen),
        );
        innerContinuousMandalaRef.current.scale.setScalar(
          THREE.MathUtils.lerp(0.52, 0.68, smootherStep(innerContinuousOpen)),
        );
      }


      /*
       * ==========================
       * 整个花头姿态
       * ==========================
       */

      if (
        flowerHeadRef.current
      ) {
        /*
         * 开花过程中依然保持
         * 明显倾斜。
         */

        // 花面在植株局部坐标中朝上；由整株旋转朝向镜头。
        flowerHeadRef.current.rotation.set(-Math.PI / 2, 0, 0);
        flowerHeadRef.current.position.set(0, 0, 0);

        /*
         * 花苞状态略小。
         */

        // v6.23: 侧面展示时平衡花头与枝叶，正面展示再柔和恢复尺寸。
        const openScale = THREE.MathUtils.lerp(0.89, 0.88, overallBloom)
          + 0.10 * turn;


        /*
         * 完全转正以后
         * 才产生很轻的呼吸感。
         */

        const settle = autoPlay ? clamp01((elapsed - 7.40) / 1.20) : 0;
        const breathe = 1 + Math.sin(Math.max(0, elapsed - 7.40) * 1.02)
          * 0.005 * smootherStep(settle);

        flowerHeadRef.current
          .scale
          .setScalar(
            openScale *
            breathe,
          );
      }


      if (plantRef.current) {
        const initialTilt = THREE.MathUtils.lerp(0.83, 0.90, overallBloom);
        plantRef.current.rotation.set(
          THREE.MathUtils.lerp(initialTilt, Math.PI / 2 - 0.08, turn),
          THREE.MathUtils.lerp(0.20, 0, turnY),
          THREE.MathUtils.lerp(-0.10, 0, turnZ),
        );
        plantRef.current.position.y = THREE.MathUtils.lerp(0.76, 0, turn);
        // 转正后半段整株平滑放大 9%，保持枝叶与花头的相对关系。
        const presentation = smootherStep(clamp01((turnRaw - 0.45) / 0.55));
        plantRef.current.scale.setScalar(1 + 0.09 * presentation);
      }
      // 枝叶保持在同一局部坐标系中，不再单独摆动。
      if (supportGroupRef.current) supportGroupRef.current.rotation.set(0, 0, 0);

      /*
       * 花托随花朵稍微展开。
       */

      if (
        calyxRef.current
      ) {
        calyxRef.current
          .scale
          .setScalar(
            THREE.MathUtils
              .lerp(
                0.90,

                1,

                overallBloom,
              ),
          );
      }


      // v6.18: 叶片从已有的小叶舒展，沿用原 leafOpen 时序。
      // 局部俯仰抵消整株初始倾角的一部分，避免只看到叶片侧缘。
      if (leftLeafRef.current) {
        leftLeafRef.current.rotation.set(
          THREE.MathUtils.lerp(-0.38, -0.56, leafOpen),
          -0.16,
          THREE.MathUtils.lerp(0.44, 0.82, leafOpen),
        );
        leftLeafRef.current.scale.setScalar(THREE.MathUtils.lerp(0.46, 0.84, leafOpen));
      }
      if (rightLeafRef.current) {
        rightLeafRef.current.rotation.set(
          THREE.MathUtils.lerp(-0.30, -0.44, leafOpen),
          0.22,
          THREE.MathUtils.lerp(-0.40, -0.84, leafOpen),
        );
        rightLeafRef.current.scale.setScalar(THREE.MathUtils.lerp(0.40, 0.76, leafOpen));
      }
    },
  );


  return (
    <group ref={plantRef} position={[0, 0.76, 0]}>
      {/*
       * ==========================
       * 花枝、叶子、花托
       * ==========================
       *
       * 与花头共同旋转，依靠深度遮挡自然转到花面背后。
       */}

      <group
        ref={
          supportGroupRef
        }
      >
        <mesh
          geometry={
            stemGeometry
          }
        >
          <meshStandardMaterial
            color="#4F846F"

            roughness={
              0.82
            }

            metalness={
              0
            }
          />
        </mesh>
        {/* 与主枝末端同半径、同材质的圆润封口。 */}
        <mesh position={[-0.01, -6.23, -0.46]}>
          <sphereGeometry args={[0.072 * 1.03, 24, 16]} />
          <meshStandardMaterial color="#4F846F" roughness={0.82} metalness={0} />
        </mesh>



        <mesh
          geometry={
            leftBranchGeometry
          }
        >
          <meshStandardMaterial
            color="#557F6D"

            roughness={
              0.84
            }

            metalness={
              0
            }
          />
        </mesh>


        <mesh
          geometry={
            rightBranchGeometry
          }
        >
          <meshStandardMaterial
            color="#557F6D"

            roughness={
              0.84
            }

            metalness={
              0
            }
          />
        </mesh>


        {/*
         * 花托
         */}

        <group
          ref={
            calyxRef
          }

          position={[
            -0.01,

            -0.27,

            -0.48,
          ]}
        >
          <mesh
            rotation={[
              Math.PI,

              0,

              0,
            ]}
          >
            <coneGeometry
              args={[
                0.27,

                0.61,

                24,
              ]}
            />

            <meshStandardMaterial
              color="#5A9178"

              roughness={
                0.80
              }

              metalness={
                0
              }

              side={
                THREE.DoubleSide
              }
            />
          </mesh>


          <mesh
            position={[
              0,

              0.17,

              0.02,
            ]}
          >
            <sphereGeometry
              args={[
                0.15,

                24,

                16,
              ]}
            />

            <meshStandardMaterial
              color="#6AA087"

              roughness={
                0.78
              }

              metalness={
                0
              }
            />
          </mesh>
        </group>


        {/*
         * 左叶
         */}

        <group
          ref={
            leftLeafRef
          }

          position={[-0.32, -2.78, -0.30]}
        >
          <mesh
            geometry={
              leafGeometry
            }
          >
            <meshStandardMaterial
              color="#6FA68B"
              vertexColors

              roughness={
                0.88
              }

              metalness={
                0
              }

              side={
                THREE.DoubleSide
              }
            />
          </mesh>
        </group>


        {/*
         * 右叶
         */}

        <group
          ref={
            rightLeafRef
          }

          position={[0.23, -3.40, -0.30]}
        >
          <mesh
            geometry={
              leafGeometry
            }
          >
            <meshStandardMaterial
              color="#5E957C"
              vertexColors

              roughness={
                0.88
              }

              metalness={
                0
              }

              side={
                THREE.DoubleSide
              }
            />
          </mesh>
        </group>
      </group>


      {/*
       * ==========================
       * v6.0 单层连续曼陀罗花头
       * ==========================
       *
       * 共用一张用户纹理，内外两层均为完整连续 Mesh。
       * 最终外轮廓由原始曼陀罗直接决定。
       */}

      <group
        ref={
          flowerHeadRef
        }
      >
        <group
          ref={
            continuousMandalaRef
          }
        >
          <PetalMesh
            geometry={
              continuousGeometry
            }

            texture={
              compositeTexture
            }

            role="outer"
          />
        </group>

        <group
          ref={
            innerContinuousMandalaRef
          }
        >
          <PetalMesh
            geometry={
              innerContinuousGeometry
            }
            texture={
              compositeTexture
            }
            role="inner"
          />
        </group>
      </group>
    </group>
  );
}


export function MandalaBloom3D({
  artworkSource,

  artworkTintColor,

  size = 350,


  autoPlay = true,
}: MandalaBloom3DProps) {
  return (
    <View
      style={[
        styles.stage,

        {
          width:
            size,

          height:
            size,
        },
      ]}
    >
      <Canvas
        shadows

        camera={{
          /*
           * 相机稍微后退，
           * 让花枝和叶子也能看到。
           */

          position: [
            0,

            -0.12,

            12.0,
          ],

          fov:
            35,

          near:
            0.1,

          far:
            50,
        }}

        dpr={[
          1,

          1.7,
        ]}

        gl={{
          antialias:
            true,

          alpha:
            true,
        }}

        style={
          styles.canvas as any
        }
      >
        {/**
         * ==========================
         * v5.0b 亮底柔光花瓣光照
         * ==========================
         *
         * 所有灯光都保持中性白 / 中性灰，
         * 不给用户作品强行染色。
         *
         * 目标：
         * - 保留真实涂色
         * - 看见花瓣弧面
         * - 产生柔和层间阴影
         * - 让边缘自然有薄透感
         * - 保持浅色底干净，不被阴影整体压灰
         */}
        <ambientLight
          intensity={
            0.70
          }
        />


        <hemisphereLight
          color="#FFFFFF"

          groundColor="#FFFFFF"

          intensity={
            0.58
          }
        />


        {/*
         * 主光：负责主要曲面明暗 + 层间阴影。
         */}
        <directionalLight
          castShadow

          position={[
            3.8,

            -2.6,

            7.8,
          ]}

          intensity={
            1.08
          }

          color="#FFFFFF"

          shadow-mapSize-width={
            1024
          }

          shadow-mapSize-height={
            1024
          }

          shadow-bias={
            -0.00018
          }

          shadow-normalBias={
            0.035
          }

          shadow-radius={
            4
          }
        />


        {/*
         * 左前方柔和补光。
         * 强度很低，只防止背光面死黑。
         */}
        <directionalLight
          position={[
            -4.2,

            1.6,

            4.8,
          ]}

          intensity={
            0.38
          }

          color="#FFFFFF"
        />


        {/*
         * 右后方轮廓光。
         * 只帮助表现薄花瓣抬起的边缘，
         * 不额外叠加任何白色 Mesh。
         */}
        <directionalLight
          position={[
            -2.8,

            4.4,

            -3.6,
          ]}

          intensity={
            0.34
          }

          color="#FFFFFF"
        />


        {/*
         * 正面极弱补光，
         * 保证复杂曼陀罗纹路仍然可读。
         */}
        <pointLight
          position={[
            0,

            -0.6,

            6.0,
          ]}

          intensity={
            0.34
          }

          distance={
            14
          }

          decay={
            2
          }

          color="#FFFFFF"
        />


        <MandalaPlant
          artworkSource={
            artworkSource
          }
          artworkTintColor={
            artworkTintColor
          }

          autoPlay={
            autoPlay
          }
        />
      </Canvas>
    </View>
  );
}


const styles =
  StyleSheet.create({
    stage: {
      alignSelf:
        'center',

      overflow:
        'hidden',

      /*
       * 不再用 999 的圆形裁切。
       *
       * 否则花枝和两侧叶片
       * 容易被圆形边界切掉。
       */
      borderRadius:
        24,

      backgroundColor:
        'transparent',
    },


    canvas: {
      width:
        '100%',

      height:
        '100%',
    },
  });