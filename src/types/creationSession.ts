import type { PatternDifficulty } from '../data/patternCatalog';
import type { DefaultArtworkPrivacy } from './userProfile';

export type MoodEntrySource = 'voice' | 'manual' | 'skip';

export type MoodEntryValue = {
  text: string;
  source: MoodEntrySource;
};

export type CreationMoodEntry = MoodEntryValue & {
  capturedAt: number;
  tags: string[];
};

export type PostMoodLabel = '平静' | '放松' | '开心' | '有力量' | '仍然紧张' | '疲惫';
export type PostMoodIntensity = 1 | 2 | 3 | 4 | 5;

export type PostMoodEntryValue = {
  label: PostMoodLabel | null;
  intensity: PostMoodIntensity | null;
  text: string;
  skipped: boolean;
};

export type CreationMoodAfter = PostMoodEntryValue & {
  capturedAt: number;
};

export type CreationSelectedPattern = {
  id?: string;
  name: string;
  color: string;
  draftColor?: string;
  difficulty?: PatternDifficulty;
};

export type CreationRecommendation = {
  patternIds: string[];
  reason: string;
  moodTags: string[];
  generatedAt: number;
};

export type TodayFlower = {
  title: string;
  message: string;
  keywords: string[];
  accentColor: string;
  generatedAt: number;
};

export type CreationSession = {
  id: string;
  startedAt: number;
  completedAt: number | null;
  moodBefore: CreationMoodEntry | null;
  moodAfter: CreationMoodAfter | null;
  recommendation: CreationRecommendation | null;
  todayFlower: TodayFlower | null;
  selectedPattern: CreationSelectedPattern | null;
  selectionSource: 'recommend' | 'manual' | 'draft' | null;
  creationMode: 'digital' | 'paper' | null;

  /**
   * 创建作品时确定的隐私状态。
   */
  artworkPrivacy:
    DefaultArtworkPrivacy;
};

function createSessionId(startedAt: number) {
  return `creation-${startedAt}-${Math.random().toString(36).slice(2, 8)}`;
}

export function createCreationSession(startedAt = Date.now()): CreationSession {
  return {
    id: createSessionId(startedAt),
    startedAt,
    completedAt: null,
    moodBefore: null,
    moodAfter: null,
    recommendation: null,
    todayFlower: null,
    selectedPattern: null,
    selectionSource: null,
    creationMode: null,

    artworkPrivacy:
      'private',
  };
}
