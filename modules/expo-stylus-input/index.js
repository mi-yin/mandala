const React = require('react');
const { Platform } = require('react-native');

let NativeStylusInputView = null;
let available = false;

if (Platform.OS === 'android') {
  try {
    const { requireNativeViewManager } = require('expo-modules-core');
    NativeStylusInputView = requireNativeViewManager(
      'ExpoStylusInputModule',
    );
    available = Boolean(NativeStylusInputView);
  } catch (error) {
    NativeStylusInputView = null;
    available = false;
  }
}

const StylusInputView = React.forwardRef((props, ref) => {
  if (!NativeStylusInputView) {
    return null;
  }

  return React.createElement(NativeStylusInputView, {
    ...props,
    ref,
  });
});

module.exports = {
  StylusInputView,
  isAvailable: available,
  default: StylusInputView,
};
