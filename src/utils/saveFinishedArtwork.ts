import type {
  PencilKitStrokeExport,
} from 'expo-pencilkit-ui';

import {
  addSavedArtwork,
  type SavedArtwork,
  type SavedArtworkColorAnalysis,
} from '../storage/savedArtworkStore';

import type {
  CreationSelectedPattern,
  CreationSession,
} from '../types/creationSession';

type SaveFinishedArtworkInput = {
  drawingData: string;
  previewBase64: string;
  pattern: CreationSelectedPattern | null;
  creationSession?: CreationSession | null;
  creationStartedAt: number;
  creationEndedAt: number;
  colorAnalysis?: SavedArtworkColorAnalysis | null;
  strokesData?: PencilKitStrokeExport | null;
};

export async function saveFinishedArtwork({
  drawingData,
  previewBase64,
  pattern,
  creationSession,
  creationStartedAt,
  creationEndedAt,
  colorAnalysis = null,
  strokesData = null,
}: SaveFinishedArtworkInput): Promise<SavedArtwork> {
  return addSavedArtwork({
    drawingBase64: drawingData,
    previewBase64,
    pattern,
    colorAnalysis,
    strokesData,
    creationTiming: {
      creationStartedAt,
      creationEndedAt,
      durationSeconds: Math.max(
        0,
        Math.floor(
          (creationEndedAt - creationStartedAt) /
            1000,
        ),
      ),
    },
    creationSession,
  });
}
