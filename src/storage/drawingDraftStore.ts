import { Directory, File, Paths } from 'expo-file-system';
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

type DrawingDraftIndexItem = {
  id: string;
  title: string;
  createdAt: number;
  updatedAt: number;
  creationStartedAt?: number;
  durationSeconds?: number;
  patternId?: string;
  patternName: string;
  patternColor: string;
  patternDraftColor?: string;
  patternDifficulty?: PatternDifficulty;
  previewPath: string;
  folderPath: string;
};

type DrawingDraftIndexFile = {
  drafts: DrawingDraftIndexItem[];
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

const draftIndexFile = new File(Paths.document, 'mandala-drafts.json');
const draftsDirectory = new Directory(Paths.document, 'mandala-drafts');

function ensureDirectoryReady(directory: Directory) {
  if (!directory.exists) {
    directory.create({ intermediates: true, idempotent: true });
  }
}

function ensureDraftStorageReady() {
  ensureDirectoryReady(Paths.document);
  ensureDirectoryReady(draftsDirectory);
}

function createDraftId(createdAt: number) {
  return `draft-${createdAt}-${Math.random().toString(36).slice(2, 8)}`;
}

function getRelativeDraftPath(draftId: string, filename: string) {
  return `mandala-drafts/${draftId}/${filename}`;
}

function getDraftDirectory(draftId: string) {
  return new Directory(draftsDirectory, draftId);
}

function getDraftFile(draftId: string, filename: string) {
  return new File(getDraftDirectory(draftId), filename);
}

function writeTextFile(file: File, content: string) {
  if (!file.exists) {
    file.create({ intermediates: true, overwrite: true });
  }

  file.write(content, { encoding: 'utf8' });
}

async function readOptionalTextFile(file: File) {
  if (!file.exists) {
    return '';
  }

  try {
    return await file.text();
  } catch {
    return '';
  }
}

function normalizeDraftIndex(value: unknown): DrawingDraftIndexFile {
  if (!value || typeof value !== 'object') {
    return { drafts: [] };
  }

  const maybeIndex = value as Partial<DrawingDraftIndexFile>;
  if (!Array.isArray(maybeIndex.drafts)) {
    return { drafts: [] };
  }

  return {
    drafts: maybeIndex.drafts.filter((item): item is DrawingDraftIndexItem => {
      const draft = item as Partial<DrawingDraftIndexItem>;
      return (
        typeof draft.id === 'string' &&
        typeof draft.title === 'string' &&
        typeof draft.createdAt === 'number' &&
        typeof draft.updatedAt === 'number' &&
        typeof draft.patternName === 'string' &&
        typeof draft.patternColor === 'string' &&
        typeof draft.previewPath === 'string' &&
        typeof draft.folderPath === 'string'
      );
    }),
  };
}

async function readDraftIndex(): Promise<DrawingDraftIndexFile> {
  if (!draftIndexFile.exists) {
    return { drafts: [] };
  }

  try {
    return normalizeDraftIndex(JSON.parse(await draftIndexFile.text()));
  } catch {
    return { drafts: [] };
  }
}

function writeDraftIndex(index: DrawingDraftIndexFile) {
  ensureDraftStorageReady();

  if (!draftIndexFile.exists) {
    draftIndexFile.create({ intermediates: true, overwrite: true });
  }

  draftIndexFile.write(JSON.stringify(index), { encoding: 'utf8' });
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
  const index = await readDraftIndex();
  const drafts = await Promise.all(
    index.drafts.map(async (item): Promise<DrawingDraftPayload | null> => {
      const drawingBase64 = await readOptionalTextFile(getDraftFile(item.id, 'drawing.base64'));
      if (!drawingBase64) {
        return null;
      }

      const previewBase64 = await readOptionalTextFile(getDraftFile(item.id, 'preview.base64'));

      return {
        id: item.id,
        title: item.title,
        drawingBase64,
        previewBase64: previewBase64 || null,
        createdAt: item.createdAt,
        updatedAt: item.updatedAt,
        creationStartedAt: typeof item.creationStartedAt === 'number' ? item.creationStartedAt : item.createdAt,
        durationSeconds: typeof item.durationSeconds === 'number' ? item.durationSeconds : 0,
        pattern: item.patternName
          ? {
              id:
                typeof item.patternId === 'string'
                  ? item.patternId
                  : undefined,
              name: item.patternName,
              color: item.patternColor,
              draftColor:
                typeof item.patternDraftColor === 'string'
                  ? item.patternDraftColor
                  : undefined,
              difficulty:
                item.patternDifficulty,
            }
          : null,
        folderPath: item.folderPath,
        drawingPath: getRelativeDraftPath(item.id, 'drawing.base64'),
        previewPath: item.previewPath,
      };
    }),
  );

  return drafts
    .filter((draft): draft is DrawingDraftPayload => Boolean(draft))
    .sort((a, b) => b.updatedAt - a.updatedAt);
}

export async function writeDrawingDraft(payload: WriteDrawingDraftPayload): Promise<DrawingDraftPayload> {
  ensureDraftStorageReady();

  const now = Date.now();
  const createdAt = payload.createdAt ?? now;
  const creationStartedAt = payload.creationStartedAt ?? createdAt;
  const durationSeconds = payload.durationSeconds ?? 0;
  const id = payload.id ?? createDraftId(createdAt);
  const title = payload.pattern?.name ?? '当前草稿';
  const draftDirectory = getDraftDirectory(id);
  ensureDirectoryReady(draftDirectory);

  writeTextFile(getDraftFile(id, 'drawing.base64'), payload.drawingBase64);
  writeTextFile(getDraftFile(id, 'preview.base64'), payload.previewBase64 ?? '');
  writeTextFile(
    getDraftFile(id, 'strokes.json'),
    JSON.stringify(
      payload.strokesData ?? {
        version: 1,
        coordinateSpace: { width: 0, height: 0 },
        strokes: [],
      },
    ),
  );

  const index = await readDraftIndex();
  const nextItem: DrawingDraftIndexItem = {
    id,
    title,
    createdAt,
    updatedAt: now,
    creationStartedAt,
    durationSeconds,
    patternId: payload.pattern?.id,
    patternName: payload.pattern?.name ?? '',
    patternColor: payload.pattern?.color ?? '',
    patternDraftColor: payload.pattern?.draftColor,
    patternDifficulty: payload.pattern?.difficulty,
    previewPath: getRelativeDraftPath(id, 'preview.base64'),
    folderPath: `mandala-drafts/${id}`,
  };
  const nextDrafts = [nextItem, ...index.drafts.filter((item) => item.id !== id)];
  writeDraftIndex({ drafts: nextDrafts });

  return {
    id,
    title,
    drawingBase64: payload.drawingBase64,
    previewBase64: payload.previewBase64 ?? null,
    createdAt,
    updatedAt: now,
    creationStartedAt,
    durationSeconds,
    pattern: payload.pattern,
    folderPath: nextItem.folderPath,
    drawingPath: getRelativeDraftPath(id, 'drawing.base64'),
    previewPath: nextItem.previewPath,
  };
}

export async function deleteDrawingDraft(draftId: string | null | undefined) {
  if (!draftId) {
    return;
  }

  const index = await readDraftIndex();
  writeDraftIndex({ drafts: index.drafts.filter((item) => item.id !== draftId) });

  const draftDirectory = getDraftDirectory(draftId);
  if (draftDirectory.exists) {
    draftDirectory.delete();
  }
}


/**
 * 只读取草稿索引数量，
 * 不加载 drawing.base64 / preview.base64。
 */
export async function getDrawingDraftCount():
  Promise<number> {
  const index =
    await readDraftIndex();

  return index.drafts.length;
}


/**
 * 清空全部本地草稿。
 *
 * 注意：
 * - 不删除正式作品
 * - 不删除收藏
 * - 不删除个人资料
 *
 * 如果某个草稿目录删除失败，
 * 会把该条目继续保留在索引里，
 * 避免出现“页面显示已删除，
 * 实际文件还存在”的假成功。
 */
export async function clearAllDrawingDrafts():
  Promise<number> {
  const index =
    await readDraftIndex();

  const remaining:
    DrawingDraftIndexItem[] = [];

  let removedCount = 0;


  for (
    const item
    of index.drafts
  ) {
    const directory =
      getDraftDirectory(
        item.id
      );

    try {
      if (directory.exists) {
        directory.delete();
      }

      removedCount += 1;
    } catch {
      remaining.push(
        item
      );
    }
  }


  writeDraftIndex({
    drafts: remaining,
  });


  if (remaining.length > 0) {
    throw new Error(
      `仍有 ${remaining.length} 个草稿未能删除`
    );
  }


  return removedCount;
}

