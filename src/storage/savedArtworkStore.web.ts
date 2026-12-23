import type { PencilKitStrokeExport } from 'expo-pencilkit-ui';
import type { CreationSession } from '../types/creationSession';

export type SavedArtworkPattern = {
  id: string;
  name: string;
  color: string;
  draftColor?: string;
  difficulty: 'easy' | 'medium' | 'hard';
};

export type SavedArtworkColorGroupKey = 'warm' | 'cool' | 'soft' | 'greenBlue' | 'neutral';

export type SavedArtworkColorPaletteItem = {
  color: string;
  group: SavedArtworkColorGroupKey;
  weight: number;
};

export type SavedArtworkColorAnalysis = {
  dominantGroup: SavedArtworkColorGroupKey;
  dominantColor: string;
  groups: Record<SavedArtworkColorGroupKey, number>;
  palette: SavedArtworkColorPaletteItem[];
};

export type SavedArtworkFlowerLanguage = {
  title: string;
  text: string;
  tags: string[];
};

export type SavedArtworkReport = {
  creationStartedAt: number | null;
  creationEndedAt: number | null;
  durationSeconds: number | null;
  fillRatio: number | null;
  colorCount: number | null;
};

export type SavedArtworkEmotionCurve = {
  points: number[];
  labels: string[];
} | null;

export type SavedArtworkAnalysis = {
  color: SavedArtworkColorAnalysis | null;
  flowerLanguage: SavedArtworkFlowerLanguage | null;
  report: SavedArtworkReport;
  emotionCurve: SavedArtworkEmotionCurve;
  emotion: unknown | null;
};

export type SavedArtwork = {
  id: string;
  title: string;
  drawingBase64: string;
  previewBase64?: string | null;
  createdAt: number;
  updatedAt: number;
  isFavorite: boolean;
  pattern: SavedArtworkPattern | null;
  analysis: SavedArtworkAnalysis;
  creationSession: CreationSession | null;

  artworkPrivacy?:
    CreationSession['artworkPrivacy'];

  folderPath: string;
  drawingPath: string;
  previewPath: string;
};

type SavedArtworkInputPattern = {
  id?: string;
  name: string;
  color: string;
  draftColor?: string;
  difficulty?: 'easy' | 'medium' | 'hard';
};

type AddSavedArtworkPayload = {
  drawingBase64: string;
  previewBase64?: string | null;
  pattern: SavedArtworkInputPattern | null;
  colorAnalysis?: SavedArtworkColorAnalysis | null;
  strokesData?: PencilKitStrokeExport | null;
  creationTiming?: {
    creationStartedAt: number;
    creationEndedAt: number;
    durationSeconds: number;
  } | null;
  creationSession?: CreationSession | null;
};

const STORAGE_KEY = 'mandala.saved-artworks.web.v1';

function safeLocalStorage() {
  if (typeof window === 'undefined' || !window.localStorage) {
    return null;
  }
  return window.localStorage;
}

function getEmptyAnalysis(): SavedArtworkAnalysis {
  return {
    color: null,
    flowerLanguage: null,
    report: {
      creationStartedAt: null,
      creationEndedAt: null,
      durationSeconds: null,
      fillRatio: null,
      colorCount: null,
    },
    emotionCurve: null,
    emotion: null,
  };
}

function getFlowerLanguage(colorAnalysis: SavedArtworkColorAnalysis | null): SavedArtworkFlowerLanguage | null {
  if (!colorAnalysis) return null;

  const languageByGroup: Record<SavedArtworkColorGroupKey, SavedArtworkFlowerLanguage> = {
    warm: {
      title: '温暖之光',
      text: '这朵花象征向外流动的热情与表达，提醒你把心里的力量温柔释放出来。',
      tags: ['活力', '表达'],
    },
    cool: {
      title: '宁静之蓝',
      text: '这朵花象征内在的宁静与清澈，帮助你回归平和与抚慰。',
      tags: ['平静', '清澈'],
    },
    soft: {
      title: '柔粉之花',
      text: '这朵花带着柔软、接纳与疗愈的气息，像是在提醒你照顾自己的感受。',
      tags: ['温柔', '疗愈'],
    },
    greenBlue: {
      title: '生长之息',
      text: '这朵花象征恢复、生长与重新平衡，适合在变化中慢慢找回自己的节奏。',
      tags: ['生长', '平衡'],
    },
    neutral: {
      title: '安定之土',
      text: '这朵花象征沉淀、整理与稳定，帮助你把杂乱的思绪慢慢安放下来。',
      tags: ['稳定', '沉淀'],
    },
  };

  return languageByGroup[colorAnalysis.dominantGroup];
}

