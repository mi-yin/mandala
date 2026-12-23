const { requireNativeModule, requireNativeViewManager } = require('expo-modules-core');
const React = require('react');
const { Platform, findNodeHandle } = require('react-native');

let ExpoPencilKit = null;
let ExpoPencilKitViewManager = null;

if (Platform.OS === 'ios') {
  ExpoPencilKit = requireNativeModule('ExpoPencilKitModule');
  ExpoPencilKitViewManager = requireNativeViewManager('ExpoPencilKitModule');
}

const PencilKitView = React.forwardRef((props, ref) => {
  const viewRef = React.useRef(null);

  React.useImperativeHandle(
    ref,
    () => ({
      setupToolPicker: async () => {
        if (Platform.OS === 'ios' && ExpoPencilKit && viewRef.current) {
          const viewTag = findNodeHandle(viewRef.current);
          if (viewTag) {
            await ExpoPencilKit.setupToolPicker(viewTag);
          }
        }
      },
      clearDrawing: async () => {
        if (Platform.OS === 'ios' && ExpoPencilKit && viewRef.current) {
          const viewTag = findNodeHandle(viewRef.current);
          if (viewTag) {
            await ExpoPencilKit.clearDrawing(viewTag);
          }
        }
      },
      undo: async () => {
        if (Platform.OS === 'ios' && ExpoPencilKit && viewRef.current) {
          const viewTag = findNodeHandle(viewRef.current);
          if (viewTag) {
            await ExpoPencilKit.undo(viewTag);
          }
        }
      },
      redo: async () => {
        if (Platform.OS === 'ios' && ExpoPencilKit && viewRef.current) {
          const viewTag = findNodeHandle(viewRef.current);
          if (viewTag) {
            await ExpoPencilKit.redo(viewTag);
          }
        }
      },
      captureDrawing: async () => {
        if (Platform.OS === 'ios' && ExpoPencilKit && viewRef.current) {
          const viewTag = findNodeHandle(viewRef.current);
          if (viewTag) {
            return await ExpoPencilKit.captureDrawing(viewTag);
          }
        }
        return '';
      },
      getCanvasDataAsBase64: async () => {
        if (Platform.OS === 'ios' && ExpoPencilKit && viewRef.current) {
          const viewTag = findNodeHandle(viewRef.current);
          if (viewTag) {
            return await ExpoPencilKit.getCanvasDataAsBase64(viewTag);
          }
        }
        return '';
      },
      analyzeDrawingColors: async () => {
        if (Platform.OS === 'ios' && ExpoPencilKit && viewRef.current) {
          const viewTag = findNodeHandle(viewRef.current);
          if (viewTag) {
            return await ExpoPencilKit.analyzeDrawingColors(viewTag);
          }
        }
        return null;
      },
      exportDrawingStrokes: async () => {
        if (Platform.OS === 'ios' && ExpoPencilKit && viewRef.current) {
          const viewTag = findNodeHandle(viewRef.current);
          if (viewTag) {
            return await ExpoPencilKit.exportDrawingStrokes(viewTag);
          }
        }
        return {
          version: 1,
          coordinateSpace: { width: 0, height: 0 },
          strokes: [],
        };
      },
      setCanvasDataFromBase64: async (base64String) => {
        if (Platform.OS === 'ios' && ExpoPencilKit && viewRef.current) {
          const viewTag = findNodeHandle(viewRef.current);
          if (viewTag) {
            return await ExpoPencilKit.setCanvasDataFromBase64(viewTag, base64String);
          }
        }
        return false;
      },
      canUndo: async () => {
        if (Platform.OS === 'ios' && ExpoPencilKit && viewRef.current) {
          const viewTag = findNodeHandle(viewRef.current);
          if (viewTag) {
            return await ExpoPencilKit.canUndo(viewTag);
          }
        }
        return false;
      },
      canRedo: async () => {
        if (Platform.OS === 'ios' && ExpoPencilKit && viewRef.current) {
          const viewTag = findNodeHandle(viewRef.current);
          if (viewTag) {
            return await ExpoPencilKit.canRedo(viewTag);
          }
        }
        return false;
      },
      setCanvasBackgroundColor: async (colorString) => {
        if (Platform.OS === 'ios' && ExpoPencilKit && viewRef.current) {
          const viewTag = findNodeHandle(viewRef.current);
          if (viewTag) {
            await ExpoPencilKit.setCanvasBackgroundColor(viewTag, colorString);
          }
        }
      },
      getCanvasBackgroundColor: async () => {
        if (Platform.OS === 'ios' && ExpoPencilKit && viewRef.current) {
          const viewTag = findNodeHandle(viewRef.current);
          if (viewTag) {
            return await ExpoPencilKit.getCanvasBackgroundColor(viewTag);
          }
        }
        return '#FFFFFF';
      },
      showColorPicker: async () => {
        if (Platform.OS === 'ios' && ExpoPencilKit && viewRef.current) {
          const viewTag = findNodeHandle(viewRef.current);
          if (viewTag) {
            await ExpoPencilKit.showColorPicker(viewTag);
          }
        }
      },
      setInkingTool: async (inkType, colorString, width) => {
        if (Platform.OS === 'ios' && ExpoPencilKit && viewRef.current) {
          const viewTag = findNodeHandle(viewRef.current);
          if (viewTag) {
            await ExpoPencilKit.setInkingTool(
              viewTag,
              inkType,
              colorString ?? null,
              width ?? null,
            );
          }
        }
      },
    }),
    [],
  );

  if (Platform.OS !== 'ios' || !ExpoPencilKitViewManager) {
    return null;
  }

  return React.createElement(ExpoPencilKitViewManager, {
    ...props,
    ref: viewRef,
  });
});

module.exports = {
  PencilKitView,
  default: PencilKitView,
};
