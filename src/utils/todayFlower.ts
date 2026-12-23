import type {
  CreationSession,
  PostMoodLabel,
  TodayFlower,
} from '../types/creationSession';

type TodayFlowerProfile = {
  title: string;
  message: string;
  keywords: string[];
  accentColor: string;
};

const profileByMood: Record<PostMoodLabel, TodayFlowerProfile> = {
  平静: {
    title: '静心之花',
    message: '你把创作后的状态记录为“平静”。愿这朵花替你留住此刻更安稳的感受。',
    keywords: ['平静', '安定', '呼吸'],
    accentColor: '#36A3FF',
  },
  放松: {
    title: '舒展之花',
    message: '你把创作后的状态记录为“放松”。这朵花记录的是一次慢慢舒展开来的创作时刻。',
    keywords: ['放松', '舒展', '柔和'],
    accentColor: '#39C27F',
  },
  开心: {
    title: '晴光之花',
    message: '你把创作后的状态记录为“开心”。让这朵花保存今天这份明亮而轻盈的心情。',
    keywords: ['开心', '明亮', '愉悦'],
    accentColor: '#FF9F43',
  },
  有力量: {
    title: '向阳之花',
    message: '你把创作后的状态记录为“有力量”。这朵花为今天这份向前生长的感觉留下一次纪念。',
    keywords: ['力量', '生长', '向前'],
    accentColor: '#EF476F',
  },
  仍然紧张: {
    title: '缓释之花',
    message: '你记录到此刻仍有紧张感。这朵花不要求状态立刻改变，只安静保存这次真实的创作记录。',
    keywords: ['真实', '缓一缓', '陪伴'],
    accentColor: '#7861FF',
  },
  疲惫: {
    title: '休憩之花',
    message: '你把创作后的状态记录为“疲惫”。愿这朵花提醒你，完成创作本身也可以是一种温柔的停靠。',
    keywords: ['休息', '恢复', '照顾自己'],
    accentColor: '#18B7AA',
  },
};

const fallbackProfile: TodayFlowerProfile = {
  title: '今日之花',
  message: '这朵花记录了今天完成的一次创作。即使没有填写创作后状态，它也会被好好留在你的花园里。',
  keywords: ['今日创作', '记录', '花园'],
  accentColor: '#18B7AA',
};

export function buildTodayFlower(session: CreationSession, generatedAt = Date.now()): TodayFlower {
  const moodAfter = session.moodAfter;
  const profile =
    moodAfter && !moodAfter.skipped && moodAfter.label
      ? profileByMood[moodAfter.label]
      : fallbackProfile;

  const patternName = session.selectedPattern?.name;
  const keywords = [...profile.keywords];
  if (patternName && !keywords.includes(patternName)) {
    keywords.push(patternName);
  }

  return {
    title: profile.title,
    message: profile.message,
    keywords: keywords.slice(0, 4),
    accentColor: profile.accentColor,
    generatedAt,
  };
}
