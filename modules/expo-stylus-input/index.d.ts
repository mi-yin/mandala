import type * as React from 'react';
import type {
  StyleProp,
  ViewStyle,
} from 'react-native';

export type StylusInputPayload = {
  x: number;
  y: number;
  pressure: number;
  isStylus: boolean;
  timestamp: number;
};

export type StylusInputEvent = {
  nativeEvent: StylusInputPayload;
};

export type StylusInputViewProps = {
  style?: StyleProp<ViewStyle>;
  onStylusDown?: (event: StylusInputEvent) => void;
  onStylusMove?: (event: StylusInputEvent) => void;
  onStylusUp?: (event: StylusInputEvent) => void;
  onStylusCancel?: (event: StylusInputEvent) => void;
};

export const StylusInputView: React.ComponentType<StylusInputViewProps>;
export const isAvailable: boolean;
export default StylusInputView;
