const nativeProcess =
  (globalThis as any).process ?? {};

if (
  typeof nativeProcess.emitWarning !==
  'function'
) {
  nativeProcess.emitWarning = (
    warning: unknown,
  ) => {
    console.warn(warning);
  };
}

(globalThis as any).process =
  nativeProcess;

const React = require('react');

const {
  registerRootComponent,
} = require('expo');

const {
  SafeAreaProvider,
} = require(
  'react-native-safe-area-context',
);

const App =
  require('./App').default;

function Root() {
  return React.createElement(
    SafeAreaProvider,
    null,
    React.createElement(
      App,
      null,
    ),
  );
}

registerRootComponent(Root);
