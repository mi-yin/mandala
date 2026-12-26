import { memo, useMemo } from 'react';
import Svg, {
  Path,
  Rect,
} from 'react-native-svg';

import {
  buildBedBackdropArt,
  buildBedFrontFoliageArt,
} from './secretGardenArt';
import type { BedBackdropInput } from './secretGardenArt';

type GardenBedBackdropProps = Omit<BedBackdropInput, 'isLastBed'> & {
  isLastBed?: boolean;
};

/**
 * 一片花圃的完整后景（不含花朵）。
 */
export const GardenBedBackdrop = memo(function GardenBedBackdrop({
  bedIndex,
  sceneWidth,
  bedHeight,
  unit,
  isFirstBed,
  isLastBed = false,
}: GardenBedBackdropProps) {
  const art = useMemo(
    () =>
      buildBedBackdropArt({
        bedIndex,
        sceneWidth,
        bedHeight,
        unit,
        isFirstBed,
        isLastBed,
      }),
    [
      bedIndex,
      sceneWidth,
      bedHeight,
      unit,
      isFirstBed,
      isLastBed,
    ],
  );

  const pathWidth = 66 * unit;

  return (
    <Svg
      width={sceneWidth}
      height={bedHeight}
      viewBox={`0 0 ${sceneWidth} ${bedHeight}`}
      pointerEvents="none"
    >
      <Rect
        x={0}
        y={0}
        width={sceneWidth}
        height={bedHeight}
        fill="#D7E5C3"
      />

      <Path
        d={art.groundContourLight}
        fill="#D9E6C2"
        opacity={0.58}
      />
      <Path
        d={art.groundContourMid}
        fill="#BED5A5"
        opacity={0.36}
      />
      <Path
        d={art.groundContourDeep}
        fill="#A8C591"
        opacity={0.34}
      />

      <Path
        d={art.lightShafts}
        fill="#FFF8E4"
        opacity={isFirstBed ? 0.16 : 0.1}
      />
      <Path
        d={art.pollen}
        fill="#FFFDF3"
        opacity={0.58}
      />

      {art.backFence ? (
        <>
          <Path
            d={art.backFenceShade}
            fill="#CDBB9C"
            opacity={0.42}
          />
          <Path d={art.backFence} fill="#F7EEDD" />
        </>
      ) : null}

      <Path
        d={art.sideFenceShade}
        fill="#C8B796"
        opacity={0.4}
      />
      <Path
        d={art.sideFence}
        fill="#F7EEDD"
        opacity={0.94}
      />

      <Path
        d={art.pathShadow}
        fill="none"
        stroke="#8F7F60"
        strokeWidth={pathWidth + 13 * unit}
        strokeLinecap="round"
        strokeLinejoin="round"
        opacity={0.2}
      />
      <Path
        d={art.pathBase}
        fill="none"
        stroke="#EFE1C6"
        strokeWidth={pathWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Path
        d={art.pathHighlight}
        fill="none"
        stroke="#F8EEDB"
        strokeWidth={pathWidth * 0.54}
        strokeLinecap="round"
        strokeLinejoin="round"
        opacity={0.78}
      />
      <Path
        d={art.steppingStonesShade}
        fill="#9C875F"
        opacity={0.2}
      />
      <Path
        d={art.steppingStones}
        fill="#F7EDDA"
        opacity={0.94}
      />

      <Path d={art.foliageDeep} fill="#4F7350" opacity={0.92} />
      <Path d={art.foliageMid} fill="#6F9160" opacity={0.96} />
      <Path d={art.foliageLight} fill="#8FAD79" opacity={0.95} />
      <Path
        d={art.foliageHighlight}
        fill="#B5CC9A"
        opacity={0.88}
      />
      <Path d={art.grassDeep} fill="#5F8256" opacity={0.94} />
      <Path d={art.grassLight} fill="#9FBA85" opacity={0.9} />

      <Path d={art.wildflowerWhite} fill="#FFFDF5" opacity={0.96} />
      <Path d={art.wildflowerPink} fill="#F2C6C8" opacity={0.95} />
      <Path d={art.wildflowerYellow} fill="#F4DFA0" opacity={0.95} />
      <Path
        d={art.wildflowerLavender}
        fill="#C9BDE6"
        opacity={0.95}
      />
      <Path
        d={art.wildflowerCenters}
        fill="#E8C26F"
        opacity={0.95}
      />
    </Svg>
  );
});

type GardenBedFrontFoliageProps = {
  bedIndex: number;
  sceneWidth: number;
  bedHeight: number;
  unit: number;
};

/**
 * 每片花圃底部的前景叶片，叠在花朵之上，但避开所有花心与花瓣主体。
 */
export const GardenBedFrontFoliage = memo(
  function GardenBedFrontFoliage({
    bedIndex,
    sceneWidth,
    bedHeight,
    unit,
  }: GardenBedFrontFoliageProps) {
    const art = useMemo(
      () =>
        buildBedFrontFoliageArt({
          bedIndex,
          sceneWidth,
          bedHeight,
          unit,
        }),
      [bedIndex, sceneWidth, bedHeight, unit],
    );

    return (
      <Svg
        width={sceneWidth}
        height={bedHeight}
        viewBox={`0 0 ${sceneWidth} ${bedHeight}`}
        pointerEvents="none"
      >
        <Path d={art.deep} fill="#416346" opacity={0.96} />
        <Path d={art.mid} fill="#5F8256" opacity={0.96} />
        <Path d={art.light} fill="#8FAD79" opacity={0.92} />
        <Path d={art.highlight} fill="#B5CC9A" opacity={0.72} />
      </Svg>
    );
  },
);
