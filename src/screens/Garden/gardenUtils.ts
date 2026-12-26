import type { SavedArtwork, SavedArtworkColorGroupKey } from '../../storage/savedArtworkStore';

export type GardenTab = 'time' | 'emotion' | 'color' | 'secret';
export type EmotionKey = 'calm' | 'energy' | 'release' | 'recovery' | 'unrecorded';
export type ColorGroupKey = SavedArtworkColorGroupKey;

/**
 * 情绪花园只使用“创作后状态”的真实自评数据。
 * 旧作品或跳过后状态的作品统一进入未记录区，不再根据图案名称/主题色推断情绪。
 */
export function getArtworkEmotionKey(artwork: SavedArtwork): EmotionKey {
  const moodAfter = artwork.creationSession?.moodAfter;

  if (!moodAfter || moodAfter.skipped || !moodAfter.label) {
    return 'unrecorded';
  }

  if (moodAfter.label === '平静' || moodAfter.label === '放松') {
    return 'calm';
  }

  if (moodAfter.label === '开心' || moodAfter.label === '有力量') {
    return 'energy';
  }

  if (moodAfter.label === '仍然紧张') {
    return 'release';
  }

  if (moodAfter.label === '疲惫') {
    return 'recovery';
  }

  return 'unrecorded';
}

export function getArtworkColorGroupKey(artwork: SavedArtwork): ColorGroupKey | null {
  return artwork.analysis.color?.dominantGroup ?? null;
}
