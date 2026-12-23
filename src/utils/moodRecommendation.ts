import { patternCatalog } from '../data/patternCatalog';
import type { CreationRecommendation } from '../types/creationSession';

type RecommendationRule = {
  keywords: string[];
  tags: string[];
  primaryPatternIds: string[];
  reason: string;
};

const rules: RecommendationRule[] = [
  {
    keywords: ['焦虑', '紧张', '压力', '烦躁', '心慌', '不安', '担心'],
    tags: ['需要平静', '减压'],
    primaryPatternIds: ['calm-sea', 'balance-wheel', 'focus-core'],
    reason: '你提到了紧张或压力感，优先为你安排更偏平静、稳定与专注的图案。',
  },
  {
    keywords: ['累', '疲惫', '疲劳', '困', '没精神', '乏力'],
    tags: ['恢复能量', '温和放松'],
    primaryPatternIds: ['inner-light', 'calm-sea', 'balance-wheel'],
    reason: '你提到了疲惫感，优先推荐节奏较温和、带有恢复与安定意味的图案。',
  },
  {
    keywords: ['放松', '平静', '安静', '静下来', '休息'],
    tags: ['平静', '放松'],
    primaryPatternIds: ['calm-sea', 'balance-wheel', 'blooming-heart'],
    reason: '你希望放松或安静下来，因此优先推荐更偏宁静、平衡的图案。',
  },
  {
    keywords: ['专注', '集中', '学习', '工作', '思考'],
    tags: ['专注', '整理思绪'],
    primaryPatternIds: ['focus-core', 'balance-wheel', 'calm-sea'],
    reason: '你提到了专注或集中注意力，优先推荐结构感更强、节奏更稳定的图案。',
  },
  {
    keywords: ['开心', '高兴', '兴奋', '有活力', '充满能量', '期待'],
    tags: ['活力', '表达'],
    primaryPatternIds: ['inner-light', 'desire-flame', 'blooming-heart'],
    reason: '你表达了较积极、充满能量的状态，因此优先推荐更明快、有表达感的图案。',
  },
  {
    keywords: ['难过', '伤心', '低落', '沮丧', '失落', '委屈'],
    tags: ['温柔陪伴', '恢复'],
    primaryPatternIds: ['blooming-heart', 'inner-light', 'balance-wheel'],
    reason: '你提到了低落或难过的感受，优先推荐更柔和、偏陪伴与恢复意味的图案。',
  },
];

function uniquePatternOrder(primaryPatternIds: string[]) {
  const validIds = new Set(patternCatalog.map((pattern) => pattern.id));
  const ordered = primaryPatternIds.filter((id, index, ids) => validIds.has(id) && ids.indexOf(id) === index);

  patternCatalog.forEach((pattern) => {
    if (!ordered.includes(pattern.id)) {
      ordered.push(pattern.id);
    }
  });

  return ordered;
}

export function buildMoodRecommendation(moodText: string): CreationRecommendation {
  const normalized = moodText.trim().toLowerCase();
  const matchedRule = normalized
    ? rules.find((rule) => rule.keywords.some((keyword) => normalized.includes(keyword.toLowerCase())))
    : null;

  if (!matchedRule) {
    return {
      patternIds: uniquePatternOrder(['balance-wheel', 'calm-sea', 'inner-light']),
      reason: normalized
        ? '暂时没有匹配到明确的情绪关键词，先从平衡、宁静和温暖三个方向为你推荐。'
        : '你还没有记录具体心情，先从平衡、宁静和温暖三个方向为你推荐。',
      moodTags: normalized ? ['自由表达'] : ['未记录心情'],
      generatedAt: Date.now(),
    };
  }

  return {
    patternIds: uniquePatternOrder(matchedRule.primaryPatternIds),
    reason: matchedRule.reason,
    moodTags: matchedRule.tags,
    generatedAt: Date.now(),
  };
}
