import type { ForwardRefExoticComponent, RefAttributes } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';

export interface NativeEvent<T> {
  nativeEvent: T;
}

export interface DrawStartEvent {
  data: string;
}

export interface DrawEndEvent {
  data: string;
}

export interface DrawChangeEvent {
  data: string;
}

export interface CanUndoChangedEvent {
  canUndo: boolean;
}

export interface CanRedoChangedEvent {
  canRedo: boolean;
}

export type PencilKitColorGroupKey = 'warm' | 'cool' | 'soft' | 'greenBlue' | 'neutral';

export interface PencilKitColorPaletteItem {
  color: string;
  group: PencilKitColorGroupKey;
  weight: number;
}

export interface PencilKitColorAnalysis {
  dominantGroup: PencilKitColorGroupKey;
  dominantColor: string;
  groups: Record<PencilKitColorGroupKey, number>;
  palette: PencilKitColorPaletteItem[];
}

export interface PencilKitStrokePoint {
  x: number;
  y: number;
  timeOffset: number;
  force: number;
  altitude: number;
  azimuth: number;
  size: {
    width: number;
    height: number;
  };
  opacity: number;
}

export interface PencilKitStrokeExport {
  version: 1;
  coordinateSpace: {
    width: number;
    height: number;
  };
  strokes: Array<{
    id: string;
    inkType: string;
    color: string;
    alpha: number;
    bounds: {
      x: number;
      y: number;
      width: number;
      height: number;
    };
    points: PencilKitStrokePoint[];
  }>;
}

export interface PencilKitViewProps {
  style?: StyleProp<ViewStyle>;
  imagePath?: { uri: string; tintColor?: string };
  interactionMode?: 'draw' | 'move';
  onDrawStart?: (event: NativeEvent<DrawStartEvent>) => void;
  onDrawEnd?: (event: NativeEvent<DrawEndEvent>) => void;
  onDrawChange?: (event: NativeEvent<DrawChangeEvent>) => void;
  onCanUndoChanged?: (event: NativeEvent<CanUndoChangedEvent>) => void;
  onCanRedoChanged?: (event: NativeEvent<CanRedoChangedEvent>) => void;
}

export type PencilKitInkType =
  | 'pen'
  | 'pencil'
  | 'watercolor'
  | 'marker'
  | 'fountainPen'
  | 'crayon';

export interface PencilKitViewRef {
  setupToolPicker(): Promise<void>;
  clearDrawing(): Promise<void>;
  undo(): Promise<void>;
  redo(): Promise<void>;
  captureDrawing(): Promise<string>;
  getCanvasDataAsBase64(): Promise<string>;
  analyzeDrawingColors(): Promise<PencilKitColorAnalysis | null>;
  exportDrawingStrokes(): Promise<PencilKitStrokeExport>;
  setCanvasDataFromBase64(base64String: string): Promise<boolean>;
  canUndo(): Promise<boolean>;
  canRedo(): Promise<boolean>;
  setCanvasBackgroundColor(colorString: string): Promise<void>;
  getCanvasBackgroundColor(): Promise<string>;
  showColorPicker(): Promise<void>;
  setInkingTool(
    inkType: PencilKitInkType,
    colorString?: string,
    width?: number,
  ): Promise<void>;
}

export const PencilKitView: ForwardRefExoticComponent<PencilKitViewProps & RefAttributes<PencilKitViewRef>>;
export default PencilKitView;
