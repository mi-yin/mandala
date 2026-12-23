import { Directory, File, Paths } from 'expo-file-system';
import type { PencilKitStrokeExport } from 'expo-pencilkit-ui';
import type { CreationSession } from '../types/creationSession';
import { analyzeLegacyAndroidDrawing } from '../utils/androidStrokeColors';

// 作品使用的图案信息。它会同时用于列表展示、花园分类和后续报告分析。
export type SavedArtworkPattern = {
  // 图案唯一 ID。当前没有独立图案库时，默认用 name 代替。
  id: string;
  // 图案名称，例如“宁静之海”。
  name: string;
  // 图案主题色或推荐色，例如 "#36A3FF"。
  color: string;
  // 用户选择的底稿线条颜色。缺省时保留素材原始颜色。
  draftColor?: string;
  // 图案难度，用于选择图案页筛选。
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

// 页面层读取到的完整作品对象。
// 注意：虽然底层已经分文件存储，但这里仍返回 base64，方便现有花园/主页直接渲染。
export type SavedArtwork = {
  // 作品唯一 ID，也对应 mandala-artworks/{id} 文件夹。
  id: string;
  // 作品标题，默认使用图案名称。
  title: string;
  // PencilKit 原始绘画数据，用于继续编辑或恢复画布。
  drawingBase64: string;
  // 作品预览图，用于列表、主页和花园缩略图。
  previewBase64?: string | null;
  // 创建时间，毫秒时间戳。
  createdAt: number;
  // 最后更新时间，毫秒时间戳。
  updatedAt: number;
  // 是否已被用户收藏。
  isFavorite: boolean;
  // 本作品对应的图案信息。
  pattern: SavedArtworkPattern | null;
  // 作品分析结果，例如真实笔画色系。
  analysis: SavedArtworkAnalysis;
  // 一次完整创作流程上下文。旧作品可能为空。
  creationSession: CreationSession | null;

  /**
   * 当前这件作品自己的隐私状态。
   *
   * 旧作品可能没有该字段，
   * 因此保持 optional。
   */
  artworkPrivacy?:
    CreationSession['artworkPrivacy'];

  // 当前作品文件夹相对路径，例如 mandala-artworks/{id}。
  folderPath: string;
  // drawing.base64 的相对路径。
  drawingPath: string;
  // preview.base64 的相对路径。
  previewPath: string;
};

// mandala-saved-artworks.json 中的单条索引。
// 索引只放轻量字段，不直接放绘画 base64。
type SavedArtworkIndexItem = {
  // 作品唯一 ID。
  id: string;
  // 作品标题。
  title: string;
  // 创建时间，毫秒时间戳。
  createdAt: number;
  // 更新时间，毫秒时间戳。
  updatedAt: number;
  // 图案名称，方便列表不读 meta.json 也能显示基本信息。
  patternName: string;
  // 图案主题色，方便列表和分类使用。
  patternColor: string;
  // 预览图相对路径。
  previewPath: string;
  // 作品文件夹相对路径。
  folderPath: string;
};

// mandala-saved-artworks.json 的整体结构。
type SavedArtworkIndexFile = {
  artworks: SavedArtworkIndexItem[];
};

// 单个作品文件夹中的 meta.json。
// 这里放作品基础信息，不放大体积绘画数据。
type SavedArtworkMeta = {
  // 作品唯一 ID。
  id: string;
  // 作品标题。
  title: string;
  // 当前状态。正式作品是 saved；以后如果草稿也迁移到此结构，可用 draft。
  status: 'saved' | 'draft';
  // 创建时间，毫秒时间戳。
  createdAt: number;
  // 更新时间，毫秒时间戳。
  updatedAt: number;
  // 是否收藏。
  isFavorite: boolean;
  // 图案信息。
  pattern: SavedArtworkPattern | null;
  // 画布信息。后续存 x/y 点位时，用它还原坐标含义。
  canvas: {
    // 画布宽度。
    width: number;
    // 画布高度。
    height: number;
    // 画布缩放比例。
    scale: number;
  };
};

// 保存作品时传入的图案信息。id 和 difficulty 暂时允许缺省。
type SavedArtworkInputPattern = {
  // 图案 ID，缺省时会使用 name。
  id?: string;
  // 图案名称。
  name: string;
  // 图案主题色。
  color: string;
  // 用户选择的底稿线条颜色。
  draftColor?: string;
  // 图案难度，缺省时按 medium 处理。
  difficulty?: 'easy' | 'medium' | 'hard';
};

type AddSavedArtworkPayload = {
  // PencilKit 原始绘画数据。
  drawingBase64: string;
  // 预览图 base64。
  previewBase64?: string | null;
  // 当前作品使用的图案。
  pattern: SavedArtworkInputPattern | null;
  // 保存时从 PencilKit 笔画中分析出的颜色结果。
  colorAnalysis?: SavedArtworkColorAnalysis | null;
  // 展开后的 PencilKit 笔画与 x/y 点位。
  strokesData?: PencilKitStrokeExport | null;
  // 创作开始、结束和累计时长。
  creationTiming?: {
    creationStartedAt: number;
    creationEndedAt: number;
    durationSeconds: number;
  } | null;
  // 一次完整创作流程的上下文：绘画前心情、推荐结果、选图来源等。
  creationSession?: CreationSession | null;
};

// Documents/mandala-saved-artworks.json
const savedArtworkFile = new File(Paths.document, 'mandala-saved-artworks.json');
// Documents/mandala-artworks/
const artworksDirectory = new Directory(Paths.document, 'mandala-artworks');

// ---------- Path helpers ----------

function ensureDirectoryReady(directory: Directory) {
  if (!directory.exists) {
    directory.create({ intermediates: true, idempotent: true });
  }
}

function ensureSavedArtworkStorageReady() {
  ensureDirectoryReady(Paths.document);
  ensureDirectoryReady(artworksDirectory);
}

function createArtworkId(createdAt: number) {
  return `${createdAt}-${Math.random().toString(36).slice(2, 8)}`;
}

function getRelativeArtworkPath(artworkId: string, filename: string) {
  return `mandala-artworks/${artworkId}/${filename}`;
}

function getArtworkDirectory(artworkId: string) {
  return new Directory(artworksDirectory, artworkId);
}

function getArtworkFile(artworkId: string, filename: string) {
  return new File(getArtworkDirectory(artworkId), filename);
}

// ---------- Normalizers ----------

function normalizePattern(pattern: AddSavedArtworkPayload['pattern']): SavedArtworkPattern | null {
  if (!pattern) {
    return null;
  }

  return {
    id: pattern.id ?? pattern.name,
    name: pattern.name,
    color: pattern.color,
    draftColor: pattern.draftColor,
    difficulty: pattern.difficulty ?? 'medium',
  };
}

function isColorGroupKey(value: unknown): value is SavedArtworkColorGroupKey {
  return (
    value === 'warm' ||
    value === 'cool' ||
    value === 'soft' ||
    value === 'greenBlue' ||
    value === 'neutral'
  );
}

function normalizeColorAnalysis(value: unknown): SavedArtworkColorAnalysis | null {
  if (!value || typeof value !== 'object') {
    return null;
  }

  const analysis = value as Partial<SavedArtworkColorAnalysis>;
  if (
    !isColorGroupKey(analysis.dominantGroup) ||
    typeof analysis.dominantColor !== 'string' ||
    !analysis.groups ||
    typeof analysis.groups !== 'object' ||
    !Array.isArray(analysis.palette)
  ) {
    return null;
  }

  const groups = {
    warm: typeof analysis.groups.warm === 'number' ? analysis.groups.warm : 0,
    cool: typeof analysis.groups.cool === 'number' ? analysis.groups.cool : 0,
    soft: typeof analysis.groups.soft === 'number' ? analysis.groups.soft : 0,
    greenBlue: typeof analysis.groups.greenBlue === 'number' ? analysis.groups.greenBlue : 0,
    neutral: typeof analysis.groups.neutral === 'number' ? analysis.groups.neutral : 0,
  };

  return {
    dominantGroup: analysis.dominantGroup,
    dominantColor: analysis.dominantColor,
    groups,
    palette: analysis.palette
      .filter((item): item is SavedArtworkColorPaletteItem => {
        const paletteItem = item as Partial<SavedArtworkColorPaletteItem>;
        return (
          typeof paletteItem.color === 'string' &&
          isColorGroupKey(paletteItem.group) &&
          typeof paletteItem.weight === 'number'
        );
      })
      .slice(0, 6),
  };
}

function getFlowerLanguage(colorAnalysis: SavedArtworkColorAnalysis | null): SavedArtworkFlowerLanguage | null {
  if (!colorAnalysis) {
    return null;
  }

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

function normalizeFlowerLanguage(value: unknown): SavedArtworkFlowerLanguage | null {
  if (!value || typeof value !== 'object') {
    return null;
  }

  const language = value as Partial<SavedArtworkFlowerLanguage>;
  if (typeof language.title !== 'string' || typeof language.text !== 'string' || !Array.isArray(language.tags)) {
    return null;
  }

  return {
    title: language.title,
    text: language.text,
    tags: language.tags.filter((tag): tag is string => typeof tag === 'string'),
  };
}

function normalizeReport(value: unknown): SavedArtworkReport {
  if (!value || typeof value !== 'object') {
    return {
      creationStartedAt: null,
      creationEndedAt: null,
      durationSeconds: null,
      fillRatio: null,
      colorCount: null,
    };
  }

  const report = value as Partial<SavedArtworkReport>;
  return {
    creationStartedAt: typeof report.creationStartedAt === 'number' ? report.creationStartedAt : null,
    creationEndedAt: typeof report.creationEndedAt === 'number' ? report.creationEndedAt : null,
    durationSeconds: typeof report.durationSeconds === 'number' ? report.durationSeconds : null,
    fillRatio: typeof report.fillRatio === 'number' ? report.fillRatio : null,
    colorCount: typeof report.colorCount === 'number' ? report.colorCount : null,
  };
}

function normalizeEmotionCurve(value: unknown): SavedArtworkEmotionCurve {
  if (!value || typeof value !== 'object') {
    return null;
  }

  const curve = value as Partial<NonNullable<SavedArtworkEmotionCurve>>;
  if (!Array.isArray(curve.points) || !Array.isArray(curve.labels)) {
    return null;
  }

  return {
    points: curve.points.filter((point): point is number => typeof point === 'number'),
    labels: curve.labels.filter((label): label is string => typeof label === 'string'),
  };
}

function normalizeAnalysis(value: unknown): SavedArtworkAnalysis {
  if (!value || typeof value !== 'object') {
    return getEmptyAnalysis();
  }

  const analysis = value as Partial<SavedArtworkAnalysis>;
  const color = normalizeColorAnalysis(analysis.color);
  return {
    color,
    flowerLanguage: normalizeFlowerLanguage(analysis.flowerLanguage) ?? getFlowerLanguage(color),
    report: normalizeReport(analysis.report),
    emotionCurve: normalizeEmotionCurve(analysis.emotionCurve),
    emotion: analysis.emotion ?? null,
  };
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

// 新版索引格式是 { artworks: [...] }。旧版数组格式不再兼容，会被视为空列表。
function normalizeIndexFile(value: unknown): SavedArtworkIndexFile {
  if (!value || typeof value !== 'object') {
    return { artworks: [] };
  }

  const maybeIndex = value as Partial<SavedArtworkIndexFile>;
  if (!Array.isArray(maybeIndex.artworks)) {
    return { artworks: [] };
  }

  return {
    artworks: maybeIndex.artworks.filter((item): item is SavedArtworkIndexItem => {
      const artwork = item as Partial<SavedArtworkIndexItem>;
      return (
        typeof artwork.id === 'string' &&
        typeof artwork.title === 'string' &&
        typeof artwork.createdAt === 'number' &&
        typeof artwork.updatedAt === 'number' &&
        typeof artwork.patternName === 'string' &&
        typeof artwork.patternColor === 'string' &&
        typeof artwork.previewPath === 'string' &&
        typeof artwork.folderPath === 'string'
      );
    }),
  };
}

// ---------- File IO ----------

async function readArtworkIndex(): Promise<SavedArtworkIndexFile> {
  if (!savedArtworkFile.exists) {
    return { artworks: [] };
  }

  try {
    const raw = await savedArtworkFile.text();
    return normalizeIndexFile(JSON.parse(raw));
  } catch {
    return { artworks: [] };
  }
}

function writeArtworkIndex(index: SavedArtworkIndexFile) {
  ensureSavedArtworkStorageReady();

  if (!savedArtworkFile.exists) {
    savedArtworkFile.create({ intermediates: true, overwrite: true });
  }

  savedArtworkFile.write(JSON.stringify(index), { encoding: 'utf8' });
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

async function readArtworkMeta(artworkId: string): Promise<SavedArtworkMeta | null> {
  const metaFile = getArtworkFile(artworkId, 'meta.json');
  if (!metaFile.exists) {
    return null;
  }

  try {
    const parsed = JSON.parse(await metaFile.text()) as Partial<SavedArtworkMeta>;

    if (
      typeof parsed.id !== 'string' ||
      typeof parsed.title !== 'string' ||
      typeof parsed.createdAt !== 'number' ||
      typeof parsed.updatedAt !== 'number'
    ) {
      return null;
    }

    return {
      id: parsed.id,
      title: parsed.title,
      status: parsed.status === 'draft' ? 'draft' : 'saved',
      createdAt: parsed.createdAt,
      updatedAt: parsed.updatedAt,
      isFavorite:
        parsed.isFavorite === true,
      pattern: parsed.pattern ?? null,
      canvas: {
        width: parsed.canvas?.width ?? 0,
        height: parsed.canvas?.height ?? 0,
        scale: parsed.canvas?.scale ?? 1,
      },
    };
  } catch {
    return null;
  }
}

async function readArtworkAnalysis(artworkId: string): Promise<SavedArtworkAnalysis> {
  const analysisFile = getArtworkFile(artworkId, 'analysis.json');
  const rawAnalysis = await readOptionalTextFile(analysisFile);

  if (!rawAnalysis) {
    return getEmptyAnalysis();
  }

  try {
    return normalizeAnalysis(JSON.parse(rawAnalysis));
  } catch {
    return getEmptyAnalysis();
  }
}

async function readArtworkCreationSession(artworkId: string): Promise<CreationSession | null> {
  const contextFile = getArtworkFile(artworkId, 'context.json');
  const rawContext = await readOptionalTextFile(contextFile);

  if (!rawContext) {
    return null;
  }

  try {
    const parsed = JSON.parse(rawContext) as { creationSession?: CreationSession | null };
    return parsed.creationSession ?? null;
  } catch {
    return null;
  }
}

/**
 * 读取当前作品自己的隐私状态。
 *
 * 优先使用 context.artworkPrivacy。
 * 老作品如果没有该字段，则读取
 * creationSession.artworkPrivacy。
 *
 * 如果两者都没有，按“仅自己”处理。
 */
async function readArtworkPrivacy(
  artworkId: string
): Promise<
  CreationSession['artworkPrivacy']
> {

  const contextFile =
    getArtworkFile(
      artworkId,
      'context.json'
    );


  const rawContext =
    await readOptionalTextFile(
      contextFile
    );


  if (!rawContext) {
    return 'private';
  }


  try {

    const parsed =
      JSON.parse(
        rawContext
      ) as {
        artworkPrivacy?: unknown;

        creationSession?:
          CreationSession | null;
      };


    if (
      parsed.artworkPrivacy ===
        'shareable'
    ) {
      return 'shareable';
    }


    if (
      parsed.artworkPrivacy ===
        'private'
    ) {
      return 'private';
    }


    if (
      parsed.creationSession
        ?.artworkPrivacy ===
        'shareable'
    ) {
      return 'shareable';
    }


    return 'private';

  } catch {

    return 'private';
  }
}


// ---------- Public API ----------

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
  const index = await readArtworkIndex();
  const artworks = await Promise.all(
    index.artworks.map(async (item): Promise<SavedArtwork | null> => {
      const meta = await readArtworkMeta(item.id);
      if (!meta) {
        return null;
      }

      const drawingFile = getArtworkFile(item.id, 'drawing.base64');
      const previewFile = getArtworkFile(item.id, 'preview.base64');
      const drawingBase64 = await readOptionalTextFile(drawingFile);
      const previewBase64 = await readOptionalTextFile(previewFile);
      const [
        analysis,
        creationSession,
        artworkPrivacy,
      ] = await Promise.all([
        readArtworkAnalysis(item.id),
        readArtworkCreationSession(item.id),
        readArtworkPrivacy(item.id),
      ]);

      if (!drawingBase64) {
        return null;
      }

      // 旧版 Android 已保存笔迹颜色，但当时未生成分析。读取时补齐，
      // 避免已保存作品在详情和色彩花园中永久显示“待分析”。
      if (!analysis.color) {
        const recovered = analyzeLegacyAndroidDrawing(drawingBase64);
        if (recovered) {
          analysis.color = recovered;
          analysis.flowerLanguage = getFlowerLanguage(recovered);
          analysis.report.colorCount = recovered.palette.length;
        }
      }

      return {
        id: meta.id,
        title: meta.title,
        drawingBase64,
        previewBase64: previewBase64 || null,
        createdAt: meta.createdAt,
        updatedAt: meta.updatedAt,
        isFavorite: meta.isFavorite,
        pattern: meta.pattern,
        analysis,
        creationSession,
        artworkPrivacy,
        folderPath: item.folderPath,
        drawingPath: getRelativeArtworkPath(item.id, 'drawing.base64'),
        previewPath: item.previewPath,
      };
    }),
  );

  return artworks
    .filter((artwork): artwork is SavedArtwork => Boolean(artwork))
    .sort((a, b) => b.createdAt - a.createdAt);
}

export async function addSavedArtwork(payload: AddSavedArtworkPayload) {
  ensureSavedArtworkStorageReady();

  const createdAt = Date.now();
  const id = createArtworkId(createdAt);
  const artworkDirectory = getArtworkDirectory(id);
  ensureDirectoryReady(artworkDirectory);

  const pattern = normalizePattern(payload.pattern);
  const title = pattern?.name ?? '我的曼陀罗';
  const meta: SavedArtworkMeta = {
    id,
    title,
    status: 'saved',
    createdAt,
    updatedAt: createdAt,
    isFavorite: false,
    pattern,
    canvas: {
      width: 0,
      height: 0,
      scale: 1,
    },
  };

  const files = {
    // 基础信息。
    meta: getArtworkFile(id, 'meta.json'),
    // PencilKit 原始绘画数据。
    drawing: getArtworkFile(id, 'drawing.base64'),
    // 预览图 base64。
    preview: getArtworkFile(id, 'preview.base64'),
    // 笔迹点位数据。后续 x/y/t/pressure 会写在这里。
    strokes: getArtworkFile(id, 'strokes.json'),
    // 色彩、情绪等分析结果。
    analysis: getArtworkFile(id, 'analysis.json'),
    // 创作来源、语音文本、Lite 同步状态等上下文。
    context: getArtworkFile(id, 'context.json'),
  };

  writeTextFile(files.meta, JSON.stringify(meta));
  writeTextFile(files.drawing, payload.drawingBase64);
  writeTextFile(files.preview, payload.previewBase64 ?? '');
  writeTextFile(
    files.strokes,
    JSON.stringify(
      payload.strokesData ?? {
        version: 1,
        coordinateSpace: { width: 0, height: 0 },
        strokes: [],
      },
    ),
  );
  const colorAnalysis = normalizeColorAnalysis(payload.colorAnalysis);
  const analysis: SavedArtworkAnalysis = {
    color: colorAnalysis,
    flowerLanguage: getFlowerLanguage(colorAnalysis),
    report: {
      creationStartedAt: payload.creationTiming?.creationStartedAt ?? null,
      creationEndedAt: payload.creationTiming?.creationEndedAt ?? null,
      durationSeconds: payload.creationTiming?.durationSeconds ?? null,
      fillRatio: null,
      colorCount: colorAnalysis?.palette.length ?? null,
    },
    emotionCurve: null,
    emotion: null,
  };
  writeTextFile(files.analysis, JSON.stringify(analysis));
  writeTextFile(
    files.context,
    JSON.stringify({
      source: 'digital',

      artworkPrivacy:
        payload.creationSession
          ?.artworkPrivacy ??
        'private',

      creationSession:
        payload.creationSession ?? null,
    }),
  );

  const index = await readArtworkIndex();
  const indexItem: SavedArtworkIndexItem = {
    id,
    title,
    createdAt,
    updatedAt: createdAt,
    patternName: pattern?.name ?? '',
    patternColor: pattern?.color ?? '',
    previewPath: getRelativeArtworkPath(id, 'preview.base64'),
    folderPath: `mandala-artworks/${id}`,
  };
  writeArtworkIndex({ artworks: [indexItem, ...index.artworks] });

  const nextArtwork: SavedArtwork = {
    id,
    title,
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

    folderPath: indexItem.folderPath,
    drawingPath: getRelativeArtworkPath(id, 'drawing.base64'),
    previewPath: indexItem.previewPath,
  };

  return nextArtwork;
}

export async function updateSavedArtworkFavorite(
  artworkId: string,
  isFavorite: boolean,
): Promise<SavedArtwork | null> {
  ensureSavedArtworkStorageReady();

  const meta =
    await readArtworkMeta(artworkId);

  if (!meta) {
    return null;
  }

  const updatedAt = Date.now();

  const nextMeta: SavedArtworkMeta = {
    ...meta,
    updatedAt,
    isFavorite,
  };

  writeTextFile(
    getArtworkFile(
      artworkId,
      'meta.json',
    ),
    JSON.stringify(nextMeta),
  );

  const index =
    await readArtworkIndex();

  const nextIndex =
    index.artworks.map(
      (item) =>
        item.id === artworkId
          ? {
              ...item,
              updatedAt,
            }
          : item,
    );

  writeArtworkIndex({
    artworks: nextIndex,
  });

  const artworks =
    await readSavedArtworks();

  return (
    artworks.find(
      (artwork) =>
        artwork.id === artworkId,
    ) ?? null
  );
}


export async function updateSavedArtworkCreationSession(
  artworkId: string,
  creationSession: CreationSession,
): Promise<SavedArtwork | null> {
  ensureSavedArtworkStorageReady();

  const contextFile = getArtworkFile(artworkId, 'context.json');
  const rawContext = await readOptionalTextFile(contextFile);
  let context: Record<string, unknown> = { source: 'digital' };

  if (rawContext) {
    try {
      const parsed = JSON.parse(rawContext);
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        context = parsed as Record<string, unknown>;
      }
    } catch {
      context = { source: 'digital' };
    }
  }

  writeTextFile(
    contextFile,
    JSON.stringify({
      ...context,

      source:
        context.source ??
        'digital',

      artworkPrivacy:
        creationSession
          .artworkPrivacy,

      creationSession,
    }),
  );

  const updatedAt = Date.now();
  const meta = await readArtworkMeta(artworkId);
  if (meta) {
    const nextMeta: SavedArtworkMeta = {
      ...meta,
      updatedAt,
    };
    writeTextFile(getArtworkFile(artworkId, 'meta.json'), JSON.stringify(nextMeta));
  }

  const index = await readArtworkIndex();
  const nextIndex = index.artworks.map((item) =>
    item.id === artworkId ? { ...item, updatedAt } : item,
  );
  writeArtworkIndex({ artworks: nextIndex });

  const artworks = await readSavedArtworks();
  return artworks.find((artwork) => artwork.id === artworkId) ?? null;
}


/**
 * 只读取正式作品索引数量，
 * 不加载绘画和预览 Base64。
 */
export async function getSavedArtworkCount():
  Promise<number> {
  const index =
    await readArtworkIndex();

  return index.artworks.length;
}


/**
 * 删除一件正式作品。
 *
 * 会同时删除：
 * - 作品绘画数据
 * - 预览图
 * - 笔迹数据
 * - 分析结果
 * - 创作上下文
 * - 收藏状态
 * - 作品索引记录
 *
 * 不会影响：
 * - 其他正式作品
 * - 草稿
 * - 个人资料
 * - 当前登录 / 游客会话
 */
export async function deleteSavedArtwork(
  artworkId:
    string | null | undefined,
): Promise<boolean> {
  if (!artworkId) {
    return false;
  }


  ensureSavedArtworkStorageReady();


  const index =
    await readArtworkIndex();


  const exists =
    index.artworks.some(
      (item) =>
        item.id === artworkId,
    );


  if (!exists) {
    return false;
  }


  /*
   * 先删除真实作品目录。
   *
   * 如果文件删除失败，
   * directory.delete() 会抛出错误，
   * 此时不会修改索引，
   * 避免界面显示“已删除”
   * 但实际文件仍然存在。
   */
  const artworkDirectory =
    getArtworkDirectory(
      artworkId
    );


  if (artworkDirectory.exists) {
    artworkDirectory.delete();
  }


  /*
   * 实际文件删除成功后，
   * 再从轻量索引移除。
   */
  const nextArtworks =
    index.artworks.filter(
      (item) =>
        item.id !== artworkId,
    );


  writeArtworkIndex({
    artworks:
      nextArtworks,
  });


  return true;
}


/**
 * 清空全部正式作品。
 *
 * 会删除正式作品目录及作品索引。
 *
 * 不删除：
 * 草稿、个人资料、默认设置、
 * 登录 / 游客会话。
 */
export async function clearAllSavedArtworks():
  Promise<number> {

  ensureSavedArtworkStorageReady();


  const index =
    await readArtworkIndex();


  const removedCount =
    index.artworks.length;


  /*
   * 先删除真实作品目录。
   *
   * 如果删除失败，
   * 不会继续清空作品索引。
   */
  if (
    artworksDirectory.exists
  ) {
    artworksDirectory.delete();
  }


  /*
   * 重新建立空目录。
   */
  ensureDirectoryReady(
    artworksDirectory
  );


  /*
   * 最后写入空索引。
   */
  writeArtworkIndex({
    artworks: [],
  });


  return removedCount;
}


/**
 * 修改一件已经保存作品的隐私状态。
 *
 * 这里只修改本地数据。
 * 不会上传、发布或公开作品。
 */
export async function updateSavedArtworkPrivacy(
  artworkId: string,

  artworkPrivacy:
    CreationSession['artworkPrivacy'],
): Promise<SavedArtwork | null> {

  ensureSavedArtworkStorageReady();


  const meta =
    await readArtworkMeta(
      artworkId
    );


  if (!meta) {
    return null;
  }


  const contextFile =
    getArtworkFile(
      artworkId,
      'context.json'
    );


  const rawContext =
    await readOptionalTextFile(
      contextFile
    );


  let context:
    Record<string, unknown> = {
      source: 'digital',
    };


  if (rawContext) {

    try {

      const parsed =
        JSON.parse(
          rawContext
        );


      if (
        parsed &&
        typeof parsed ===
          'object' &&
        !Array.isArray(
          parsed
        )
      ) {
        context =
          parsed as
            Record<
              string,
              unknown
            >;
      }

    } catch {

      context = {
        source: 'digital',
      };
    }
  }


  const rawSession =
    context[
      'creationSession'
    ];


  let nextSession:
    CreationSession | null =
      null;


  if (
    rawSession &&
    typeof rawSession ===
      'object' &&
    !Array.isArray(
      rawSession
    )
  ) {

    nextSession = {
      ...(
        rawSession as
          CreationSession
      ),

      artworkPrivacy,
    };
  }


  writeTextFile(
    contextFile,

    JSON.stringify({
      ...context,

      source:
        context['source'] ??
        'digital',

      artworkPrivacy,

      creationSession:
        nextSession,
    }),
  );


  const updatedAt =
    Date.now();


  const nextMeta:
    SavedArtworkMeta = {
      ...meta,

      updatedAt,
    };


  writeTextFile(
    getArtworkFile(
      artworkId,
      'meta.json'
    ),

    JSON.stringify(
      nextMeta
    ),
  );


  const index =
    await readArtworkIndex();


  const nextIndex =
    index.artworks.map(
      (item) =>
        item.id === artworkId
          ? {
              ...item,

              updatedAt,
            }
          : item
    );


  writeArtworkIndex({
    artworks:
      nextIndex,
  });


  const artworks =
    await readSavedArtworks();


  return (
    artworks.find(
      (artwork) =>
        artwork.id ===
        artworkId
    ) ?? null
  );
}