function normalizePattern(pattern: AddSavedArtworkPayload['pattern']): SavedArtworkPattern | null {
  if (!pattern) return null;
  return {
    id: pattern.id ?? pattern.name,
    name: pattern.name,
    color: pattern.color,
    draftColor: pattern.draftColor,
    difficulty: pattern.difficulty ?? 'medium',
  };
}

function normalizeArtworkPrivacy(
  value: unknown,

  creationSession:
    CreationSession | null
): CreationSession['artworkPrivacy'] {

  if (
    value === 'shareable'
  ) {
    return 'shareable';
  }


  if (
    value === 'private'
  ) {
    return 'private';
  }


  if (
    creationSession
      ?.artworkPrivacy ===
      'shareable'
  ) {
    return 'shareable';
  }


  return 'private';
}


function readWebStore(): SavedArtwork[] {
  try {
    const storage = safeLocalStorage();
    const raw = storage?.getItem(STORAGE_KEY);
    if (!raw) return [];
    const value = JSON.parse(raw);
    return Array.isArray(value)
      ? value.map((artwork) => ({
          ...artwork,

          isFavorite:
            artwork?.isFavorite === true,

          creationSession:
            artwork?.creationSession ??
            null,

          artworkPrivacy:
            normalizeArtworkPrivacy(
              artwork?.artworkPrivacy,

              artwork
                ?.creationSession ??
                null
            ),
        }))
      : [];
  } catch {
    return [];
  }
}

function writeWebStore(artworks: SavedArtwork[]) {
  try {
    safeLocalStorage()?.setItem(STORAGE_KEY, JSON.stringify(artworks));
  } catch {
    // Web 预览环境下存储失败不应阻止页面渲染。
  }
}

export function getArtworkDateLabel(createdAt: number) {
  return new Date(createdAt).toLocaleDateString('zh-CN', {
    month: '2-digit',
    day: '2-digit',
  });
}

