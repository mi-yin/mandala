import type { ImageSourcePropType } from 'react-native';

import {
  getPatternById,
  patternCatalog,
} from '../data/patternCatalog';

import type {
  SavedArtwork,
} from '../storage/savedArtworkStore';

export type ArtworkVisualKind =
  | 'actual'
  | 'pattern'
  | 'missing';

export type ArtworkVisual = {
  source: ImageSourcePropType | null;
  kind: ArtworkVisualKind;
  tintColor?: string;
};

/**
 * 所有“已完成作品”页面统一从这里取得图片。
 *
 * 优先级：
 *
 * 1. 实际作品 previewBase64
 * 2. Web 模拟时使用真正选择的曼陀罗底稿
 * 3. 两者都没有则返回 missing
 *
 * 不再使用固定 flower1.png 冒充作品。
 */
export function getArtworkVisual(
  artwork: SavedArtwork,
): ArtworkVisual {
  if (artwork.previewBase64) {
    return {
      source: {
        uri:
          `data:image/png;base64,${artwork.previewBase64}`,
      },
      kind: 'actual',
    };
  }

  const sessionPattern =
    artwork.creationSession
      ?.selectedPattern;

  const patternId =
    artwork.pattern?.id ??
    sessionPattern?.id;

  const patternName =
    artwork.pattern?.name ??
    sessionPattern?.name;

  let catalogPattern =
    patternId
      ? getPatternById(patternId)
      : null;

  if (
    !catalogPattern &&
    patternName
  ) {
    catalogPattern =
      patternCatalog.find(
        (item) =>
          item.name === patternName,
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
        sessionPattern
          ?.draftColor,
    };
  }

  return {
    source: null,
    kind: 'missing',
  };
}
