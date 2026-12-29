import {
  Circle,
  G,
  Image as SvgImage,
  Path,
} from 'react-native-svg';

import {
  buildBrushPrimitives,
  type BrushRenderStroke,
} from '../utils/androidBrushRenderer';

type AndroidBrushStrokeProps = {
  stroke: BrushRenderStroke;
};

export function AndroidBrushStroke({
  stroke,
}: AndroidBrushStrokeProps) {
  const primitives =
    buildBrushPrimitives(stroke);

  if (!primitives.length) {
    return null;
  }

  return (
    <G>
      {primitives.map((primitive, index) => {
        if (primitive.kind === 'circle') {
          return (
            <Circle
              key={`${stroke.id}-circle-${index}`}
              cx={primitive.cx}
              cy={primitive.cy}
              r={primitive.r}
              fill={primitive.fill}
              opacity={primitive.opacity}
            />
          );
        }

        if (primitive.kind === 'ribbon') {
          return (
            <Path
              key={`${stroke.id}-ribbon-${index}`}
              d={primitive.d}
              fill={primitive.fill}
              opacity={primitive.opacity}
              stroke="none"
            />
          );
        }

        if (primitive.kind === 'image') {
          return (
            <SvgImage
              key={`${stroke.id}-image-${index}`}
              x={primitive.x}
              y={primitive.y}
              width={primitive.width}
              height={primitive.height}
              href={{ uri: primitive.href }}
              preserveAspectRatio="none"
            />
          );
        }

        return (
          <Path
            key={`${stroke.id}-path-${index}`}
            d={primitive.d}
            stroke={primitive.stroke}
            strokeWidth={
              primitive.strokeWidth
            }
            strokeLinecap={
              primitive.strokeLinecap
            }
            strokeLinejoin={
              primitive.strokeLinejoin
            }
            strokeDasharray={
              primitive.strokeDasharray
            }
            opacity={primitive.opacity}
            fill="none"
          />
        );
      })}
    </G>
  );
}
