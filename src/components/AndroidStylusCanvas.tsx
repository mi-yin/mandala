import type {
  StyleProp,
  ViewStyle,
} from 'react-native';

import {
  StylusInputView,
  isAvailable,
} from '../../modules/expo-stylus-input';
import type {
  StylusInputPayload,
} from '../../modules/expo-stylus-input';

export const isNativeStylusInputAvailable =
  isAvailable === true;

type AndroidStylusCanvasProps = {
  style?: StyleProp<ViewStyle>;
  onDown: (payload: StylusInputPayload) => void;
  onMove: (payload: StylusInputPayload) => void;
  onUp: (payload: StylusInputPayload) => void;
  onCancel: () => void;
};

export function AndroidStylusCanvas({
  style,
  onDown,
  onMove,
  onUp,
  onCancel,
}: AndroidStylusCanvasProps) {
  if (!isNativeStylusInputAvailable) {
    return null;
  }

  return (
    <StylusInputView
      style={style}
      onStylusDown={(event) =>
        onDown(event.nativeEvent)
      }
      onStylusMove={(event) =>
        onMove(event.nativeEvent)
      }
      onStylusUp={(event) =>
        onUp(event.nativeEvent)
      }
      onStylusCancel={onCancel}
    />
  );
}
