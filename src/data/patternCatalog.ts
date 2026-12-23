export type PatternDifficulty = 'easy' | 'medium' | 'hard';
export type PatternCategory = 'core' | 'library';

export type MandalaPattern = {
  id: string;
  name: string;
  color: string;
  difficulty: PatternDifficulty;
  category: PatternCategory;
  keywords: string[];
  asset: number;
};

export const patternCatalog: MandalaPattern[] = [
  // =========================================================
  // 精选图案 6 张
  // 原图编号：5、6、8、12、13、17
  // =========================================================

  // 原图 5
  {
    id: 'calm-sea',
    name: '卷叶星莲',
    color: '#36A3FF',
    difficulty: 'medium',
    category: 'core',
    keywords: ['平静', '放松', '焦虑', '压力', '舒缓'],
    asset: require(
      '../../assets/mandala/core/md_core_juanyexinglian_m_line.png'
    ),
  },

  // 原图 6
  {
    id: 'inner-light',
    name: '流羽花轮',
    color: '#FFB86B',
    difficulty: 'medium',
    category: 'core',
    keywords: ['温暖', '希望', '疲惫', '恢复', '能量'],
    asset: require(
      '../../assets/mandala/core/md_core_liuyuhualun_m_line.png'
    ),
  },

  // 原图 8
  {
    id: 'desire-flame',
    name: '繁花之心',
    color: '#EF7898',
    difficulty: 'hard',
    category: 'core',
    keywords: ['表达', '活力', '兴奋', '勇气', '情绪'],
    asset: require(
      '../../assets/mandala/core/md_core_fanhuazhixin_h_line.png'
    ),
  },

  // 原图 12
  {
    id: 'blooming-heart',
    name: '星纹花阵',
    color: '#70C9B0',
    difficulty: 'medium',
    category: 'core',
    keywords: ['低落', '难过', '治愈', '温柔', '陪伴'],
    asset: require(
      '../../assets/mandala/core/md_core_xingwenhuazhen_m_line.png'
    ),
  },

  // 原图 13
  {
    id: 'focus-core',
    name: '千瓣华章',
    color: '#6ABF9B',
    difficulty: 'hard',
    category: 'core',
    keywords: ['专注', '集中', '学习', '工作', '沉浸'],
    asset: require(
      '../../assets/mandala/core/md_core_qianbanhuazhang_h_line.png'
    ),
  },

  // 原图 17
  {
    id: 'balance-wheel',
    name: '叶影华章',
    color: '#8A79D6',
    difficulty: 'medium',
    category: 'core',
    keywords: ['平衡', '稳定', '混乱', '整理', '安定'],
    asset: require(
      '../../assets/mandala/core/md_core_yeyinghuazhang_m_line.png'
    ),
  },

  // =========================================================
  // 自选图库 14 张
  // =========================================================

  // 原图 1
  {
    id: 'lotus-heart-bloom',
    name: '莲心绽放',
    color: '#77BFC7',
    difficulty: 'medium',
    category: 'library',
    keywords: ['花朵', '莲花', '舒缓', '平静'],
    asset: require(
      '../../assets/mandala/library/md_lib_lianxinzhanfang_m_line.png'
    ),
  },

  // 原图 2
  {
    id: 'floral-dream',
    name: '繁花织梦',
    color: '#C697B5',
    difficulty: 'hard',
    category: 'library',
    keywords: ['繁花', '细节', '沉浸', '专注'],
    asset: require(
      '../../assets/mandala/library/md_lib_fanhuazhimeng_h_line.png'
    ),
  },

  // 原图 3
  {
    id: 'star-flower-garden',
    name: '星蕊花境',
    color: '#8DBCB2',
    difficulty: 'medium',
    category: 'library',
    keywords: ['星形', '花朵', '平衡', '舒缓'],
    asset: require(
      '../../assets/mandala/library/md_lib_xingruihuajing_m_line.png'
    ),
  },

  // 原图 4
  {
    id: 'leaf-whisper-garden',
    name: '叶语花庭',
    color: '#8FB99F',
    difficulty: 'medium',
    category: 'library',
    keywords: ['叶片', '自然', '平静', '放松'],
    asset: require(
      '../../assets/mandala/library/md_lib_yeyuhuating_m_line.png'
    ),
  },

  // 原图 7
  {
    id: 'sunny-flower-ring',
    name: '向阳花环',
    color: '#E9B66D',
    difficulty: 'hard',
    category: 'library',
    keywords: ['阳光', '花朵', '活力', '温暖'],
    asset: require(
      '../../assets/mandala/library/md_lib_xiangyanghuahuan_h_line.png'
    ),
  },

  // 原图 9
  {
    id: 'clustered-flower-disc',
    name: '锦簇花盘',
    color: '#C88DA5',
    difficulty: 'hard',
    category: 'library',
    keywords: ['繁复', '花朵', '专注', '沉浸'],
    asset: require(
      '../../assets/mandala/library/md_lib_jincuhuapan_h_line.png'
    ),
  },

  // 原图 10
  {
    id: 'droplet-flower-crown',
    name: '水滴花冠',
    color: '#7CC7C1',
    difficulty: 'easy',
    category: 'library',
    keywords: ['简单', '水滴', '放松', '新手'],
    asset: require(
      '../../assets/mandala/library/md_lib_shuidihuaguan_s_line.png'
    ),
  },

  // 原图 11
  {
    id: 'soft-petal-heart',
    name: '柔瓣心语',
    color: '#E9A6B1',
    difficulty: 'medium',
    category: 'library',
    keywords: ['温柔', '花瓣', '治愈', '舒缓'],
    asset: require(
      '../../assets/mandala/library/md_lib_roubanxinyu_m_line.png'
    ),
  },

  // 原图 14
  {
    id: 'feather-leaf-realm',
    name: '羽叶秘境',
    color: '#87AAA0',
    difficulty: 'hard',
    category: 'library',
    keywords: ['叶片', '细节', '专注', '自然'],
    asset: require(
      '../../assets/mandala/library/md_lib_yuyemijing_h_line.png'
    ),
  },

  // 原图 15
  {
    id: 'morning-flower-disc',
    name: '晨光花盘',
    color: '#E6B979',
    difficulty: 'hard',
    category: 'library',
    keywords: ['晨光', '花朵', '能量', '温暖'],
    asset: require(
      '../../assets/mandala/library/md_lib_chenguanghuapan_h_line.png'
    ),
  },

  // 原图 16
  {
    id: 'heart-petal-ring',
    name: '心瓣花环',
    color: '#DC9CAD',
    difficulty: 'medium',
    category: 'library',
    keywords: ['爱心', '花瓣', '温柔', '治愈'],
    asset: require(
      '../../assets/mandala/library/md_lib_xinbanhuahuan_m_line.png'
    ),
  },

  // 原图 18
  {
    id: 'crystal-leaf-core',
    name: '晶叶花芯',
    color: '#77B7AE',
    difficulty: 'medium',
    category: 'library',
    keywords: ['叶片', '对称', '平衡', '专注'],
    asset: require(
      '../../assets/mandala/library/md_lib_jingyehuaxin_m_line.png'
    ),
  },

  // 原图 19
  {
    id: 'spiral-leaf-ripple',
    name: '旋叶涟漪',
    color: '#77BFC7',
    difficulty: 'medium',
    category: 'library',
    keywords: ['旋转', '涟漪', '流动', '放松'],
    asset: require(
      '../../assets/mandala/library/md_lib_xuanyelianyi_m_line.png'
    ),
  },

  // 原图 20
  {
    id: 'vine-floral-ornament',
    name: '卷藤花饰',
    color: '#B28DA7',
    difficulty: 'hard',
    category: 'library',
    keywords: ['藤蔓', '装饰', '细节', '沉浸'],
    asset: require(
      '../../assets/mandala/library/md_lib_juantenghuashi_h_line.png'
    ),
  },
];

// 全部 20 张图案
// “自己选图”页面应使用这个列表
export const allPatterns = patternCatalog;

// 精选 6 张
// “情绪推荐”页面可以使用这个列表
export const corePatterns = patternCatalog.filter(
  (pattern) => pattern.category === 'core'
);

// 除精选之外的 14 张
export const libraryPatterns = patternCatalog.filter(
  (pattern) => pattern.category === 'library'
);

export function getPatternById(patternId: string) {
  return patternCatalog.find((pattern) => pattern.id === patternId) ?? null;
}