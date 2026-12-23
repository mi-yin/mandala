import type { PencilKitStrokeExport } from 'expo-pencilkit-ui';
import type { PatternDifficulty } from '../data/patternCatalog';

export type DrawingDraftPattern = {
  id?: string;
  name: string;
  color: string;
  draftColor?: string;
  difficulty?: PatternDifficulty;
};

export type DrawingDraftPayload = {
  id: string;
  title: string;
  drawingBase64: string;
  previewBase64?: string | null;
  createdAt: number;
  updatedAt: number;
  creationStartedAt: number;
  durationSeconds: number;
  pattern: DrawingDraftPattern | null;
  folderPath: string;
  drawingPath: string;
  previewPath: string;
};

type WriteDrawingDraftPayload = {
  id?: string | null;
  createdAt?: number | null;
  creationStartedAt?: number | null;
  durationSeconds?: number | null;
  drawingBase64: string;
  previewBase64?: string | null;
  pattern: DrawingDraftPattern | null;
  strokesData?: PencilKitStrokeExport | null;
};

const STORAGE_KEY = 'mandala.drafts.web.v1';

function safeLocalStorage() {
  if (typeof window === 'undefined' || !window.localStorage) {
    return null;
  }
  return window.localStorage;
}

function readWebDrafts(): DrawingDraftPayload[] {
  try {
    const raw = safeLocalStorage()?.getItem(STORAGE_KEY);
    if (!raw) return [];
    const value = JSON.parse(raw);
    return Array.isArray(value) ? value : [];
  } catch {
    return [];
  }
}

function writeWebDrafts(drafts: DrawingDraftPayload[]) {
  try {
    safeLocalStorage()?.setItem(STORAGE_KEY, JSON.stringify(drafts));
  } catch {
    // Web 预览环境下存储失败不应阻止页面渲染。
  }
}

export function getDraftUpdatedAtLabel(updatedAt: number) {
  return new Date(updatedAt).toLocaleString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export async function readDrawingDrafts(): Promise<DrawingDraftPayload[]> {
  return readWebDrafts().sort((a, b) => b.updatedAt - a.updatedAt);
}

export async function writeDrawingDraft(payload: WriteDrawingDraftPayload): Promise<DrawingDraftPayload> {
  const now = Date.now();
  const createdAt = payload.createdAt ?? now;
  const id = payload.id ?? `draft-${createdAt}-${Math.random().toString(36).slice(2, 8)}`;
  const nextDraft: DrawingDraftPayload = {
    id,
    title: payload.pattern?.name ?? '当前草稿',
    drawingBase64: payload.drawingBase64,
    previewBase64: payload.previewBase64 ?? null,
    createdAt,
    updatedAt: now,
    creationStartedAt: payload.creationStartedAt ?? createdAt,
    durationSeconds: payload.durationSeconds ?? 0,
    pattern: payload.pattern,
    folderPath: `web/mandala-drafts/${id}`,
    drawingPath: `web/mandala-drafts/${id}/drawing.base64`,
    previewPath: `web/mandala-drafts/${id}/preview.base64`,
  };

  const drafts = readWebDrafts();
  writeWebDrafts([nextDraft, ...drafts.filter((item) => item.id !== id)]);
  return nextDraft;
}

export async function deleteDrawingDraft(draftId: string | null | undefined) {
  if (!draftId) return;
  writeWebDrafts(readWebDrafts().filter((item) => item.id !== draftId));
}


/**
 * Web 端只读取 localStorage 草稿数组长度。
 */
export async function getDrawingDraftCount():
  Promise<number> {
  return readWebDrafts().length;
}


/**
 * 清空 Web 端全部草稿。
 * 不影响正式作品和个人资料。
 */
export async function clearAllDrawingDrafts():
  Promise<number> {
  const drafts =
    readWebDrafts();

  const removedCount =
    drafts.length;

  writeWebDrafts([]);

  return removedCount;
}