export function getArtworkTimeLabel(createdAt: number) {
  return new Date(createdAt).toLocaleTimeString('zh-CN', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

export async function readSavedArtworks(): Promise<SavedArtwork[]> {
  return readWebStore().sort((a, b) => b.createdAt - a.createdAt);
}

export async function addSavedArtwork(payload: AddSavedArtworkPayload) {
  const createdAt = Date.now();
  const id = `${createdAt}-${Math.random().toString(36).slice(2, 8)}`;
  const pattern = normalizePattern(payload.pattern);
  const colorAnalysis = payload.colorAnalysis ?? null;
  const analysis: SavedArtworkAnalysis = {
    ...getEmptyAnalysis(),
    color: colorAnalysis,
    flowerLanguage: getFlowerLanguage(colorAnalysis),
    report: {
      creationStartedAt: payload.creationTiming?.creationStartedAt ?? null,
      creationEndedAt: payload.creationTiming?.creationEndedAt ?? null,
      durationSeconds: payload.creationTiming?.durationSeconds ?? null,
      fillRatio: null,
      colorCount: colorAnalysis?.palette.length ?? null,
    },
  };

  const artwork: SavedArtwork = {
    id,
    title: pattern?.name ?? '我的曼陀罗',
    drawingBase64: payload.drawingBase64,
    previewBase64: payload.previewBase64 ?? null,
    createdAt,
    updatedAt: createdAt,
    isFavorite: false,
    pattern,
    analysis,

    creationSession:
      payload.creationSession ?? null,

    artworkPrivacy:
      payload.creationSession
        ?.artworkPrivacy ??
      'private',

    folderPath:
      `web/mandala-artworks/${id}`,
    drawingPath: `web/mandala-artworks/${id}/drawing.base64`,
    previewPath: `web/mandala-artworks/${id}/preview.base64`,
  };

  writeWebStore([artwork, ...readWebStore()]);
  return artwork;
}

export async function updateSavedArtworkFavorite(
  artworkId: string,
  isFavorite: boolean,
): Promise<SavedArtwork | null> {
  const artworks =
    readWebStore();

  let updatedArtwork:
    SavedArtwork | null = null;

  const updatedAt = Date.now();

  const nextArtworks =
    artworks.map((artwork) => {
      if (
        artwork.id !== artworkId
      ) {
        return artwork;
      }

      updatedArtwork = {
        ...artwork,
        updatedAt,
        isFavorite,
      };

      return updatedArtwork;
    });

  writeWebStore(nextArtworks);

  return updatedArtwork;
}


export async function updateSavedArtworkCreationSession(
  artworkId: string,
  creationSession: CreationSession,
): Promise<SavedArtwork | null> {
  const artworks = readWebStore();
  let updatedArtwork: SavedArtwork | null = null;
  const updatedAt = Date.now();
  const nextArtworks = artworks.map((artwork) => {
    if (artwork.id !== artworkId) {
      return artwork;
    }

    updatedArtwork = {
      ...artwork,

      updatedAt,

      artworkPrivacy:
        creationSession
          .artworkPrivacy,

      creationSession,
    };
    return updatedArtwork;
  });

  writeWebStore(nextArtworks);
  return updatedArtwork;
}


/**
 * Web 端读取 localStorage 中
 * 正式作品数量。
 */
export async function getSavedArtworkCount():
  Promise<number> {
  return readWebStore().length;
}


/**
 * Web 端删除一件正式作品。
 *
 * 当前 Web 作品保存在 localStorage，
 * 所以直接从真实作品数组中移除。
 */
export async function deleteSavedArtwork(
  artworkId:
    string | null | undefined,
): Promise<boolean> {
  if (!artworkId) {
    return false;
  }


  const artworks =
    readWebStore();


  const exists =
    artworks.some(
      (artwork) =>
        artwork.id === artworkId,
    );


  if (!exists) {
    return false;
  }


  writeWebStore(
    artworks.filter(
      (artwork) =>
        artwork.id !== artworkId,
    )
  );


  return true;
}


/**
 * Web 端清空全部正式作品。
 *
 * 不影响草稿、个人资料、
 * 默认设置或登录状态。
 */
export async function clearAllSavedArtworks():
  Promise<number> {

  const artworks =
    readWebStore();


  const removedCount =
    artworks.length;


  writeWebStore([]);


  return removedCount;
}


/**
 * 修改 Web 端单件作品隐私。
 *
 * 只修改 localStorage 中
 * 当前作品的真实记录。
 */
export async function updateSavedArtworkPrivacy(
  artworkId: string,

  artworkPrivacy:
    CreationSession['artworkPrivacy'],
): Promise<SavedArtwork | null> {

  const artworks =
    readWebStore();


  let updatedArtwork:
    SavedArtwork | null =
      null;


  const updatedAt =
    Date.now();


  const nextArtworks =
    artworks.map(
      (artwork) => {

        if (
          artwork.id !==
          artworkId
        ) {
          return artwork;
        }


        const nextSession =
          artwork.creationSession
            ? {
                ...artwork
                  .creationSession,

                artworkPrivacy,
              }
            : null;


        const nextArtwork:
          SavedArtwork = {
            ...artwork,

            updatedAt,

            artworkPrivacy,

            creationSession:
              nextSession,
          };


        updatedArtwork =
          nextArtwork;


        return nextArtwork;
      }
    );


  writeWebStore(
    nextArtworks
  );


  return updatedArtwork;
}

