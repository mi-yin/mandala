import { Image as SvgImage } from 'react-native-svg';

import {
  renderPencilTextureGroup,
  type PencilTextureStroke,
} from '../utils/pencilTextureRenderer';

type AndroidPencilLayerProps = {
  strokes: ReadonlyArray<PencilTextureStroke>;
};

/**
 * 一组连续的同色彩铅笔迹合并渲染为一张纸纹阈值贴图，
 * 让来回叠涂的笔触共享同一份覆盖度并自然加深。
 */
export function AndroidPencilLayer({
  strokes,
}: AndroidPencilLayerProps) {
  const primitive =
    renderPencilTextureGroup(strokes);

  if (!primitive) {
    return null;
  }

  return (
    <SvgImage
      x={primitive.x}
      y={primitive.y}
      width={primitive.width}
      height={primitive.height}
      href={{ uri: primitive.href }}
      preserveAspectRatio="none"
    />
  );
}
